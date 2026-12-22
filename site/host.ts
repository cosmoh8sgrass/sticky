/**
 * Sticky in a browser tab, with nothing to install.
 *
 * This is the plugin's own code: its hooks, taps, store, words and dashboard, on the stand-in Bot
 * API the sandbox uses. Only OpenClaw and the model are missing. What a tap can answer is answered
 * here for real. What needs a model is played back from recordings of the real thing.
 */
import { Activity } from "../src/activity.ts";
import { createBackground } from "../src/background.ts";
import { createPacks } from "../src/cards.ts";
import { callOwner } from "../src/escalate.ts";
import { registerHooks } from "../src/hooks.ts";
import { createNotifier } from "../src/notify.ts";
import { dashboardHtml, qrSvg, sheetHtml, type SheetOptions } from "../src/pages.ts";
import type { Exchange } from "../src/stand-in.ts";
import { TelegramSim } from "../src/sim.ts";
import { Store } from "../src/store.ts";
import { createTaps } from "../src/taps.ts";
import { registerTools, stickerLink, type StickySettings } from "../src/tools.ts";
import type { Binding, Db, Device } from "../src/types.ts";
import { spoken, voiceFor, type Voice } from "../src/voice.ts";
import REPLIES from "../assets/replies.json";
import WORDS from "../assets/words.json";
import { ENGLISH, type Words } from "../src/words.ts";
import PROFILE from "../demo/brightjet-2100-profile.json";
import { putSample } from "../src/sample.ts";
import PAGES from "./dist/pages/pages.json";
import files from "./shims/fs.ts";
import SAMPLE from "./sample.json";

/** What happened after a message in the real sandbox. Times are in milliseconds after it was sent. */
type Step =
  | { at: number; does: "activity"; kind: any; title: string }
  | { at: number; does: "reply"; text: string; html: boolean }
  /** The helper chose this ready answer, by the words on its button. */
  | { at: number; does: "ready"; see: string }
  | { at: number; does: "case"; problem: string; step?: string; resolution?: string }
  | { at: number; does: "escalate"; reason: string; urgency: "now" | "today" | "whenever"; summary: string };
type Recording = { persona: "mum" | "dad"; kind: string; text: string; photo?: string; steps: Step[] };

const OWNER = 5_550_100;
const PEOPLE = { 5550001: { name: "Meena", language: "english" }, 5550002: { name: "Ravi", language: "hindi in latin letters" } } as const;
const SETTINGS: StickySettings = { helperAgentId: "helper", ownerName: "Sam", demoUrl: `${location.origin}${location.pathname}`, dashboardUrl: "#dashboard", sheetUrl: "#stickers", sandbox: true };
const recordings = SAMPLE.recordings as Recording[];

const store = new Store("/sticky");
store.update((db: Db) => {
  db.owner = { name: SETTINGS.ownerName, channel: "telegram", to: String(OWNER), sessionKey: `agent:main:telegram:direct:${OWNER}` };
  for (const device of SAMPLE.devices as unknown as Device[]) db.devices[device.id] = device;
  const now = new Date().toISOString();
  for (const [id, person] of Object.entries(PEOPLE)) db.people[`telegram:${id}`] = { key: `telegram:${id}`, ...person, firstSeen: now, lastSeen: now };
});

// The made-up printer is the only one whose manual may be shown here: the others belong to their makers.
const madeUp = putSample(store, PROFILE, { pages: PAGES.pages, paged: true, pdf: new Uint8Array() });
// The same on every visit, so that its sticker still opens it.
store.patchDevice(madeUp.id, (device) => void (device.code = "PRN-BRTJET"));

const sim = new TelegramSim({ fresh: true });
const handlers = new Map<string, (event: any, ctx: any) => any>();
const commands = new Map<string, (ctx: any) => any>();
let onTap: (ctx: any) => Promise<any>;
const send = async (message: any) => {
  const buttons = message.payload?.channelData?.telegram?.buttons;
  if (message.payload?.audioAsVoice) {
    await sim.call("sendVoice", { chat_id: message.to }, {}, { voice: { bytes: new Uint8Array([0x4f, 0x67, 0x67, 0x53]) as any, mime: "audio/ogg" } });
    const { audio } = sim.snapshot().chats.find((chat) => chat.id === Number(message.to))!.messages.at(-1)!;
    readings.set(audio!, readings.get(message.mediaUrl)!);
    say(audio!);
    return;
  }
  if (message.mediaUrl) {
    await sim.call("sendPhoto", { chat_id: message.to, caption: message.text, reply_markup: buttons && { inline_keyboard: buttons } }, {}, { photo: { bytes: new Uint8Array([0x89, 0x50, 0x4e, 0x47]) as any, mime: "image/png" } });
    const { photo } = sim.snapshot().chats.find((chat) => chat.id === Number(message.to))!.messages.at(-1)!;
    // It was drawn when this page was built, under the name the plugin gives it.
    photos.set(photo!, photos.get(message.mediaUrl) ?? `pages/${message.mediaUrl.split("-").at(-1)}`);
    return;
  }
  await sim.call("sendMessage", { chat_id: message.to, text: message.text, reply_markup: buttons && { inline_keyboard: buttons } }, {});
};
const api = {
  on: (name: string, handler: any) => handlers.set(name, handler),
  registerCommand: (command: any) => commands.set(command.name, command.handler),
  registerInteractiveHandler: (entry: any) => (onTap = entry.handler),
  registerTool: () => {},
  logger: { info() {}, warn: (line: string) => console.warn(line) },
  runtime: {
    config: { current: () => ({}) },
    channel: { outbound: { loadAdapter: async () => ({ sendText: send, sendPayload: send, sendMedia: send }) } },
    system: { enqueueSystemEvent() {} },
  },
};
const photos = new Map<string, string>();
/** This page has no key and sends nothing anywhere, so the browser itself reads aloud. */
const readings = new Map<string, { text: string; locale: string }>();
const say = (id: string): void => {
  const { text, locale } = readings.get(id)!;
  speechSynthesis.cancel();
  speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(text), { lang: locale }));
};
const voice: Voice | undefined = "speechSynthesis" in window ? async (text, language) => {
  const file = `reading-${readings.size}`;
  readings.set(file, { text: spoken(text), locale: voiceFor(text, language).slice(0, 5) });
  return { file, asVoice: true };
} : undefined;
const activity = new Activity();
const notifier = createNotifier(api, store, activity);
const background = createBackground(api);
const settings = () => SETTINGS;
const packs = createPacks(api, { store, shipped: WORDS as any, replies: REPLIES });
const talks = new Map<string, Exchange[]>();
const taps = createTaps({ store, notifier, settings, activity, packs, background, voice, remember: (key, exchange) => void talks.set(key, [exchange]) });
registerTools(api, { store, notifier, settings, taps, packs, background });
registerHooks(api, { store, notifier, settings, activity, taps, packs, talks });
store.onAudit = (event) => {
  const kind = ({ scan: "scan", unbound_turned_away: "turned_away", escalation: "escalation" } as const)[event.kind as "scan"];
  if (kind) activity.add({ kind, session: event.sessionKey, title: event.detail });
};

const sessionOf = (id: number): string => (id === OWNER ? `agent:main:telegram:direct:${id}` : `agent:helper:telegram:direct:${id}`);
const later = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Lines this page puts in a chat itself, where the real helper or the owner's agent would answer. */
const notes = new Map<number, { id: number; from: "page"; text: string; html: false; at: number }[]>();
const note = (chat: number, text: string): void => void notes.set(chat, [...(notes.get(chat) ?? []), { id: -Date.now(), from: "page", text, html: false, at: Date.now() }]);

const playing = new Set<number>();
async function play(chat: number, binding: Binding, recording: Recording): Promise<void> {
  const started = Date.now();
  playing.add(chat);
  for (const step of recording.steps) {
    await later(started + step.at - Date.now());
    if (step.does === "activity") activity.add({ kind: step.kind, session: binding.sessionKey, title: step.title });
    if (step.does === "reply") await sim.call("sendMessage", { chat_id: chat, text: step.text, parse_mode: step.html ? "HTML" : "" }, {});
    if (step.does === "ready") {
      const card = store.getDevice(binding.deviceId)?.cards?.english.find((entry) => entry.see === step.see);
      if (card) await taps.sendReady(binding, card.id);
    }
    if (step.does === "case") store.upsertCase(binding, (c) => {
      c.problem ||= step.problem;
      if (step.step) c.steps.push(step.step);
    });
    if (step.does === "escalate") await callOwner({ store, notifier, background }, binding, step);
  }
  playing.delete(chat);
  await taps.askAboutScam(binding);
}

async function deliver(update: any): Promise<void> {
  const tap = update.callback_query;
  if (tap) {
    const chat = tap.from.id;
    const [namespace, ...payload] = String(tap.data).split(":");
    const result = await onTap({
      channel: "telegram",
      callback: { data: tap.data, namespace, payload: payload.join(":"), messageId: tap.message.message_id, chatId: String(chat) },
      respond: {
        reply: ({ text, buttons }: any) => sim.call("sendMessage", { chat_id: chat, text, reply_markup: buttons && { inline_keyboard: buttons } }, {}),
        editButtons: ({ buttons }: any) => sim.call("editMessageReplyMarkup", { chat_id: chat, message_id: tap.message.message_id, reply_markup: { inline_keyboard: buttons } }, {}),
      },
    });
    if (result.submitText) note(chat, "Here the helper would look it up in the manual. That takes a model, which this page does not have.");
    return;
  }
  const { chat, text = "", caption, photo } = update.message;
  const said: string = caption ?? text;
  const sessionKey = sessionOf(chat.id);
  if (chat.id === OWNER) return note(chat.id, "Your own OpenClaw agent answers here. This page has no model, but the buttons under an alert work.");
  const ctx = { sessionKey, channelId: "telegram", conversationId: String(chat.id), senderId: String(chat.id) };
  const code = /^\/start\s+(\S+)/.exec(said)?.[1];
  if (code) {
    const reply = await commands.get("start")!({ agentId: "helper", sessionKey, channel: "telegram", senderId: String(chat.id), from: `telegram:${chat.id}`, args: code });
    return send({ to: chat.id, text: reply.text, payload: reply });
  }
  if (!photo && (await handlers.get("before_dispatch")!({ content: said, channel: "telegram" }, ctx))?.handled) return;
  const recording = recordings.find((entry) => entry.text === said);
  const binding = store.getBinding(sessionKey);
  if (photo && binding) {
    const file = `${photo[0].file_id}.jpg`;
    photos.set(file, photos.get(photo[0].file_id)!);
    files.writeFileSync(file, "");
    store.update((db) => void (db.bindings[sessionKey].media = { files: [file], at: new Date().toISOString() }));
  }
  if (recording && binding) return play(chat.id, binding, recording);
  note(chat.id, "Free text needs a model, and this page has none. Tap a button, type a code from the display, or play one of the recorded chats.");
}

let offset = 0;
async function drain(): Promise<void> {
  for (const update of (await sim.call("getUpdates", { offset, timeout: 0 }, {})) as any[]) {
    offset = update.update_id + 1;
    await deliver(update);
  }
}

/** The photo itself, where the plugin has an address for it. */
const photoIn = (id: string, at: string): string => photos.get(store.read().cases.find((c) => c.id === id)?.photos?.[Number(at)] ?? "") ?? "";
const own = (html: string): string => html.replaceAll("/sticky/assets/", "assets/").replace(/<a data-page="\/sticky\/photo"[^>]*>(<img) data-page="\/sticky\/photo" data-with="case=([\w-]+)&amp;at=(\d+)"/g, (_, tag, id, at) => `<a>${tag} src="${photoIn(id, at)}"`).replace(/data-page="\/sticky\/page" data-with="[^"]*card=(\w+)" href="#"/g, 'href="pages/$1.png"');

(window as any).stickyDemo = {
  async state() {
    const snapshot = sim.snapshot();
    const chats = snapshot.chats.map((chat) => ({ ...chat, typing: playing.has(chat.id), messages: [...chat.messages, ...(notes.get(chat.id) ?? [])].sort((a, b) => a.at - b.at) }));
    const devices = store.listDevices().map(({ code, nickname, kind, forPerson }) => ({ code, nickname, kind, forPerson }));
    // The page keeps what it is given, so it gets a copy.
    return structuredClone({ ownerName: SETTINGS.ownerName, devices, activity: activity.recent(80), ...snapshot, chats });
  },
  async send(body: { id: number; name: string; text: string; photo?: { mime: string; base64: string } }) {
    const message = sim.personSays({ id: body.id, name: body.name, text: body.text, photo: body.photo && { bytes: new Uint8Array() as any, mime: body.photo.mime } });
    if (message.photo) photos.set(message.photo, `data:${body.photo!.mime};base64,${body.photo!.base64}`);
    void drain();
  },
  async tap(body: { id: number; messageId: number; data: string }) {
    if (sim.personTaps(body)) void drain();
  },
  photo: (id: string) => photos.get(id),
  say,
  qr: (code: string) => `data:image/svg+xml,${encodeURIComponent(qrSvg(stickerLink(store.getDevice(code)!, SETTINGS)))}`,
  /** What to do here, in three steps that work without a model. */
  steps: ["Click the router's sticker on Mum's phone.", "Tap “Orange Internet light”, then “Still not working”.", "Look at Sam's phone, and answer from there."],
  /** What to offer in a chat about this kind of device: only what was recorded. */
  suggest: (persona: string, kind: string) => recordings.filter((entry) => entry.persona === persona && (entry.kind === kind || entry.kind === "any")).map(({ text, photo }) => (photo ? { text, photo } : text)),
  languages: ["english", ...Object.keys(WORDS)],
  languageOf: (id: number) => store.read().people[`telegram:${id}`]?.language,
  speak(id: number, language: string) {
    store.update((db) => void (db.people[`telegram:${id}`].language = language));
  },
  dashboard: () => own(dashboardHtml(store, SETTINGS)),
  /** There is no server to ask for the page again with other settings, so its lists and buttons ask the page around it. */
  stickers: (options: SheetOptions = {}) => own(sheetHtml(store.listDevices(), SETTINGS, { ...options, wordsOf: (device) => (WORDS as Record<string, Words>)[device.language ?? ""] ?? ENGLISH })).replace("</body>", "<script>go = function (name, value) { parent.stickySheet(name, value); };</script></body>"),
};
