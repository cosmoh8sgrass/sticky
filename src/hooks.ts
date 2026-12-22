import { describeToolCall, type Activity } from "./activity.ts";
import { createBackground } from "./background.ts";
import { applyClerk, clerkTurn, type Clerk } from "./clerk.ts";
import { buildHelperContext, readyPrompt, scanGreeting, scanPrompt } from "./context.ts";
import { inspectInbound, inspectOutbound, safeReplacement, stripSelfNotes, type InboundSignal } from "./guard.ts";
import type { Notifier } from "./notify.ts";
import type { Screen } from "./screen.ts";
import type { Exchange, StandIn } from "./stand-in.ts";
import type { Store } from "./store.ts";
import { HELPER_TOOLS, dueWork, weekStats, type StickySettings } from "./tools.ts";
import type { Binding, Device, Route } from "./types.ts";
import { createWaiting, type Urgent } from "./waiting.ts";

type Deps = { store: Store; notifier: Notifier; settings: () => StickySettings; activity: Activity; screen?: Screen; clerk?: Clerk; standIn?: StandIn; clerkDelayMs?: number; slowMs?: number; giveUpMs?: number; rulesAfterMs?: number };

const TURN_AWAY =
  "Hello! I am Sticky, a helper for one family's devices. To start, scan the Sticky sticker on the device you need help with.";

const OWNER_HELP =
  "Sticky is set up. Send me a photo of a device's label (or its make and model) and say whose it is, and I will find its manual and make a sticker. Send /sticky for a status check.";

// Discovery helpers the runtime needs so the model can load a tool's schema.
const ALWAYS_ALLOWED = new Set(["tool_search", "tool_describe", "toolsearch"]);

function agentFromSessionKey(sessionKey: string | undefined): string | undefined {
  const match = /^agent:([^:]+):/.exec(sessionKey ?? "");
  return match?.[1];
}

function bareToolName(name: string): string {
  return name.replace(/^mcp__openclaw__/, "").toLowerCase();
}

/**
 * What the person typed. OpenClaw puts a "[Mon 2026-12-21 16:16 GMT+4]" stamp in front of a turn,
 * and one "[media attached: <path>]" line for each file they sent.
 */
const TURN_PREFIX = /^(?:\s*\[(?:[A-Z][a-z]{2} \d{4}-\d\d-\d\d|media attached)[^\]\n]*\])+\s*/;
function typedWords(turn: string): { said: string; hasMedia: boolean } {
  const prefix = TURN_PREFIX.exec(turn)?.[0] ?? "";
  return { said: turn.slice(prefix.length), hasMedia: prefix.includes("[media attached") };
}
const WORDLESS = "(a photo or a voice note)";

/**
 * The channel's name ("telegram") for a turn. In agent hooks `channelId` holds
 * the chat's id, not the channel, so it is never used here.
 */
function channelOf(ctx: any): string | undefined {
  const name = ctx.channel ?? ctx.messageProvider;
  return typeof name === "string" && /^[a-z][a-z0-9_-]*$/i.test(name) ? name : undefined;
}

function stripAddress(value: string | undefined): string | undefined {
  return value?.replace(/^[a-z]+:(?:direct:|user:|chat:)?/i, "");
}

export function registerHooks(api: any, deps: Deps): void {
  const { store, notifier, settings, activity, screen, clerk, standIn, clerkDelayMs = 1500, slowMs, giveUpMs, rulesAfterMs = 7000 } = deps;
  const background = createBackground(api);
  const waiting = createWaiting({ store, notifier, background, ownerName: () => settings().ownerName, standIn: standIn && ((binding, said) => answerInstead(binding, said)), stoodIn: (sessionKey, reply) => stoodIn(sessionKey, reply), slowMs, giveUpMs });
  const freshScans = new Set<string>();
  const lastAlert = new Map<string, number>();

  const bindScan = (sessionKey: string, device: Device, sender: { channel?: string; senderId?: string; route: Route }): { rescan: boolean; firstEver: boolean } => {
    const previous = store.getBinding(sessionKey);
    const personKey = sender.senderId ? `${sender.channel ?? "chat"}:${sender.senderId}` : sessionKey;
    store.touchPerson(personKey);
    store.bind(sessionKey, device.id, personKey, sender.route);
    store.audit({ kind: "scan", sessionKey, detail: `${device.id} (${device.code})` });
    freshScans.add(sessionKey);
    return { rescan: previous?.deviceId === device.id, firstEver: !previous };
  };

  /**
   * The owner hears about a likely scam or danger without waiting for the helper's reply.
   * The safety check decides; the pattern rules decide only when it has no answer in time.
   */
  const headsUp = async (sessionKey: string, binding: Binding, said: string, signals: InboundSignal[]): Promise<void> => {
    const askedAt = new Date().toISOString();
    const urgent = signals.filter((signal) => signal.kind !== "secret_shared");
    const noAnswer = new Promise<undefined>((resolve) => urgent.length && setTimeout(resolve, rulesAfterMs).unref?.());
    const verdict = screen ? await Promise.race([screen(said), noAnswer]) : undefined;
    if (verdict && verdict.alert !== "none") waiting.flagged(sessionKey, verdict.alert);
    const reasons = verdict
      ? verdict.alert === "none"
        ? []
        : [verdict.reason || verdict.alert]
      : urgent.map((signal) => signal.reason);
    if (verdict && verdict.alert !== "none") store.audit({ kind: "tripwire", sessionKey, detail: `${verdict.alert}: ${verdict.reason} (safety check)` });
    else if (!verdict && signals.length) store.audit({ kind: "tripwire", sessionKey, detail: signals.map((signal) => `${signal.kind}: ${signal.reason}`).join("; ") });
    if (verdict?.alert === "none") activity.add({ kind: "check", session: sessionKey, title: "no sign of a scam or danger" });
    if (!reasons.length) return;
    if (Date.now() - (lastAlert.get(sessionKey) ?? 0) < 10 * 60_000) return;
    // If the helper already escalated, the owner has its fuller summary and needs no second ping.
    const escalatedAt = store.openCaseFor(sessionKey)?.escalation?.at;
    if (escalatedAt && escalatedAt >= askedAt) return;
    lastAlert.set(sessionKey, Date.now());
    const device = store.getDevice(binding.deviceId);
    const person = store.read().people[binding.personKey];
    await notifier.tellOwner(
      [
        `⚠️ Sticky: warning signs in ${person?.name ?? "a family member"}'s chat about "${device?.nickname ?? binding.deviceId}"`,
        `Signs: ${reasons.join("; ")}`,
        `They wrote: "${said.slice(0, 280)}"`,
        "The helper is answering them now. Details follow if it escalates.",
      ].join("\n"),
      sessionKey,
    );
  };

  // The case log is written once the reply is on its way, so nobody waits for it.
  const exchanges = new Map<string, { said: string; replies: string[]; timer?: ReturnType<typeof setTimeout> }>();
  const talks = new Map<string, Exchange[]>();
  const filing = new Map<string, Promise<void>>();
  const noteReply = (sessionKey: string | undefined, reply: string): void => {
    const exchange = sessionKey ? exchanges.get(sessionKey) : undefined;
    if (!sessionKey || !exchange) return;
    exchange.replies.push(reply);
    // A reply can arrive in several messages, so filing waits for the last one.
    clearTimeout(exchange.timer);
    exchange.timer = background.later(clerkDelayMs, () => fileExchange(sessionKey));
  };
  const fileExchange = async (sessionKey: string): Promise<void> => {
    const exchange = exchanges.get(sessionKey);
    exchanges.delete(sessionKey);
    clearTimeout(exchange?.timer);
    const binding = store.getBinding(sessionKey);
    if (!clerk || !binding || !exchange?.replies.length) return;
    const reply = exchange.replies.join("\n\n");
    const talk = talks.get(sessionKey) ?? [];
    const before = talk.at(-1)?.reply;
    talks.set(sessionKey, [...talk.slice(-5), { said: exchange.said, reply }]);
    // One chat's notes are filed in order: a slow note about the first message must not land after "it works now".
    const filed = (filing.get(sessionKey) ?? Promise.resolve()).then(() => file(binding, { before, said: exchange.said, reply }));
    filing.set(sessionKey, filed.catch(() => {}));
    await filed;
  };
  const file = async (binding: Binding, exchange: { before?: string; said: string; reply: string }): Promise<void> => {
    const { sessionKey } = binding;
    const update = await clerk!(clerkTurn(store, binding, exchange));
    if (!update) return;
    const { lines, closed } = applyClerk(store, binding, update);
    for (const title of lines) activity.add({ kind: "tool", agent: settings().helperAgentId, session: sessionKey, title });
    // The owner was called about this one, so the owner hears that it is over.
    if (closed?.escalation) {
      const who = store.read().people[binding.personKey]?.name ?? "The person";
      const device = store.getDevice(closed.deviceId)?.nickname ?? closed.deviceId;
      await notifier.tellOwner(`✅ Sticky: solved. ${who} says "${device}" is fine now.\nIt was: ${closed.problem}\nWhat worked: ${closed.resolution}\nCase ${closed.id} is closed.`, sessionKey);
    }
  };

  const answerInstead = async (binding: Binding, said: string): Promise<string | undefined> => {
    const { sessionKey } = binding;
    const context = buildHelperContext(store, binding, inspectInbound(said), said);
    const reply = stripSelfNotes((await standIn!({ owner: settings().ownerName, context, talk: talks.get(sessionKey) ?? [], said })) ?? "");
    return reply && inspectOutbound(reply).ok ? reply : undefined;
  };
  const stoodIn = (sessionKey: string, reply: string): void => {
    activity.add({ kind: "nudge", agent: settings().helperAgentId, session: sessionKey, title: "the model was slow, so a second try answered" });
    noteReply(sessionKey, reply);
  };

  /**
   * Runs once per message, as soon as it lands. A turn can sit in a queue behind another one,
   * and someone who smells burning should not wait for that.
   */
  const noticed = new Map<string, string[]>();
  const notice = (binding: Binding, said: string, hasMedia = false): void => {
    const signals = inspectInbound(said);
    // A stand-in reads words only. Answering as if there were no photo would be worse than waiting.
    waiting.arrived(binding, said || WORDLESS, { urgent: signals.find((signal) => signal.kind !== "secret_shared")?.kind as Urgent | undefined, canStandIn: Boolean(said.trim()) && !hasMedia });
    if (said.trim()) background.run(() => headsUp(binding.sessionKey, binding, said, signals));
  };
  // A scan ("/start PRN-…", or only the code) is not something they said.
  const isScan = (said: string): boolean => said.startsWith("/") || /^\W*(?:sticky\W+)?[a-z]{3}-[a-z0-9]{6}\W*$/i.test(said);

  api.on("message_received", (event: any, ctx: any) => {
    const sessionKey: string | undefined = ctx.sessionKey ?? event.sessionKey;
    if (agentFromSessionKey(sessionKey) !== settings().helperAgentId) return;
    const binding = store.getBinding(sessionKey);
    const said = String(event.content ?? "").trim();
    if (!binding || isScan(said)) return;
    noticed.set(sessionKey!, [...(noticed.get(sessionKey!) ?? []).slice(-4), said]);
    notice(binding, said, Boolean(event.media?.length || event.mediaStagingPending || event.originalMedia?.length));
  });

  const learnOwner = (ctx: any): void => {
    // A scheduled run of the owner's agent has nobody behind it, and names a chat that cannot be written to.
    if (!ctx.senderId || (ctx.trigger ?? "user") !== "user") return;
    const channel = channelOf(ctx);
    const to = ctx.chatId ?? stripAddress(ctx.from) ?? ctx.senderId;
    if (!channel || channel === "webchat" || !to) return;
    const owner = store.getOwner();
    if (owner?.to === String(to) && owner.sessionKey === ctx.sessionKey) return;
    store.setOwner({ name: settings().ownerName, channel, to: String(to), accountId: ctx.accountId, sessionKey: ctx.sessionKey });
  };

  // Telegram deep links arrive as "/start <code>". Handling it as a command
  // links the chat to the device before the model sees anything.
  api.registerCommand({
    name: "start",
    description: "Open a Sticky sticker",
    acceptsArgs: true,
    requireAuth: false,
    handler: async (ctx: any) => {
      const current = settings();
      if (ctx.agentId && ctx.agentId !== current.helperAgentId) {
        learnOwner(ctx);
        return { text: OWNER_HELP };
      }
      const device = store.getDevice(String(ctx.args ?? "").trim()) ?? store.findDeviceByCodeIn(ctx.args);
      if (!device || !ctx.sessionKey) {
        store.audit({ kind: "unbound_turned_away", sessionKey: ctx.sessionKey, detail: `/start ${String(ctx.args ?? "").slice(0, 40)}` });
        return { text: TURN_AWAY };
      }
      const route = { channel: ctx.channel, to: stripAddress(ctx.from) ?? ctx.senderId, accountId: ctx.accountId };
      const { rescan, firstEver } = bindScan(ctx.sessionKey, device, { channel: ctx.channel, senderId: ctx.senderId, route });
      freshScans.delete(ctx.sessionKey);
      // Someone who has chatted before is greeted by the model, which knows their language and what was going on.
      if (firstEver) {
        const greeting = scanGreeting(device, store.read().people[store.getBinding(ctx.sessionKey)!.personKey]);
        if (await notifier.send(route, greeting)) return { continueAgent: { prompt: readyPrompt(device, greeting) } };
      }
      waiting.arrived(store.getBinding(ctx.sessionKey)!, "");
      return { continueAgent: { prompt: scanPrompt(device, rescan) } };
    },
  });

  api.registerCommand({
    name: "sticky",
    description: "Sticky status for the owner",
    acceptsArgs: false,
    handler: async (ctx: any) => {
      const current = settings();
      if (ctx.agentId === current.helperAgentId) return { text: TURN_AWAY };
      learnOwner(ctx);
      const stats = weekStats(store);
      const due = dueWork(store);
      const devices = store.listDevices();
      const active = store.read().cases.filter((c) => c.status !== "resolved");
      return {
        text: [
          `Sticky: ${devices.length} devices, ${active.length} cases need attention.`,
          `Last 7 days: ${stats.scans} scans, ${stats.opened} cases, ${stats.resolvedWithoutOwner} fixed without you, ${stats.escalated} escalated.`,
          `Due now: ${due.followUps.length} follow-ups, ${due.maintenance.length} maintenance reminders.`,
          `Dashboard: ${current.dashboardUrl}`,
        ].join("\n"),
      };
    },
  });

  // A stranger who finds the bot gets one fixed line and no model call.
  // The sticker code is what lets a chat through.
  api.on(
    "before_agent_reply",
    (event: any, ctx: any) => {
      if (ctx.agentId !== settings().helperAgentId || !ctx.sessionKey) return;
      const device = store.findDeviceByCodeIn(event.cleanedBody);
      if (device) {
        bindScan(ctx.sessionKey, device, {
          channel: channelOf(ctx),
          senderId: ctx.senderId,
          route: { channel: channelOf(ctx), to: ctx.chatId ?? ctx.senderId, accountId: ctx.accountId },
        });
        return;
      }
      if (!store.getBinding(ctx.sessionKey)) {
        store.audit({ kind: "unbound_turned_away", sessionKey: ctx.sessionKey, detail: typedWords(String(event.cleanedBody ?? "")).said.slice(0, 80) });
        return { handled: true, reply: { text: TURN_AWAY } };
      }
    },
    { eligibleTriggers: ["user"] },
  );

  api.on("before_prompt_build", (event: any, ctx: any) => {
    const current = settings();
    if (ctx.agentId !== current.helperAgentId) {
      if (ctx.agentId === "main") learnOwner(ctx);
      return;
    }
    if (!ctx.sessionKey) return;
    const { said, hasMedia } = typedWords(String(event.currentUserMessage ?? event.prompt ?? ""));

    if (!store.getBinding(ctx.sessionKey)) {
      const device = store.findDeviceByCodeIn(said);
      if (device) {
        bindScan(ctx.sessionKey, device, {
          channel: channelOf(ctx),
          senderId: ctx.senderId,
          route: { channel: channelOf(ctx), to: ctx.chatId ?? ctx.senderId, accountId: ctx.accountId },
        });
      }
    }
    let binding = store.getBinding(ctx.sessionKey);
    if (!binding) {
      return { prependContext: "<sticky_context>\nNo device is linked to this chat. Ask them to scan a Sticky sticker. Do not help with anything else.\n</sticky_context>" };
    }
    // Later turns know the real chat id, which the first scan may not have had.
    if (ctx.chatId && binding.to !== String(ctx.chatId)) {
      binding = store.bind(ctx.sessionKey, binding.deviceId, binding.personKey, { channel: channelOf(ctx), to: String(ctx.chatId), accountId: ctx.accountId });
    }
    store.touchPerson(binding.personKey);

    // Only what the person typed is checked. Notes from Sticky and from the owner arrive as events.
    const fromPerson = (ctx.trigger ?? "user") === "user" && !said.startsWith("[Sticky");
    const signals = fromPerson ? inspectInbound(said) : [];
    if (fromPerson && (said.trim() || hasMedia) && !isScan(said)) {
      // A voice note only has words by now, so what was not noticed on arrival is noticed here.
      const early = noticed.get(ctx.sessionKey) ?? [];
      if (early.includes(said.trim())) noticed.set(ctx.sessionKey, early.toSpliced(early.indexOf(said.trim()), 1));
      else notice(binding, said, hasMedia);
      // A quick second message must not swallow the first exchange.
      background.run(() => fileExchange(ctx.sessionKey));
      exchanges.set(ctx.sessionKey, { said: said.trim() ? said : WORDLESS, replies: [] });
    }

    const sentInstead = waiting.nextTurn(ctx.sessionKey);
    const scanned = freshScans.delete(ctx.sessionKey);
    const device = store.getDevice(binding.deviceId);
    const context = buildHelperContext(store, binding, signals, fromPerson && !isScan(said) ? said : "", sentInstead);
    if (fromPerson && !isScan(said)) {
      const pages = [...context.matchAll(/^\[manual p\.(\d+)\]$/gm)].map((match) => Number(match[1])).sort((a, b) => a - b);
      activity.add({ kind: "context", session: ctx.sessionKey, title: pages.length ? `opened the manual at ${pages.length > 1 ? "pages" : "page"} ${pages.join(", ")}` : "gave the helper this device's notes and codes" });
    }
    return { prependContext: scanned && device ? `${context}\n${scanPrompt(device, false)}` : context };
  });

  // The helper's tool list is already cut down in config. This is the second
  // lock: it holds even if someone widens the config by mistake.
  api.on("before_tool_call", (event: any, ctx: any) => {
    const name = bareToolName(String(event.toolName));
    if (ctx.agentId !== settings().helperAgentId) {
      if (name.startsWith("sticky_")) activity.add({ kind: "tool", agent: ctx.agentId, session: ctx.sessionKey, title: describeToolCall(name, event.params) });
      return;
    }
    if ((HELPER_TOOLS as readonly string[]).includes(name)) {
      activity.add({ kind: "tool", agent: ctx.agentId, session: ctx.sessionKey, title: describeToolCall(name, event.params) });
      return;
    }
    if (ALWAYS_ALLOWED.has(name)) return;
    store.audit({ kind: "tool_blocked", sessionKey: ctx.sessionKey, detail: name });
    return { block: true, blockReason: "Sticky: the family helper may only search the manual and call the owner." };
  });

  // OpenClaw's own error text and status lines are written for the person who runs it.
  api.on("reply_payload_sending", (event: any, ctx: any) => {
    const sessionKey: string | undefined = event.sessionKey ?? ctx.sessionKey;
    if (agentFromSessionKey(sessionKey) !== settings().helperAgentId) return;
    const payload = event.payload ?? {};
    if (payload.isCompactionNotice || payload.isFallbackNotice || payload.isStatusNotice) return { cancel: true, reason: "sticky_internal_notice" };
    if (!payload.isError && !payload.failure) return;
    store.audit({ kind: "reply_replaced", sessionKey, detail: `the turn failed: ${String(payload.text ?? "").slice(0, 160)}` });
    waiting.failed(sessionKey!);
    return { cancel: true, reason: "sticky_error_not_for_family" };
  });

  api.on("message_sending", (event: any, ctx: any) => {
    const current = settings();
    let sessionKey: string | undefined = ctx.sessionKey;
    if (!sessionKey) {
      sessionKey = Object.values(store.read().bindings).find((binding) => binding.to && binding.to === String(event.to) && (!binding.channel || binding.channel === ctx.channelId))?.sessionKey;
    }
    if (agentFromSessionKey(sessionKey) !== current.helperAgentId) return;
    const original = String(event.content ?? "");
    if (/^\W*NO_REPLY\W*$/i.test(original)) return { cancel: true, cancelReason: "sticky_silent" };
    if (sessionKey && !waiting.answered(sessionKey)) return { cancel: true, cancelReason: "sticky_stand_in_was_faster" };
    const content = stripSelfNotes(original);
    const verdict = inspectOutbound(content);
    noteReply(sessionKey, verdict.ok ? content : safeReplacement(current.ownerName));
    if (verdict.ok) return content === original ? undefined : { content };
    store.audit({ kind: "reply_replaced", sessionKey, detail: `${verdict.rule}: ${verdict.sentence.slice(0, 160)}` });
    void notifier.tellOwner(`⚠️ Sticky stopped one of its own replies (${verdict.rule.replace(/_/g, " ")}). The person was told to wait for you. Please check in with them.`, sessionKey);
    return { content: safeReplacement(current.ownerName) };
  });
}
