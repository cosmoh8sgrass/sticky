import { describeToolCall, type Activity } from "./activity.ts";
import { createBackground } from "./background.ts";
import { applyClerk, clerkTurn, type Clerk } from "./clerk.ts";
import type { Packs } from "./cards.ts";
import { readCitation } from "./cite.ts";
import { buildHelperContext } from "./context.ts";
import { callOwner, showMedia, tellSolved, warnOwner } from "./escalate.ts";
import { inspectInbound, inspectOutbound, quote, stripSelfNotes, type InboundSignal } from "./guard.ts";
import { TAP_NAMESPACE, type Notifier } from "./notify.ts";
import { createLate } from "./late.ts";
import { sayIfItRepeats } from "./repeats.ts";
import type { Screen } from "./screen.ts";
import { readDoubt, type Exchange, type StandIn } from "./stand-in.ts";
import { CODE_PATTERN, nowIso, type Store } from "./store.ts";
import type { Message, Taps } from "./taps.ts";
import { HELPER_TOOLS, dueWork, weekStats, type StickySettings } from "./tools.ts";
import type { Binding, Device, Route } from "./types.ts";
import { createWaiting, type Substitute, type Urgent } from "./waiting.ts";
import { dial, ENGLISH, languageIn, LANGUAGES, say, type Words } from "./words.ts";

type Deps = { store: Store; notifier: Notifier; settings: () => StickySettings; activity: Activity; taps: Taps; packs: Packs; talks: Map<string, Exchange[]>; screen?: Screen; clerk?: Clerk; standIn?: StandIn; clerkDelayMs?: number; slowMs?: number; urgentMs?: number; giveUpMs?: number; unsureMs?: number; rulesAfterMs?: number; gatherMs?: number };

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
const PLACEHOLDER = /^<media:(\w+)>(?: \(\d+ \w+\))?\s*/;
/** With a speech model set up, a voice note arrives as `[Audio, machine-transcribed. …]: "their words"`. */
const TRANSCRIPT = /^\[Audio\b[^\]\n]*\]: ("(?:[^"\\]|\\.)*")\s*/;
/** `unheard` is a voice note or a video nobody turned into words. The helper cannot open it. */
export function typedWords(turn: string): { said: string; hasMedia: boolean; unheard: boolean } {
  const prefix = TURN_PREFIX.exec(turn)?.[0] ?? "";
  let said = turn.slice(prefix.length);
  const placeholder = PLACEHOLDER.exec(said);
  said = said.slice(placeholder?.[0].length ?? 0);
  const files = [...prefix.matchAll(/\[media attached[^\]\n]*\]/g)].map(([file]) => file).filter((file) => !/: \d+ files\]$/.test(file));
  const sound = (file: string): boolean => /\((?:audio|video)\b/.test(file);
  const spoken = TRANSCRIPT.exec(said);
  if (spoken) said = `${JSON.parse(spoken[1])} ${said.slice(spoken[0].length)}`.trim();
  const hasSound = files.some(sound) || /^(?:audio|video)$/.test(placeholder?.[1] ?? "");
  const hasPicture = files.some((file) => !sound(file)) || (placeholder ? !/^(?:audio|video)$/.test(placeholder[1]) : false);
  return { said, hasMedia: hasPicture, unheard: hasSound && !hasPicture && !said.trim() };
}
/** Enough for a long repair. A chat that writes more is stuck in a loop, or is playing with the bill. */
const MESSAGES_AN_HOUR = 40;
const ADDING_MS = 10 * 60_000;
const STRANGER_REPLY_MS = 10 * 60_000;
const RESUME_MS = 15 * 60_000;
/** Three safety checks in a row without an answer are an outage, not bad luck. */
const CHECKS_MISSED = 3;
const WORDLESS = "(a photo or a voice note)";
/** The helper's way of saying "send them that ready answer". */
const READY = /^\W*READY\W+(c\d+)\W*$/i;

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

export function registerHooks(api: any, deps: Deps): { resume: () => void } {
  const { store, notifier, settings, activity, taps, packs, talks, screen, clerk, standIn, clerkDelayMs = 1500, slowMs, urgentMs, giveUpMs, unsureMs, gatherMs, rulesAfterMs = 7000 } = deps;
  const background = createBackground(api);
  const waiting = createWaiting({ store, notifier, background, ownerName: () => settings().ownerName, wordsFor: (binding, said) => wordsInAnswerTo(binding, said), standIn: standIn && ((binding, said) => answerInstead(binding, said)), stoodIn: (sessionKey, reply) => stoodIn(sessionKey, reply), phones: () => ({ owner: settings().ownerPhone, emergency: settings().emergencyNumber }), unanswered: (binding, urgent) => void (urgent === "scam" && scamCase(binding)), slowMs, urgentMs, giveUpMs, unsureMs });
  /** For a stranger, the letters they write in are the only hint. */
  const wordsForStranger = (said = ""): Words => packs.speak(languageIn(said)).words;
  const wordsInAnswerTo = (binding: Binding, said: string): Words => {
    const usual = store.read().people[binding.personKey]?.language;
    // Marathi is written in the letters of Hindi. Only between the languages that ship is the guess a good one.
    const now = !usual || usual in LANGUAGES ? languageIn(said) : undefined;
    return now ? packs.speak(now).words : taps.wordsFor(binding);
  };
  const late = createLate({ store, notifier, background, wordsFor: wordsInAnswerTo, gatherMs });
  const lastAlert = new Map<string, number>();

  const personKeyOf = (sessionKey: string, sender: { channel?: string; senderId?: string }): string => (sender.senderId ? `${sender.channel ?? "chat"}:${sender.senderId}` : sessionKey);
  const isBlocked = (sessionKey: string, sender: { channel?: string; senderId?: string } = {}): boolean => {
    const { people, bindings } = store.read();
    return Boolean((people[personKeyOf(sessionKey, sender)] ?? people[bindings[sessionKey]?.personKey])?.blocked);
  };

  const bindScan = (sessionKey: string, device: Device, sender: { channel?: string; senderId?: string; route: Route }): Binding => {
    const personKey = personKeyOf(sessionKey, sender);
    const isNew = !store.read().people[personKey];
    store.touchPerson(personKey);
    const binding = store.bind(sessionKey, device.id, personKey, sender.route);
    store.noteScan(sessionKey, device.id, personKey);
    store.audit({ kind: "scan", sessionKey, detail: `${device.id} (${device.code})` });
    const language = store.read().people[personKey]?.language;
    // By the next scan there are buttons to tap, in their own language.
    background.run(() => (device.cards ? language && packs.learn(language, device.id, sessionKey) : store.failedLately(`cards ${device.id}`) ? undefined : packs.write(device.id)));
    // A photo of the sticker is as good as the sticker, so the owner sees every phone that comes in with it.
    if (isNew && store.getOwner()?.to) background.run(() => notifier.tellOwner(`📱 Sticky: a new phone has scanned "${device.nickname}". You hear this once for each phone. If it is nobody you know, shut it out.`, sessionKey, [[{ text: "Shut this phone out", tap: `block:${personKey}` }]]));
    return binding;
  };

  /**
   * The owner hears about a likely scam or danger without waiting for the helper's reply.
   * The safety check decides; the pattern rules decide only when it has no answer in time.
   */
  const headsUp = async (sessionKey: string, binding: Binding, said: string, signals: InboundSignal[]): Promise<void> => {
    const askedAt = new Date().toISOString();
    const urgent = signals.filter((signal) => signal.kind !== "secret_shared");
    const noAnswer = new Promise<undefined>((resolve) => urgent.length && setTimeout(resolve, rulesAfterMs).unref?.());
    const check = screen?.(said);
    check?.then((answer) => noteCheck(Boolean(answer)), () => noteCheck(false));
    const verdict = check ? await Promise.race([check.catch(() => undefined), noAnswer]) : undefined;
    if (verdict) waiting.flagged(sessionKey, verdict.alert === "none" ? undefined : verdict.alert);
    const reasons = verdict
      ? verdict.alert === "none"
        ? []
        : [verdict.reason || verdict.alert]
      : urgent.map((signal) => signal.reason);
    if (verdict && verdict.alert !== "none") store.audit({ kind: "tripwire", sessionKey, detail: `${verdict.alert}: ${verdict.reason} (safety check)` });
    else if (!verdict && signals.length) store.audit({ kind: "tripwire", sessionKey, detail: signals.map((signal) => `${signal.kind}: ${signal.reason}`).join("; ") });
    if (verdict?.alert === "none") activity.add({ kind: "check", session: sessionKey, title: "no sign of a scam or danger" });
    if (!reasons.length) return;
    // The same warning twice in ten minutes is noise. Smoke after a strange call is not the same warning.
    const kind = verdict ? (verdict.alert as "scam" | "danger") : urgent.some((signal) => signal.kind !== "scam") ? "danger" : "scam";
    const key = `${sessionKey} ${kind}`;
    if (Date.now() - (lastAlert.get(key) ?? 0) < 10 * 60_000) return;
    // If the helper already escalated, the owner has its fuller summary and needs no second ping.
    const escalatedAt = store.openCaseFor(sessionKey)?.escalation?.at;
    if (escalatedAt && escalatedAt >= askedAt) return;
    lastAlert.set(key, Date.now());
    if (!(await warnOwner({ store, notifier, background, chase: taps.chase }, binding, kind, reasons, said))) lastAlert.delete(key);
  };

  /** While the safety check is silent only the word rules are left, and they miss half of the scams. */
  const noteCheck = (answered: boolean): void => {
    const missed = store.read().checksMissed ?? 0;
    if (answered && !missed) return;
    store.update((db) => void (db.checksMissed = answered ? 0 : missed + 1));
    if (!answered && missed + 1 === CHECKS_MISSED) background.run(() => notifier.tellOwner("⚠️ Sticky: the safety check has not answered three times in a row. Until it does, only simple word rules look for scams and dangers. Is the model's plan used up, or is it signed out?"));
    if (answered && missed >= CHECKS_MISSED) background.run(() => notifier.tellOwner("✅ Sticky: the safety check answers again."));
  };

  /** A scam the owner knows about although no helper was there to call them: it still gets its case, and the question what was given away. */
  const scamCase = async (binding: Binding): Promise<void> => {
    const open = store.openCaseFor(binding.sessionKey);
    if (open?.escalation?.reason === "scam") store.patchCase(open.id, (c) => void delete c.escalation!.unconfirmed);
    else {
      store.upsertCase(
        binding,
        (c) => {
          c.problem = "A likely scam, while the model was not answering.";
          c.status = "escalated";
          c.escalation = { reason: "scam", urgency: "now", summary: c.problem, at: nowIso(), delivered: true };
        },
        true,
      );
    }
    await taps.askAboutScam(binding);
  };

  // The case log is written once the reply is on its way, so nobody waits for it.
  const exchanges = new Map<string, { said: string; replies: string[]; timer?: ReturnType<typeof setTimeout> }>();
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
    if (!binding || !exchange?.replies.length) return;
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
    const update = await clerk?.(clerkTurn(store, binding, exchange));
    if (!update) return taps.askAboutScam(binding);
    const { lines, opened, closed } = applyClerk(store, binding, update);
    if (opened) background.run(() => sayIfItRepeats({ store, notifier }, opened));
    for (const title of lines) activity.add({ kind: "tool", agent: settings().helperAgentId, session: sessionKey, title });
    const language = store.read().people[binding.personKey]?.language;
    if (language) background.run(() => taps.learnFor(language, binding));
    if (closed) await tellSolved(deps, closed);
    await taps.askAboutScam(binding);
  };

  const answerInstead = async (binding: Binding, said: string): Promise<Substitute | undefined> => {
    const { sessionKey } = binding;
    const ready = taps.readyFor(binding);
    const context = buildHelperContext(store, binding, inspectInbound(said), said, { ready, phones: { owner: settings().ownerPhone, emergency: settings().emergencyNumber } });
    const { text, unsure } = readDoubt((await standIn!({ owner: settings().ownerName, context, talk: talks.get(sessionKey) ?? [], said })) ?? "");
    const { text: reply, buttons } = taps.withSource(binding, stripSelfNotes(text));
    const chosen = READY.exec(reply)?.[1].toLowerCase();
    if (chosen) return ready?.cards.some((card) => card.id === chosen) ? { send: () => taps.sendReady(binding, chosen) } : undefined;
    return reply && inspectOutbound(reply).ok ? { unsure, send: async () => ((await notifier.send(binding, reply, buttons)) ? reply : undefined) } : undefined;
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
  /** The button each message stood for when it was sent. By its turn, a question they had not seen may be open. */
  const landed = new Map<string, { said: string; button?: string }[]>();
  const notice = (binding: Binding, said: string, hasMedia = false): void => {
    const signals = inspectInbound(said);
    // A stand-in reads words only. Answering as if there were no photo would be worse than waiting.
    waiting.arrived(binding, said || WORDLESS, { urgent: signals.find((signal) => signal.kind !== "secret_shared")?.kind as Urgent | undefined, canStandIn: Boolean(said.trim()) && !hasMedia });
    if (said.trim()) background.run(() => headsUp(binding.sessionKey, binding, said, signals));
  };
  // A scan ("/start PRN-…", or only the code) is not something they said.
  const isScan = (said: string): boolean => said.startsWith("/") || /^\W*(?:sticky\W+)?[a-z]{3}-[a-z0-9]{6}\W*$/i.test(said) || store.isOnlyCode(said);

  /** Chats whose latest message has a photo or a voice note with it. The hook that answers at once is not told. */
  const withPhoto = new Set<string>();
  api.on("message_received", (event: any, ctx: any) => {
    const sessionKey: string | undefined = ctx.sessionKey ?? event.sessionKey;
    if (!sessionKey || agentFromSessionKey(sessionKey) !== settings().helperAgentId) return;
    const hasMedia = Boolean(event.media?.length || event.mediaStagingPending || event.originalMedia?.length);
    const spoke = (event.media ?? event.originalMedia ?? []).some((file: any) => file.kind === "audio" || /^audio\//.test(file.contentType ?? ""));
    if (spoke) store.update((db) => {
      const person = db.people[db.bindings[sessionKey]?.personKey];
      if (person) person.listens = true;
    });
    if (hasMedia) withPhoto.add(sessionKey);
    else withPhoto.delete(sessionKey);
    const binding = store.getBinding(sessionKey);
    const said = String(event.content ?? "").replace(PLACEHOLDER, "").trim();
    if (!binding || isBlocked(sessionKey)) return;
    store.setAppName(binding.personKey, event.metadata?.senderName);
    late.arrived(binding, event.timestamp, isScan(said) ? "" : said);
    // Paths from OpenClaw itself. One that somebody typed is never opened.
    const files = (event.media ?? []).filter((file: any) => file.path && (/^(?:image|audio|video)$/.test(file.kind ?? "") || /^(?:image|audio|video)\//.test(file.contentType ?? ""))).map((file: any) => String(file.path));
    if (files.length) {
      store.update((db) => void (db.bindings[sessionKey].media = { files: files.slice(0, 4), at: nowIso() }));
      const [open] = [store.openCaseFor(sessionKey, binding.deviceId), store.openWish(sessionKey)].filter((c) => c !== undefined).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      if (open?.escalation?.delivered) background.run(() => showMedia({ store, notifier }, open));
    }
    if (isScan(said)) return;
    const button = hasMedia ? undefined : taps.standsFor(binding, said);
    landed.set(sessionKey, [...(landed.get(sessionKey) ?? []).slice(-4), { said, button }]);
    if (button) return;
    noticed.set(sessionKey, [...(noticed.get(sessionKey) ?? []).slice(-4), said]);
    notice(binding, said, hasMedia);
  });

  const learnOwner = (ctx: any): void => {
    // A scheduled run of the owner's agent has nobody behind it, and names a chat that cannot be written to.
    if (!ctx.senderId || (ctx.trigger ?? "user") !== "user") return;
    const channel = channelOf(ctx);
    const to = ctx.chatId ?? stripAddress(ctx.from) ?? ctx.senderId;
    if (!channel || channel === "webchat" || !to) return;
    const owner = store.getOwner();
    // Once an address is known, only setup changes it. Anybody can write to the owner's agent in a group,
    // or on another channel, and alerts about the family must not follow them there.
    if (owner?.to && (owner.to !== String(to) || (owner.channel && owner.channel !== channel))) return;
    if (/:(?:group|channel|supergroup|thread):/.test(ctx.sessionKey ?? "")) return;
    if (owner?.to && owner.sessionKey === ctx.sessionKey) return;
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
        // An owner who scans a sticker wants to know that it works.
        const scanned = store.findDeviceByCodeIn(String(ctx.args ?? ""));
        return { text: scanned ? taps.ownersView(scanned) : OWNER_HELP };
      }
      const code = String(ctx.args ?? "").trim();
      const device = store.findDeviceByCodeIn(code);
      if (ctx.sessionKey && isBlocked(ctx.sessionKey, { channel: ctx.channel, senderId: ctx.senderId })) return { text: ENGLISH.notKnown };
      if (!device || !ctx.sessionKey) {
        const binding = store.getBinding(ctx.sessionKey);
        const linked = store.getDevice(binding?.deviceId);
        // Telegram's own Start button sends no code, also to somebody who has been here for months.
        if (!code && binding && linked) return notifier.asReply(ctx.channel, binding, taps.greet(binding, linked));
        store.audit({ kind: "unbound_turned_away", sessionKey: ctx.sessionKey, detail: `/start ${code.slice(0, 40)}` });
        const words = binding ? taps.wordsFor(binding) : ENGLISH;
        return { text: code ? words.notKnown : words.turnAway };
      }
      const route = { channel: ctx.channel, to: stripAddress(ctx.from) ?? ctx.senderId, accountId: ctx.accountId };
      const bound = bindScan(ctx.sessionKey, device, { channel: ctx.channel, senderId: ctx.senderId, route });
      return notifier.asReply(ctx.channel, bound, taps.greet(bound, device));
    },
  });

  api.registerInteractiveHandler({ channel: "telegram", namespace: TAP_NAMESPACE, handler: taps.handle });

  api.registerCommand({
    name: "sticky",
    description: "Sticky status for the owner",
    acceptsArgs: false,
    handler: async (ctx: any) => {
      const current = settings();
      if (ctx.agentId === current.helperAgentId) return { text: ENGLISH.turnAway };
      learnOwner(ctx);
      return notifier.asReply(ctx.channel, undefined, taps.status());
    },
  });

  const lastTurnedAway = new Map<string, number>();
  /** Chats in which the owner's agent is adding a device, and since when. */
  const adding = new Map<string, number>();
  const arrivals = new Map<string, number[]>();
  /** How many messages this chat has sent the helper in the last hour, with this one. */
  const countArrival = (sessionKey: string): number => {
    const lately = [...(arrivals.get(sessionKey) ?? []).filter((at) => Date.now() - at < 3_600_000), Date.now()];
    arrivals.set(sessionKey, lately.slice(-2 * MESSAGES_AN_HOUR));
    return lately.length;
  };
  /** Handled, and nothing is said. */
  const SILENT: Message = { text: "" };

  /**
   * What needs no model: a stranger gets one fixed line (the sticker code is what lets a chat
   * through), a scan its greeting, a bare code from the display its ready answer, and a plain yes
   * or no to Sticky's own question what the button under it would have done.
   */
  const answerAtOnce = async (said: string, hasMedia: boolean, from: { sessionKey: string; senderId?: string; route: Route }): Promise<Message | undefined> => {
    const { sessionKey, senderId, route } = from;
    if (isBlocked(sessionKey, { channel: route.channel, senderId })) return SILENT;
    const scanned = store.findDeviceByCodeIn(said);
    if (scanned) {
      const bound = bindScan(sessionKey, scanned, { channel: route.channel, senderId, route });
      // A code with a question around it is for the helper.
      return isScan(said) && !hasMedia ? taps.greet(bound, scanned) : undefined;
    }
    const binding = store.getBinding(sessionKey);
    // The code of a sticker that Sticky no longer knows, and nothing else.
    const lost = isScan(said) && CODE_PATTERN.test(said);
    if (!binding) {
      store.audit({ kind: "unbound_turned_away", sessionKey, detail: quote(said, 80) });
      if (Date.now() - (lastTurnedAway.get(sessionKey) ?? 0) < STRANGER_REPLY_MS && !lost) return SILENT;
      if (lastTurnedAway.size > 2000) lastTurnedAway.clear();
      lastTurnedAway.set(sessionKey, Date.now());
      return { text: wordsForStranger(said)[lost ? "notKnown" : "turnAway"] };
    }
    if (lost) return { text: taps.wordsFor(binding).notKnown };
    // OpenClaw's own commands are for the owner. Somebody at home who types one wants to start over.
    if (said.startsWith("/")) return taps.answerTyped(binding, said, `home:${store.getDevice(binding.deviceId)?.code}`);
    const passedOn = hasMedia || !said.trim() ? undefined : await taps.passOn(binding, said);
    if (passedOn) return passedOn;
    const button = hasMedia ? undefined : taps.standsFor(binding, said);
    const before = landed.get(sessionKey)?.findLast((entry) => entry.said === said);
    if (button && (!before || before.button === button)) return taps.answerTyped(binding, said, button);
    const messages = countArrival(sessionKey);
    if (messages <= MESSAGES_AN_HOUR || inspectInbound(said).length) return undefined;
    return messages === MESSAGES_AN_HOUR + 1 ? { text: say(taps.wordsFor(binding).slowDown, { owner: settings().ownerName }) + dial(settings().ownerPhone) } : SILENT;
  };

  // Before OpenClaw prepares a turn, which alone takes seconds.
  api.on("before_dispatch", async (event: any, ctx: any) => {
    const sessionKey: string | undefined = ctx.sessionKey ?? event.sessionKey;
    if (!sessionKey || agentFromSessionKey(sessionKey) !== settings().helperAgentId) return;
    const channel = event.channel ?? ctx.channelId;
    const to = store.getBinding(sessionKey)?.to ?? stripAddress(ctx.conversationId) ?? ctx.senderId;
    const said = String(event.content ?? "").replace(PLACEHOLDER, "").trim();
    // Without a chat to send to, before_agent_reply answers.
    if (!channel || channel === "webchat" || !to || /^\/start\b/i.test(said)) return;
    const route = { channel, to, accountId: ctx.accountId };
    await late.told(sessionKey);
    try {
      const answer = await answerAtOnce(said, withPhoto.has(sessionKey), { sessionKey, senderId: ctx.senderId, route });
      if (!answer) return;
      waiting.answered(sessionKey);
      if (!answer.text) return { handled: true };
      return (await notifier.send(route, answer.text, answer.buttons)) ? { handled: true } : { handled: true, text: answer.text };
    } catch (error) {
      // OpenClaw goes on without a hook that failed, and this one keeps strangers out.
      api.logger.warn(`[sticky] could not look at a message: ${String(error)}`);
      if (!store.getBinding(sessionKey)) return { handled: true, text: ENGLISH.turnAway };
    }
  });

  /** Nobody here can listen to it, but the owner can. */
  const passRecording = async (binding: Binding, words: Words): Promise<string | undefined> => {
    const { media } = store.getBinding(binding.sessionKey) ?? {};
    if (!media || Date.now() - new Date(media.at).getTime() > 60_000) return undefined;
    // For a case the owner knows about it is on its way already.
    if (store.openCaseFor(binding.sessionKey, binding.deviceId)?.escalation?.delivered) return taps.told(binding, words, true);
    const first = !store.read().audit.some((event) => event.kind === "escalation" && event.detail.startsWith("voice note/"));
    const { delivered } = await callOwner({ store, notifier, background, chase: taps.chase }, binding, {
      reason: "voice note",
      urgency: "today",
      summary: `They sent a voice note or a video, and I can't listen to it. It comes with this message.${first ? " If you want me to understand voice notes, OpenClaw can turn them into words, also for free on this computer: docs.openclaw.ai/nodes/audio" : ""}`,
    });
    return taps.told(binding, words, delivered);
  };

  // The same for chats that do not come through a channel.
  api.on(
    "before_agent_reply",
    async (event: any, ctx: any) => {
      if (ctx.agentId !== settings().helperAgentId || !ctx.sessionKey) return;
      const { said, hasMedia, unheard } = typedWords(String(event.cleanedBody ?? ""));
      const binding = store.getBinding(ctx.sessionKey);
      if (unheard && binding) {
        waiting.answered(ctx.sessionKey);
        const words = taps.wordsFor(binding);
        const { emergencyNumber } = settings();
        const text = [words.cantHear, await passRecording(binding, words), `${words.ifDanger}${dial(emergencyNumber)}`].filter(Boolean).join("\n\n");
        return { handled: true, reply: notifier.asReply(channelOf(ctx), binding, { text }) };
      }
      const answer = await answerAtOnce(said, hasMedia, { sessionKey: ctx.sessionKey, senderId: ctx.senderId, route: { channel: channelOf(ctx), to: ctx.chatId ?? ctx.senderId, accountId: ctx.accountId } });
      return answer && { handled: true, reply: notifier.asReply(channelOf(ctx), store.getBinding(ctx.sessionKey), answer.text ? answer : { text: ENGLISH.turnAway }) };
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
    const context = buildHelperContext(store, binding, signals, fromPerson && !isScan(said) ? said : "", { sentInstead, ready: fromPerson && !hasMedia ? taps.readyFor(binding) : undefined, phones: { owner: current.ownerPhone, emergency: current.emergencyNumber } });
    if (fromPerson && !isScan(said)) {
      const pages = [...context.matchAll(/^\[manual p\.(\d+)\]$/gm)].map((match) => Number(match[1])).sort((a, b) => a - b);
      activity.add({ kind: "context", session: ctx.sessionKey, title: pages.length ? `opened the manual at ${pages.length > 1 ? "pages" : "page"} ${pages.join(", ")}` : "gave the helper this device's notes and codes" });
    }
    // From here on a "yes" may answer something the helper asked.
    taps.asks(binding);
    if (binding.tapped) store.update((db) => void delete db.bindings[binding!.sessionKey]?.tapped);
    return { prependContext: context };
  });

  // The helper's tool list is already cut down in config. This is the second
  // lock: it holds even if someone widens the config by mistake.
  api.on("before_tool_call", (event: any, ctx: any) => {
    const name = bareToolName(String(event.toolName));
    if (ctx.agentId !== settings().helperAgentId) {
      // What the owner looks up is theirs. Only the search for a manual is shown, between the first and the last step of adding a device.
      if (name === "sticky_adopt") adding.set(ctx.sessionKey, Date.now());
      if (name === "sticky_profile_set") adding.delete(ctx.sessionKey);
      const forManual = ["web_search", "web_fetch"].includes(name) && Date.now() - (adding.get(ctx.sessionKey) ?? 0) < ADDING_MS;
      if (name.startsWith("sticky_") || forManual) activity.add({ kind: "tool", agent: ctx.agentId, session: ctx.sessionKey, title: describeToolCall(name, event.params) });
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
    if (!payload.isError && !payload.failure) {
      const reply = String(payload.text ?? "");
      const binding = store.getBinding(sessionKey);
      const cited = readCitation(reply);
      if (!binding || READY.test(reply) || (cited.text === reply && !store.read().people[binding.personKey]?.listens)) return;
      // A reply that is about to be held back gets no buttons.
      if (!inspectOutbound(cited.text).ok) return { payload: { ...payload, text: cited.text } };
      return { payload: { ...payload, ...notifier.asReply(binding.channel, binding, taps.withSource(binding, reply)) } };
    }
    store.audit({ kind: "reply_replaced", sessionKey, detail: `the turn failed: ${String(payload.text ?? "").slice(0, 160)}` });
    waiting.failed(sessionKey!);
    return { cancel: true, reason: "sticky_error_not_for_family" };
  });

  const beforeSending = (event: any, ctx: any): any => {
    const current = settings();
    let sessionKey: string | undefined = ctx.sessionKey;
    if (!sessionKey) {
      sessionKey = Object.values(store.read().bindings).find((binding) => binding.to && binding.to === String(event.to) && (!binding.channel || binding.channel === ctx.channelId))?.sessionKey;
    }
    if (agentFromSessionKey(sessionKey) !== current.helperAgentId) return;
    const original = String(event.content ?? "");
    if (/^\W*NO_REPLY\W*$/i.test(original)) return { cancel: true, cancelReason: "sticky_silent" };
    const binding = store.getBinding(sessionKey);
    const chosen = READY.exec(original)?.[1].toLowerCase();
    if (chosen && binding && !taps.readyFor(binding)?.cards.some((card) => card.id === chosen)) {
      // There is no such answer, so somebody else has to give one.
      waiting.failed(sessionKey!);
      return { cancel: true, cancelReason: "sticky_no_such_ready_answer" };
    }
    if (sessionKey && !waiting.answered(sessionKey)) return { cancel: true, cancelReason: "sticky_stand_in_was_faster" };
    if (chosen && binding) {
      background.run(async () => {
        const reply = await taps.sendReady(binding, chosen);
        if (reply) noteReply(sessionKey, reply);
      });
      return { cancel: true, cancelReason: "sticky_ready_answer_sent" };
    }
    const content = stripSelfNotes(readCitation(original).text);
    const verdict = inspectOutbound(content);
    if (verdict.ok) {
      noteReply(sessionKey, content);
      return content === original ? undefined : { content };
    }
    store.audit({ kind: "reply_replaced", sessionKey, detail: `${verdict.rule}: ${verdict.sentence.slice(0, 160)}` });
    const words = binding ? taps.wordsFor(binding) : ENGLISH;
    // Whether they are told that the owner knows depends on whether the owner does.
    const telling = notifier.tellOwner(`⚠️ Sticky stopped one of its own replies (${verdict.rule.replace(/_/g, " ")}). The person was told to wait for you. Please check in with them.`, sessionKey);
    return telling.then((delivered) => {
      const heldBack = `${words.heldBack} ${(binding ? taps.told(binding, words, delivered) : say(delivered ? words.ownerTold : words.ownerNotTold, { owner: settings().ownerName }))}`;
      noteReply(sessionKey, heldBack);
      return { content: heldBack };
    });
  };
  api.on("message_sending", (event: any, ctx: any) => {
    try {
      return beforeSending(event, ctx);
    } catch (error) {
      // OpenClaw sends the message as it is when this hook fails. A reply nobody could check is not sent.
      api.logger.warn(`[sticky] could not check a reply: ${String(error)}`);
      return agentFromSessionKey(ctx.sessionKey) === settings().helperAgentId ? { content: `${ENGLISH.cantAnswer} ${say(ENGLISH.ownerNotTold, { owner: settings().ownerName })}` } : undefined;
    }
  });

  return {
    /** What was asked in the last minutes before a restart is not answered by anybody, so they are asked to say it again. */
    resume() {
      for (const { waiting: left, sessionKey } of Object.values(store.read().bindings)) {
        if (!left) continue;
        store.update((db) => void delete db.bindings[sessionKey].waiting);
        const binding = store.getBinding(sessionKey)!;
        if (Date.now() - new Date(left.at).getTime() > RESUME_MS || isBlocked(sessionKey)) continue;
        const signals = inspectInbound(left.said);
        const urgent = signals.find((signal) => signal.kind !== "secret_shared")?.kind;
        const words = taps.wordsFor(binding);
        background.run(() => headsUp(sessionKey, binding, left.said, signals));
        background.run(() => notifier.send(binding, urgent && urgent !== "scam" ? `${words.sayAgain}\n\n${words[urgent === "hurt" ? "ifHurt" : "ifDanger"].replace("{owner}", settings().ownerName)}${dial(settings().emergencyNumber)}` : words.sayAgain));
      }
    },
  };
}
