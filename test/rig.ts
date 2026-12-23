/**
 * The hooks, taps, store and notifier as the gateway wires them, on a stand-in for the OpenClaw
 * plugin API. The shapes of `ctx` were copied from a live gateway log.
 */
import fs from "node:fs";
import path from "node:path";
import { Activity } from "../src/activity.ts";
import { createBackground } from "../src/background.ts";
import { createPacks } from "../src/cards.ts";
import type { Clerk } from "../src/clerk.ts";
import { registerHooks } from "../src/hooks.ts";
import { createNotifier } from "../src/notify.ts";
import type { Screen } from "../src/screen.ts";
import type { Exchange, StandIn } from "../src/stand-in.ts";
import { createTaps } from "../src/taps.ts";
import { registerTools, type StickySettings } from "../src/tools.ts";
import type { Card } from "../src/types.ts";
import type { Voice } from "../src/voice.ts";
import type { Words } from "../src/words.ts";
import { tempStore } from "./temp.ts";

export const SETTINGS: StickySettings = { helperAgentId: "helper", ownerName: "Sam", dashboardUrl: "http://x/sticky", sheetUrl: "http://x/sticky/sheet", sandbox: false };

export type Sent = { to: string; text: string; buttons: { text: string; tap: string }[]; silent?: boolean; picture?: string };

type Options = {
  screen?: Screen;
  clerk?: Clerk;
  standIn?: StandIn;
  lifecycle?: object;
  /** What the model answers, by the purpose of the call. */
  model?: (purpose: string, input: string) => unknown;
  words?: Record<string, Words>;
  voice?: Voice;
  slowMs?: number;
  urgentMs?: number;
  chaseMs?: number;
  retryMs?: number[];
  settings?: Partial<StickySettings>;
  /** Loses the first messages of this many, the way Telegram does when the line drops. */
  losing?: number;
  giveUpMs?: number;
  unsureMs?: number;
  rulesAfterMs?: number;
  gatherMs?: number;
};

const buttonsOf = (rows: any[][] | undefined) => (rows ?? []).flat().map((button) => ({ text: button.text, tap: String(button.callback_data).replace(/^sticky:/, "") }));

export function rig({ screen, clerk, standIn, lifecycle, model, words, voice, chaseMs, retryMs, settings: own, losing = 0, ...timing }: Options = {}) {
  const store = tempStore();
  const handlers = new Map<string, (event: any, ctx: any) => any>();
  const commands = new Map<string, (ctx: any) => any>();
  const tools = new Map<string, any>();
  const delivered: Sent[] = [];
  const asked: string[] = [];
  let onTap: (ctx: any) => Promise<any>;
  /** What the owner's own agent is told without being asked. */
  const notes: string[] = [];
  const deliver = async (message: any) => {
    if (losing-- > 0) throw new Error("the line dropped");
    delivered.push({ to: message.to, text: message.text, buttons: buttonsOf(message.payload?.channelData?.telegram?.buttons), ...(message.silent ? { silent: true } : {}), ...(message.mediaUrl ? { picture: message.mediaUrl } : {}) });
  };
  const api = {
    on: (name: string, handler: (event: any, ctx: any) => any) => handlers.set(name, handler),
    registerCommand: (command: any) => commands.set(command.name, command.handler),
    registerInteractiveHandler: (entry: any) => (onTap = entry.handler),
    registerTool: (tool: any, meta: { name: string }) => tools.set(meta.name, tool),
    logger: { info() {}, warn() {} },
    lifecycle,
    runtime: {
      config: { current: () => ({}) },
      channel: { outbound: { loadAdapter: async () => ({ sendText: deliver, sendPayload: deliver, sendMedia: deliver }) } },
      system: {
        enqueueSystemEvent: (text: string) => void notes.push(text),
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
  const background = createBackground(api);
  const notifier = createNotifier(api, store, activity, background, { retryMs, quietHours: () => own?.quietHours ?? "off" });
  const settings = () => ({ ...SETTINGS, ...own });
  const packs = createPacks(api, { store, activity, shipped: words ?? {} });
  const talks = new Map<string, Exchange[]>();
  const taps = createTaps({ store, notifier, settings, activity, packs, background, voice, chaseMs, remember: (sessionKey, exchange) => void talks.set(sessionKey, [...(talks.get(sessionKey) ?? []), exchange]) });
  registerTools(api, { store, notifier, settings, taps, packs, background, activity });
  const hooks = registerHooks(api, { store, notifier, settings, activity, taps, packs, talks, screen, clerk, standIn, clerkDelayMs: 5, ...timing });

  /** Presses a button in a chat the way OpenClaw hands it over. Returns what was replied and how the old message was left. */
  let messages = 0;
  const tap = async (chat: string, data: string, messageId = ++messages) => {
    const replies: Sent[] = [];
    let left: { text: string; tap: string }[] | undefined;
    const result = await onTap({
      channel: "telegram",
      accountId: "default",
      callback: { data: `sticky:${data}`, namespace: "sticky", payload: data, messageId, chatId: chat },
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
  /** Someone's own words, all the way to the point where the helper would take over. True when Sticky answered by itself. */
  const type = async (chat: string, content: string, media?: object[], timestamp = Date.now()) => {
    handlers.get("message_received")!({ content, media, timestamp }, { channelId: "telegram", sessionKey: helperTurn(chat).sessionKey });
    const turn = await handlers.get("before_dispatch")!({ content, channel: "telegram" }, { ...helperTurn(chat), channelId: "telegram", conversationId: chat });
    await settle();
    return Boolean(turn?.handled);
  };
  /** What the helper is told at the start of a turn. */
  const context = (chat: string, prompt: string): string => handlers.get("before_prompt_build")!({ prompt }, helperTurn(chat)).prependContext;
  return { store, activity, handlers, commands, delivered, outbox, notes, asked, tap, type, context, scan, callTool, packs, talks, taps, hooks, notifier };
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

/** Asha, who has just scanned the washing machine, and Sam, who has written to Sticky before. */
export async function scanned(options: Options = {}) {
  const setup = rig(options);
  const device = setup.store.addDevice({ nickname: "Washing machine", kind: "washer" });
  setup.store.patchDevice(device.id, (d) => void (d.cards = { english: structuredClone(CARDS) }));
  setup.store.setOwner({ name: "Sam", channel: "telegram", to: "5550100", sessionKey: "agent:main:telegram:direct:5550100" });
  // Not a new phone, so the owner is not told about it.
  setup.store.touchPerson("telegram:7");
  const greeting = await setup.scan("7", device.code);
  setup.store.setPersonName("telegram:7", "Asha");
  const { sessionKey } = helperTurn("7");
  const toOwner = () => setup.delivered.filter((message) => message.to === "5550100");
  const toAsha = () => setup.delivered.filter((message) => message.to === "7");
  const only = () => setup.store.read().cases.at(-1)!;
  return { ...setup, device, greeting, sessionKey, toOwner, toAsha, only, see: (id: string) => setup.tap("7", `see:${device.code}:${id}`) };
}
export const button = (message: { buttons: { text: string; tap: string }[] }, text: string) => message.buttons.find((entry) => entry.text === text)!.tap;
