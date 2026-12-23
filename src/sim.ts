import crypto from "node:crypto";

/**
 * A stand-in for the Telegram Bot API, served by the gateway itself.
 *
 * OpenClaw's real Telegram channel is pointed at it with
 * `channels.telegram.apiRoot`, so routing, bindings, commands, hooks and
 * outbound delivery all run exactly as they would against Telegram. Only the
 * far end is local: the "phones" are panes on the Try-it page.
 */

type SimButton = { text: string; callback_data: string };

export type SimMessage = {
  id: number;
  from: "person" | "bot";
  text: string;
  html: boolean;
  at: number;
  photo?: string;
  audio?: string;
  edited?: boolean;
  reaction?: string;
  buttons?: SimButton[][];
};

export type SimChat = {
  id: number;
  name: string;
  messages: SimMessage[];
  /** Buttons they pressed. Telegram shows no bubble for one, but the page's log does. */
  taps: { id: number; at: number; text: string }[];
  typingUntil: number;
};

type SimFile = { path: string; bytes: Buffer; mime: string };

type Upload = { bytes: Buffer; mime: string };

type Waiter = () => void;

const MAX_BODY = 12 * 1024 * 1024;
const MAX_MESSAGES_PER_CHAT = 400;

/** Bot tokens look like "<digits>:<35 chars>". Made per install, never shipped in code. */
export function newSandboxToken(): string {
  return `70${crypto.randomInt(10_000_000, 99_999_999)}:sandbox-${crypto.randomBytes(21).toString("base64url").slice(0, 27)}`;
}

/** A real token never reads like this, so a bot somebody connected is not mistaken for the stand-in. */
export const isSandboxToken = (token: unknown): boolean => typeof token === "string" && token.includes(":sandbox-");

export function readBody(req: any, limit = MAX_BODY): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error("body too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

/** The fields and the uploaded files of a multipart body. */
function multipart(body: Buffer, contentType: string): { fields: Record<string, string>; files: Record<string, Upload> } {
  const boundary = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType);
  const marker = boundary?.[1] ?? boundary?.[2];
  const fields: Record<string, string> = {};
  const files: Record<string, Upload> = {};
  for (const part of marker ? body.toString("latin1").split(`--${marker}`) : []) {
    const split = part.indexOf("\r\n\r\n");
    if (split < 0) continue;
    const head = part.slice(0, split);
    const name = /\bname="?([^";\r\n]+)/i.exec(head)?.[1];
    if (!name) continue;
    const bytes = Buffer.from(part.slice(split + 4).replace(/\r\n$/, ""), "latin1");
    if (/filename=/i.test(head)) files[name] = { bytes, mime: /content-type:\s*([^\s;]+)/i.exec(head)?.[1] ?? "" };
    else fields[name] = bytes.toString("utf8");
  }
  return { fields, files };
}

/** What OpenClaw sends as a voice note or a song. */
const soundType = (bytes: Uint8Array): string | undefined => {
  const start = String.fromCharCode(...bytes.subarray(0, 4));
  return start === "OggS" ? "audio/ogg" : start.startsWith("ID3") || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0) ? "audio/mpeg" : undefined;
};

const PICTURES: Record<string, string> = { "89504e47": "image/png", ffd8ff: "image/jpeg", "52494646": "image/webp" };
/** What the first bytes say, whatever the upload calls itself. */
const pictureType = (bytes: Uint8Array): string | undefined => Object.entries(PICTURES).find(([start]) => [...bytes.subarray(0, start.length / 2)].map((byte) => byte.toString(16).padStart(2, "0")).join("") === start)?.[1];

/** The Bot API takes the keyboard as an object or as JSON text. */
function readButtons(markup: unknown): SimButton[][] | undefined {
  const rows = (typeof markup === "string" ? JSON.parse(markup || "{}") : (markup as any))?.inline_keyboard;
  return Array.isArray(rows) && rows.length ? rows.map((row: any[]) => row.map((button) => ({ text: String(button.text), callback_data: String(button.callback_data ?? "") }))) : undefined;
}

// OpenClaw remembers the last update id and the message ids it has already
// handled, across restarts. So ids must keep climbing even though this server
// forgets its chats when the gateway stops: they start from the clock.
const clockSeed = () => Math.floor((Date.now() - Date.UTC(2026, 0, 1)) / 100);

type SimState = { chats: Map<number, SimChat>; files: Map<string, SimFile>; nextUpdateId: number; nextMessageId: number; nextFileId: number };

// A plugin reload builds a new TelegramSim. The chats are parked here so the
// phones on the page do not go blank when that happens.
const STATE_KEY = Symbol.for("openclaw.sticky.sandbox-state");

function sharedState(): SimState {
  const holder = globalThis as any;
  holder[STATE_KEY] ??= { chats: new Map(), files: new Map(), nextUpdateId: clockSeed(), nextMessageId: clockSeed(), nextFileId: 1 } satisfies SimState;
  return holder[STATE_KEY];
}

export class TelegramSim {
  private readonly state: SimState;
  readonly unknownMethods = new Map<string, number>();
  private updates: any[] = [];
  private waiters = new Set<Waiter>();
  private commands: any[] = [];
  botName = "Sticky";
  botUsername = "sticky_sandbox_bot";

  /** Tests pass `fresh` to get a server that shares nothing. */
  constructor(options: { fresh?: boolean } = {}) {
    this.state = options.fresh ? { chats: new Map(), files: new Map(), nextUpdateId: clockSeed(), nextMessageId: clockSeed(), nextFileId: 1 } : sharedState();
  }

  get chats(): Map<number, SimChat> {
    return this.state.chats;
  }

  private get files(): Map<string, SimFile> {
    return this.state.files;
  }

  private chat(id: number, name?: string): SimChat {
    let chat = this.chats.get(id);
    if (!chat) {
      chat = { id, name: name ?? `Chat ${id}`, messages: [], taps: [], typingUntil: 0 };
      this.chats.set(id, chat);
    } else if (name) chat.name = name;
    return chat;
  }

  private push(chat: SimChat, message: Omit<SimMessage, "id" | "at">): SimMessage {
    const full: SimMessage = { ...message, id: this.state.nextMessageId++, at: Date.now() };
    chat.messages.push(full);
    if (chat.messages.length > MAX_MESSAGES_PER_CHAT) chat.messages.splice(0, chat.messages.length - MAX_MESSAGES_PER_CHAT);
    return full;
  }

  private botUser() {
    return { id: 7_000_000_001, is_bot: true, first_name: this.botName, username: this.botUsername, can_join_groups: false, can_read_all_group_messages: false, supports_inline_queries: false };
  }

  private toApiMessage(chat: SimChat, message: SimMessage) {
    return {
      message_id: message.id,
      date: Math.floor(message.at / 1000),
      chat: { id: chat.id, type: "private", first_name: chat.name },
      from: message.from === "bot" ? this.botUser() : { id: chat.id, is_bot: false, first_name: chat.name, language_code: "en" },
      text: message.text,
      ...(message.buttons ? { reply_markup: { inline_keyboard: message.buttons } } : {}),
    };
  }

  private deliver(update: Record<string, unknown>): void {
    this.updates.push({ update_id: this.state.nextUpdateId++, ...update });
    for (const wake of [...this.waiters]) wake();
  }

  /** A button pressed on a sandbox phone. Only one that is really on that message counts. */
  personTaps(input: { id: number; messageId: number; data: string }): boolean {
    const chat = this.chats.get(input.id);
    const message = chat?.messages.find((entry) => entry.id === input.messageId && entry.from === "bot");
    const button = message?.buttons?.flat().find((entry) => entry.callback_data === input.data);
    if (!chat || !message || !button) return false;
    const id = this.state.nextMessageId++;
    chat.taps.push({ id, at: Date.now(), text: button.text });
    this.deliver({ callback_query: { id: String(id), from: { id: chat.id, is_bot: false, first_name: chat.name, language_code: "en" }, message: this.toApiMessage(chat, message), chat_instance: String(chat.id), data: button.callback_data } });
    return true;
  }

  /** What a person typed (or the photo they sent) on a sandbox phone. */
  personSays(input: { id: number; name: string; text?: string; photo?: { bytes: Buffer; mime: string }; /** As if it had been written this long ago, while the computer was off. */ minutesAgo?: number }): SimMessage {
    const chat = this.chat(input.id, input.name);
    const text = String(input.text ?? "").slice(0, 4000);
    const fileId = input.photo && this.keep(input.photo);
    const message = this.push(chat, { from: "person", text, html: false, photo: fileId });
    if (input.minutesAgo) message.at -= input.minutesAgo * 60_000;
    const api: any = {
      message_id: message.id,
      date: Math.floor(message.at / 1000),
      chat: { id: chat.id, type: "private", first_name: chat.name },
      from: { id: chat.id, is_bot: false, first_name: chat.name, language_code: "en" },
    };
    if (fileId) {
      const size = input.photo!.bytes.length;
      api.photo = [{ file_id: fileId, file_unique_id: `u${fileId}`, width: 1280, height: 960, file_size: size }];
      if (text) api.caption = text;
    } else {
      api.text = text;
      const command = /^\/[a-z0-9_]+/i.exec(text);
      if (command) api.entities = [{ type: "bot_command", offset: 0, length: command[0].length }];
    }
    this.deliver({ message: api });
    return message;
  }

  private keep({ bytes, mime }: Upload): string {
    const id = `simfile${this.state.nextFileId++}`;
    this.files.set(id, { path: `photos/${id}.${mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg"}`, bytes, mime });
    return id;
  }

  file(path: string): SimFile | undefined {
    for (const file of this.files.values()) if (file.path === path) return file;
    return undefined;
  }

  fileById(id: string): SimFile | undefined {
    return this.files.get(id);
  }

  snapshot() {
    const now = Date.now();
    return {
      bot: { name: this.botName, username: this.botUsername },
      chats: [...this.chats.values()].map((chat) => ({ id: chat.id, name: chat.name, typing: chat.typingUntil > now, messages: chat.messages, taps: chat.taps })),
      unknownMethods: Object.fromEntries(this.unknownMethods),
    };
  }

  private async getUpdates(params: any, req: any): Promise<any[]> {
    const offset = Number(params.offset ?? 0);
    const limit = Math.min(100, Math.max(1, Number(params.limit ?? 100)));
    // Held requests count as unfinished plugin work, and the gateway waits for
    // them before it applies a config change. So polls are kept short.
    const timeoutMs = Math.min(8, Math.max(0, Number(params.timeout ?? 0))) * 1000;
    if (offset > 0) this.updates = this.updates.filter((update) => update.update_id >= offset);
    const ready = () => this.updates.slice(0, limit);
    if (this.updates.length || !timeoutMs) return ready();
    await new Promise<void>((resolve) => {
      const done = () => {
        clearTimeout(timer);
        this.waiters.delete(done);
        resolve();
      };
      const timer = setTimeout(done, timeoutMs);
      this.waiters.add(done);
      req.on?.("close", done);
    });
    return ready();
  }

  /** Answers one Bot API call. Returns the value for `result`. */
  async call(method: string, params: any, req: any, files: Record<string, Upload> = {}): Promise<unknown> {
    const chatId = Number(params.chat_id);
    switch (method.toLowerCase()) {
      case "getme":
        return this.botUser();
      case "getupdates":
        return this.getUpdates(params, req);
      case "deletewebhook":
      case "setwebhook":
      case "close":
      case "logout":
      case "answercallbackquery":
      case "setchatmenubutton":
      case "setmydescription":
      case "setmyshortdescription":
      case "setmyname":
      case "pinchatmessage":
        return true;
      case "getwebhookinfo":
        return { url: "", has_custom_certificate: false, pending_update_count: this.updates.length };
      case "setmycommands":
        this.commands = Array.isArray(params.commands) ? params.commands : [];
        return true;
      case "deletemycommands":
        this.commands = [];
        return true;
      case "getmycommands":
        return this.commands;
      case "getchat":
        return { id: chatId, type: "private", first_name: this.chats.get(chatId)?.name ?? "Someone" };
      case "getchatmember":
        return { status: "member", user: { id: Number(params.user_id), is_bot: false, first_name: this.chats.get(chatId)?.name ?? "Someone" } };
      case "getuserprofilephotos":
        return { total_count: 0, photos: [] };
      case "sendchataction": {
        this.chat(chatId).typingUntil = Date.now() + 6000;
        return true;
      }
      case "sendmessage": {
        const chat = this.chat(chatId);
        chat.typingUntil = 0;
        const message = this.push(chat, { from: "bot", text: String(params.text ?? ""), html: String(params.parse_mode ?? "").toLowerCase() === "html", buttons: readButtons(params.reply_markup) });
        return this.toApiMessage(chat, message);
      }
      case "sendphoto":
      case "senddocument":
      case "sendvideo":
      case "sendaudio":
      case "sendvoice":
      case "sendanimation": {
        const chat = this.chat(chatId);
        chat.typingUntil = 0;
        const caption = String(params.caption ?? "");
        const html = String(params.parse_mode ?? "").toLowerCase() === "html";
        const upload = Object.values(files)[0];
        const mime = upload && pictureType(upload.bytes);
        const sound = upload && !mime ? soundType(upload.bytes) : undefined;
        const message = this.push(chat, sound ? { from: "bot", text: caption, html, audio: this.keep({ bytes: upload.bytes, mime: sound }), buttons: readButtons(params.reply_markup) } : mime ? { from: "bot", text: caption, html, photo: this.keep({ bytes: upload.bytes, mime }), buttons: readButtons(params.reply_markup) } : { from: "bot", text: caption ? `[attachment] ${caption}` : "[attachment]", html });
        return this.toApiMessage(chat, message);
      }
      case "editmessagetext": {
        const chat = this.chat(chatId);
        const message = chat.messages.find((entry) => entry.id === Number(params.message_id));
        if (!message) throw new Error("Bad Request: message to edit not found");
        message.text = String(params.text ?? "");
        message.html = String(params.parse_mode ?? "").toLowerCase() === "html";
        message.edited = true;
        message.buttons = readButtons(params.reply_markup);
        return this.toApiMessage(chat, message);
      }
      case "editmessagereplymarkup": {
        const chat = this.chat(chatId);
        const message = chat.messages.find((entry) => entry.id === Number(params.message_id));
        if (!message) throw new Error("Bad Request: message to edit not found");
        message.buttons = readButtons(params.reply_markup);
        return this.toApiMessage(chat, message);
      }
      case "deletemessage": {
        const chat = this.chat(chatId);
        chat.messages = chat.messages.filter((entry) => entry.id !== Number(params.message_id));
        return true;
      }
      case "setmessagereaction": {
        const chat = this.chat(chatId);
        const message = chat.messages.find((entry) => entry.id === Number(params.message_id));
        const reaction = Array.isArray(params.reaction) ? params.reaction[0]?.emoji : undefined;
        if (message) message.reaction = reaction;
        return true;
      }
      case "getfile": {
        const file = this.files.get(String(params.file_id));
        if (!file) throw new Error("Bad Request: file not found");
        return { file_id: params.file_id, file_unique_id: `u${params.file_id}`, file_size: file.bytes.length, file_path: file.path };
      }
      default:
        this.unknownMethods.set(method, (this.unknownMethods.get(method) ?? 0) + 1);
        return true;
    }
  }

  /** Handles `/bot<token>/<method>` and `/file/bot<token>/<path>` below `prefix`. */
  async handleBotApi(req: any, res: any, rest: string, expectedToken: string): Promise<void> {
    const json = (status: number, body: unknown) => {
      res.statusCode = status;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(body));
    };
    const fileMatch = /^\/file\/bot([^/]+)\/(.+)$/.exec(rest);
    if (fileMatch) {
      const file = fileMatch[1] === expectedToken ? this.file(decodeURIComponent(fileMatch[2])) : undefined;
      if (!file) return json(404, { ok: false, error_code: 404, description: "Not Found" });
      res.statusCode = 200;
      res.setHeader("Content-Type", file.mime);
      res.setHeader("Content-Length", String(file.bytes.length));
      res.end(file.bytes);
      return;
    }
    const match = /^\/bot([^/]+)\/([A-Za-z]+)$/.exec(rest);
    if (!match) return json(404, { ok: false, error_code: 404, description: "Not Found" });
    if (match[1] !== expectedToken) return json(401, { ok: false, error_code: 401, description: "Unauthorized" });

    let params: any = Object.fromEntries(new URL(req.url, "http://localhost").searchParams);
    let files: Record<string, Upload> = {};
    if (req.method === "POST") {
      const type = String(req.headers?.["content-type"] ?? "");
      const body = await readBody(req);
      if (type.includes("application/json")) {
        try {
          params = { ...params, ...JSON.parse(body.toString("utf8") || "{}") };
        } catch {
          return json(400, { ok: false, error_code: 400, description: "Bad Request: invalid JSON" });
        }
      } else if (type.includes("multipart/form-data")) {
        const parts = multipart(body, type);
        params = { ...params, ...parts.fields };
        files = parts.files;
      } else if (type.includes("application/x-www-form-urlencoded")) {
        params = { ...params, ...Object.fromEntries(new URLSearchParams(body.toString("utf8"))) };
      }
    }
    try {
      const result = await this.call(match[2], params, req, files);
      if (!res.writableEnded) json(200, { ok: true, result });
    } catch (error) {
      json(400, { ok: false, error_code: 400, description: error instanceof Error ? error.message : String(error) });
    }
  }
}
