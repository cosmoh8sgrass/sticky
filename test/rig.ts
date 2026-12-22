/**
 * The hooks, taps, store and notifier as the gateway wires them, on a stand-in for the OpenClaw
 * plugin API. The shapes of `ctx` were copied from a live gateway log.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Activity } from "../src/activity.ts";
import { createBackground } from "../src/background.ts";
import { createPacks } from "../src/cards.ts";
import type { Clerk } from "../src/clerk.ts";
import { registerHooks } from "../src/hooks.ts";
import { createNotifier } from "../src/notify.ts";
import type { Screen } from "../src/screen.ts";
import type { Exchange, StandIn } from "../src/stand-in.ts";
import { Store } from "../src/store.ts";
import { createTaps } from "../src/taps.ts";
import { registerTools, type StickySettings } from "../src/tools.ts";
import type { Card } from "../src/types.ts";
import type { Words } from "../src/words.ts";

export const SETTINGS: StickySettings = { helperAgentId: "helper", ownerName: "Sam", dashboardUrl: "http://x/sticky", sheetUrl: "http://x/sticky/sheet", sandbox: false };

export type Sent = { to: string; text: string; buttons: { text: string; tap: string }[] };

type Options = {
  screen?: Screen;
  clerk?: Clerk;
  standIn?: StandIn;
  lifecycle?: object;
  /** What the model answers, by the purpose of the call. */
  model?: (purpose: string, input: string) => unknown;
  words?: Record<string, Words>;
  slowMs?: number;
  giveUpMs?: number;
  rulesAfterMs?: number;
};

const buttonsOf = (rows: any[][] | undefined) => (rows ?? []).flat().map((button) => ({ text: button.text, tap: String(button.callback_data).replace(/^sticky:/, "") }));

export function rig({ screen, clerk, standIn, lifecycle, model, words, ...timing }: Options = {}) {
  const store = new Store(fs.mkdtempSync(path.join(os.tmpdir(), "sticky-rig-")));
  const handlers = new Map<string, (event: any, ctx: any) => any>();
  const commands = new Map<string, (ctx: any) => any>();
  const tools = new Map<string, any>();
  const delivered: Sent[] = [];
  const asked: string[] = [];
  let onTap: (ctx: any) => Promise<any>;
  // What reaches a chat as an event. Like OpenClaw, a second event with the same key is accepted and then dropped.
  const heard = new Map<string, string>();
  const deliver = async (message: any) => void delivered.push({ to: message.to, text: message.text, buttons: buttonsOf(message.payload?.channelData?.telegram?.buttons) });
  const api = {
    on: (name: string, handler: (event: any, ctx: any) => any) => handlers.set(name, handler),
    registerCommand: (command: any) => commands.set(command.name, command.handler),
    registerInteractiveHandler: (entry: any) => (onTap = entry.handler),
    registerTool: (tool: any, meta: { name: string }) => tools.set(meta.name, tool),
    logger: { info() {}, warn() {} },
    lifecycle,
    runtime: {
      config: { current: () => ({}) },
      channel: { outbound: { loadAdapter: async () => ({ sendText: deliver, sendPayload: deliver }) } },
      system: {
        enqueueSystemEvent() {},
        captureSessionEventTarget: async () => ({}),
        enqueueSessionEvent: (text: string, options: { idempotencyKey: string }) => {
          if (!heard.has(options.idempotencyKey)) heard.set(options.idempotencyKey, text);
          return { accepted: Promise.resolve({ ok: true }) };
        },
      },
      llm: model && {
        complete: async ({ purpose, messages }: any) => {
          asked.push(purpose);
          return { text: JSON.stringify(model(purpose, messages[0].content)) };
        },
      },
    },
  };
  const activity = new Activity();
  const notifier = createNotifier(api, store, activity);
  const background = createBackground(api);
  const settings = () => SETTINGS;
  const packs = createPacks(api, { store, shipped: words ?? {} });
  const talks = new Map<string, Exchange[]>();
  const taps = createTaps({ store, notifier, settings, activity, packs, background, remember: (sessionKey, exchange) => void talks.set(sessionKey, [...(talks.get(sessionKey) ?? []), exchange]) });
  registerTools(api, { store, notifier, settings, taps, packs, background });
  registerHooks(api, { store, notifier, settings, activity, taps, packs, talks, screen, clerk, standIn, clerkDelayMs: 5, ...timing });

  /** Presses a button in a chat the way OpenClaw hands it over. Returns what was replied and how the old message was left. */
  const tap = async (chat: string, data: string) => {
    const replies: Sent[] = [];
    let left: { text: string; tap: string }[] | undefined;
    const result = await onTap({
      channel: "telegram",
      accountId: "default",
      callback: { data: `sticky:${data}`, namespace: "sticky", payload: data, messageId: 1, chatId: chat },
      respond: {
        reply: async ({ text, buttons }: any) => void replies.push({ to: chat, text, buttons: buttonsOf(buttons) }),
        editButtons: async ({ buttons }: any) => void (left = buttonsOf(buttons)),
      },
    });
    await settle();
    return { ...replies[0], replies, submitted: result.submitText as string | undefined, left };
  };
  const callTool = async (sessionKey: string, name: string, params: Record<string, unknown>) => {
    const registered = tools.get(name);
    const tool = typeof registered === "function" ? registered({ agentId: "helper", sessionKey }) : registered;
    return (await tool.execute("call-1", params)).content[0].text as string;
  };
  const scan = (chat: string, code: string) => commands.get("start")!({ agentId: "helper", sessionKey: helperTurn(chat).sessionKey, channel: "telegram", senderId: chat, from: `telegram:${chat}`, accountId: "default", args: code });
  const outbox = () => {
    const file = path.join(store.dir, "outbox.jsonl");
    return fs.existsSync(file) ? fs.readFileSync(file, "utf8").trim().split("\n").map((line) => JSON.parse(line)) : [];
  };
  return { store, handlers, commands, delivered, outbox, heard, asked, tap, scan, callTool, packs, talks };
}

export const helperTurn = (chat: string, extra: Record<string, unknown> = {}) => ({
  agentId: "helper",
  sessionKey: `agent:helper:telegram:direct:${chat}`,
  channel: "telegram",
  messageProvider: "telegram",
  // In agent hooks this field carries the chat id, not the channel name.
  channelId: chat,
  chatId: chat,
  senderId: chat,
  accountId: "default",
  trigger: "user",
  ...extra,
});

export const replyButtons = (reply: any) => buttonsOf(reply.channelData?.telegram?.buttons);

export const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

export const CARDS: Card[] = [
  { id: "c1", see: "OE on the display", code: "OE", means: "The water can't drain.", steps: ["Straighten the hose at the back.", "Clean the small filter at the bottom."], page: 34 },
  { id: "c2", see: "LE on the display", code: "LE", means: "The motor is overloaded.", steps: ["Switch it off for 30 minutes, then start it again."], page: 35 },
  { id: "c3", see: "tE on the display", code: "tE", means: "A sensor has failed.", steps: [], page: 35 },
];
