/**
 * Everything a button can do. No model is called here: the answers were written and checked when
 * the device was added (cards.ts), so a tap is answered as fast as a message can be sent, and is
 * still answered when no model can be reached.
 */
import { clip, type Activity } from "./activity.ts";
import type { Background } from "./background.ts";
import { HOME_LANGUAGE, cardFor, type Packs } from "./cards.ts";
import type { Ready } from "./context.ts";
import { callOwner, ownerButtons, tellSolved } from "./escalate.ts";
import { TAP_NAMESPACE, type Button, type Buttons, type Notifier } from "./notify.ts";
import type { Exchange } from "./stand-in.ts";
import { addDays, nowIso, type Store } from "./store.ts";
import { markUpkeepDone, type StickySettings } from "./tools.ts";
import type { Asking, Binding, Card, Case, Device } from "./types.ts";
import { ENGLISH, say, type Words } from "./words.ts";

export type Message = { text: string; buttons?: Buttons };
/** `submit` hands the turn to the helper as if the person had typed it. */
type Answer = Partial<Message> & { submit?: string; also?: () => unknown };

const FIRST_SCREEN = 5;
/** What still fits on a phone under "Something else". Rarer codes are found by typing them. */
const SECOND_SCREEN = 8;
export const NOT_SAID = "not known, they did not say what they did";

type Deps = { store: Store; notifier: Notifier; settings: () => StickySettings; activity: Activity; packs: Packs; background: Background; /** The chat so far, for whoever reads it next. */ remember: (sessionKey: string, exchange: Exchange) => void };

export type Taps = ReturnType<typeof createTaps>;

/** Short codes share a row, words get one of their own. */
function rows(buttons: Button[]): Buttons {
  const out: Buttons = [];
  for (const button of buttons) {
    const last = out.at(-1);
    if (last && last.length < 3 && [...last, button].every((entry) => entry.text.length <= 8)) last.push(button);
    else out.push([button]);
  }
  return out;
}

export function createTaps(deps: Deps) {
  const { store, notifier, settings, activity, packs, background, remember } = deps;

  const personOf = (binding: Binding) => store.read().people[binding.personKey];
  const nameOf = (binding: Binding): string => (personOf(binding)?.name ? ` ${personOf(binding)!.name}` : "");
  /** For lines that are not about one device, so its buttons may be in another language. */
  const wordsFor = (binding: Binding): Words => packs.speak(personOf(binding)?.language ?? store.getDevice(binding.deviceId)?.language).words;
  const speakTo = (binding: Binding, device: Device | undefined) => packs.speak(personOf(binding)?.language ?? device?.language, device);
  const englishCard = (device: Device | undefined, id: string | undefined): Card | undefined => device?.cards?.[HOME_LANGUAGE]?.find((card) => card.id === id);

  const cardButtons = (device: Device, words: Words, cards: Card[]): Buttons => [
    ...rows(cards.slice(0, FIRST_SCREEN).map((card) => ({ text: card.see, tap: `see:${device.code}:${card.id}` }))),
    [{ text: words.other, tap: `more:${device.code}` }],
  ];

  /** Remembers what the buttons under Sticky's newest question do. Without `asking`, there is no open question. */
  const asks = (binding: Binding, asking?: Asking): void => {
    if (!asking && !store.getBinding(binding.sessionKey)?.asking) return;
    store.update((db) => {
      const found = db.bindings[binding.sessionKey];
      if (!found) return;
      if (asking) found.asking = asking;
      else delete found.asking;
    });
  };

  /** What a scan is answered with. */
  const greet = (binding: Binding, device: Device): Message => {
    const { words, cards } = speakTo(binding, device);
    const hello = say(words.hello, { name: nameOf(binding), device: device.nickname });
    const open = store.openCaseFor(binding.sessionKey);
    if (open?.deviceId === device.id && !open.escalation) {
      const last = open.card ? (englishCard(device, open.card)?.steps.length ?? 0) - 1 : -1;
      const step = last >= 0 ? Math.min(open.steps.length, last) : "-";
      const [yes, no] = [`works:${open.id}:${step}`, `still:${open.id}:${step}`];
      asks(binding, { yes, no });
      return { text: `${hello}\n\n${words.goOn}`, buttons: [[{ text: words.works, tap: yes }, { text: words.still, tap: no }], [{ text: words.other, tap: `more:${device.code}` }]] };
    }
    asks(binding, { see: true });
    if (cards.length) return { text: `${hello}\n\n${words.whatSee}`, buttons: cardButtons(device, words, cards) };
    return { text: `${hello} ${words.whatNow}${personOf(binding)?.name ? "" : `\n\n${words.askName}`}` };
  };

  const stepButtons = (binding: Binding, words: Words, c: Case, step: number): Buttons => {
    const [yes, no] = [`works:${c.id}:${step}`, `still:${c.id}:${step}`];
    asks(binding, { yes, no });
    return [[{ text: words.works, tap: yes }, { text: words.still, tap: no }], [{ text: say(words.askOwner, { owner: settings().ownerName }), tap: `owner:${c.id}` }]];
  };

  const log = (binding: Binding, title: string): void => activity.add({ kind: "tool", agent: settings().helperAgentId, session: binding.sessionKey, title });

  const told = (words: Words, delivered: boolean): string => say(delivered ? words.ownerTold : words.ownerNotTold, { owner: settings().ownerName });

  const showCard = async (binding: Binding, device: Device, id: string): Promise<Answer | undefined> => {
    const { words, cards } = speakTo(binding, device);
    const card = cards.find((entry) => entry.id === id);
    const english = englishCard(device, id);
    if (!card || !english) return undefined;
    const open = store.openCaseFor(binding.sessionKey);
    const other = Boolean(open && (open.escalation || (open.card && open.card !== id)));
    const c = store.upsertCase(
      binding,
      (found) => {
        found.card = id;
        if (!found.problem) found.problem = `${english.see}. ${english.means}`;
      },
      other,
    );
    activity.add({ kind: "ready", session: binding.sessionKey, title: card.page ? `manual page ${card.page}` : "" });
    log(binding, `opened a case: ${clip(c.problem, 90)}`);
    if (card.steps.length) return { text: `${card.means}\n\n${card.steps[0]}\n\n${words.didHelp}`, buttons: stepButtons(binding, words, c, 0) };
    const { delivered } = await callOwner(deps, binding, { reason: "stuck", urgency: "today", summary: `${english.see}. ${english.means} The manual leaves this one to service or to you, so nothing was tried.` });
    return { text: `${card.means}\n\n${words.notYours} ${told(words, delivered)}` };
  };

  /**
   * The button that a typed message stands for: a code from the display, the words on a button, or
   * a plain yes or no to what Sticky just asked. Anything with more to it is for the helper.
   */
  const standsFor = (binding: Binding, said: string): string | undefined => {
    const device = store.getDevice(binding.deviceId);
    const card = device && cardFor(said, speakTo(binding, device).cards);
    if (card) return `see:${device.code}:${card.id}`;
    const meant = packs.means(said);
    return meant && store.getBinding(binding.sessionKey)?.asking?.[meant];
  };
  const answerTyped = async (binding: Binding, said: string, button: string): Promise<Message | undefined> => {
    const [verb, ...rest] = button.split(":");
    if (verb !== "see") activity.add({ kind: "ready", session: binding.sessionKey, title: "" });
    const answer = await family(binding, verb, rest);
    if (!answer?.text) return undefined;
    after(binding, `they wrote "${clip(said, 80)}" and got`, said, answer);
    return { text: answer.text, buttons: answer.buttons };
  };

  /** What the helper may choose from. Nothing in a chat that cannot be sent to, or for a problem whose answer they have had. */
  const readyFor = (binding: Binding): Ready | undefined => {
    const device = store.getDevice(binding.deviceId);
    if (!device || !binding.to || binding.channel === "webchat") return undefined;
    const { language, cards } = speakTo(binding, device);
    const had = store.openCaseFor(binding.sessionKey)?.card;
    return { language, cards: cards.filter((card) => card.id !== had) };
  };
  /** Sends the answer the helper chose. Returns its text. */
  const sendReady = async (binding: Binding, id: string): Promise<string | undefined> => {
    const answer = await showCard(binding, store.getDevice(binding.deviceId)!, id);
    if (!answer?.text || !(await notifier.send(binding, answer.text, answer.buttons))) return undefined;
    tellHelper(binding, `you chose READY ${id} and they got`, answer.text);
    return answer.text;
  };

  /** What has to happen once the answer to a tap is out. */
  const after = (binding: Binding, how: string, said: string, answer: Answer | undefined): void => {
    background.run(async () => {
      if (answer?.text) {
        tellHelper(binding, how, answer.text);
        remember(binding.sessionKey, { said, reply: answer.text });
      }
      await answer?.also?.();
    });
  };

  const scamButtons = (words: Words, c: Case): Buttons => [
    [{ text: words.gaveCode, tap: `gave:${c.id}:code` }],
    [{ text: words.gaveMoney, tap: `gave:${c.id}:money` }],
    [{ text: words.gaveAccess, tap: `gave:${c.id}:access` }],
    [{ text: words.gaveNothing, tap: `gave:${c.id}:nothing` }],
  ];

  /** After a scam came up in the chat: did they already give anything away? Asked once per case. */
  const askAboutScam = async (binding: Binding): Promise<void> => {
    const c = store.openCaseFor(binding.sessionKey);
    if (c?.escalation?.reason !== "scam" || c.scamAsked) return;
    store.patchCase(c.id, (found) => (found.scamAsked = true));
    const words = wordsFor(binding);
    if (await notifier.send(binding, words.scamAsk, scamButtons(words, c))) tellHelper(binding, "asked them", ENGLISH.scamAsk);
    asks(binding);
  };

  /** The helper was not there for a tap, so its next turn is told what went on. */
  const tellHelper = (binding: Binding, did: string, text: string): void => {
    store.update((db) => {
      const found = db.bindings[binding.sessionKey];
      if (found) found.tapped = [...(found.tapped ?? []).slice(-7), `${did}: "${clip(text.replace(/\s+/g, " "), 400)}"`];
    });
  };

  const GAVE: Record<string, { said: string; owner: string; line: "afterCode" | "afterMoney" | "afterAccess" }> = {
    code: { said: "They gave a code or password.", owner: "gave away a code or password", line: "afterCode" },
    money: { said: "They paid or gave card details.", owner: "paid, or gave card details", line: "afterMoney" },
    access: { said: "Someone got into their device.", owner: "let someone into a device", line: "afterAccess" },
  };

  /** One tap in a family member's chat, or something typed that stands for one. Undefined when the button is too old to mean anything. */
  const family = async (binding: Binding, verb: string, rest: string[]): Promise<Answer | undefined> => {
    const owner = settings().ownerName;
    // Whatever was asked is answered now. The answer below may ask something new.
    asks(binding);
    if (verb === "see" || verb === "more" || verb === "danger" || verb === "scam") {
      const device = store.getDevice(rest[0]);
      if (!device) return undefined;
      // An older greeting for another device is still a sticker they scanned.
      const here = device.id === binding.deviceId ? binding : store.bind(binding.sessionKey, device.id, binding.personKey, binding);
      const { words, cards } = speakTo(here, device);
      if (verb === "see") return showCard(here, device, rest[1]);
      if (verb === "more") {
        asks(here, { see: true });
        return {
          text: words.more,
          buttons: [
            ...rows(cards.slice(FIRST_SCREEN, FIRST_SCREEN + SECOND_SCREEN).map((card) => ({ text: card.see, tap: `see:${device.code}:${card.id}` }))),
            [{ text: words.dangerButton, tap: `danger:${device.code}` }],
            [{ text: words.scamButton, tap: `scam:${device.code}` }],
          ],
        };
      }
      const danger = verb === "danger";
      const name = personOf(here)?.name ?? "Someone at home";
      // The safe thing to do goes out first. Telling the owner must not hold it up.
      if (!(await notifier.send(here, danger ? words.danger : words.scam))) return undefined;
      const c = store.upsertCase(here, (found) => (found.problem = danger ? "Burning smell, smoke or sparks." : "A strange call or message."), true);
      if (!danger) store.patchCase(c.id, (found) => (found.scamAsked = true));
      const { delivered } = await callOwner(deps, here, {
        reason: verb,
        urgency: "now",
        summary: danger
          ? `${name} tapped "${ENGLISH.dangerButton}". I said: switch it off at the wall if that is safe, keep away, and for fire or gas go outside and call the emergency number.`
          : `${name} tapped "${ENGLISH.scamButton}". I said: don't call, pay, share or install anything, and hang up. I am asking if anything was given away.`,
      });
      return danger ? { text: told(words, delivered) } : { text: `${told(words, delivered)}\n\n${words.scamAsk}`, buttons: scamButtons(words, c) };
    }

    if (verb === "job") {
      const device = store.getDevice(rest[0]);
      const task = device?.maintenance.find((entry) => entry.id === rest[1]);
      if (!device || !task) return undefined;
      const { words } = speakTo(binding, device);
      if (rest[2] === "how") return { submit: `${ENGLISH.jobHow}: ${task.task}` };
      if (rest[2] === "later") {
        // A reminder comes again after three days, so this one counts as two days old.
        store.patchDevice(device.id, (found) => {
          const at = found.maintenance.find((entry) => entry.id === task.id);
          if (at) at.lastRemindedAt = addDays(nowIso(), -2);
        });
        return { text: words.jobAgain };
      }
      markUpkeepDone(store, device.id, task.id);
      return { text: say(words.jobThanks, { days: String(task.everyDays) }) };
    }

    const c = store.read().cases.find((entry) => entry.id === rest[0]);
    if (!c || c.sessionKey !== binding.sessionKey) return undefined;
    const device = store.getDevice(c.deviceId);
    const { words, cards } = speakTo(binding, device);
    const english = englishCard(device, c.card);
    const step = Number(rest[1]);

    if (verb === "works") {
      if (c.status === "resolved") return { text: words.glad };
      const closed = store.patchCase(c.id, (found) => {
        found.status = "resolved";
        found.resolution = english?.steps[step] ?? found.steps.at(-1) ?? NOT_SAID;
        found.followUpAt = addDays(nowIso(), 1);
        found.followUpDone = false;
      })!;
      log(binding, `closed the case: ${clip(closed.resolution!, 90)}`);
      return { text: `${words.fixed}${personOf(binding)?.name ? "" : `\n\n${words.askName}`}`, also: () => tellSolved(deps, closed) };
    }
    if (verb === "still") {
      const card = cards.find((entry) => entry.id === c.card);
      if (!english || !card || !Number.isInteger(step)) return { submit: ENGLISH.still };
      const line = `${clip(english.steps[step] ?? "", 160)} (did not help)`;
      if (!c.steps.includes(line)) store.patchCase(c.id, (found) => void found.steps.push(line));
      if (card.steps[step + 1]) return { text: `${words.next}\n\n${card.steps[step + 1]}\n\n${words.didHelp}`, buttons: stepButtons(binding, words, c, step + 1) };
      const { delivered } = await callOwner(deps, binding, { reason: "stuck", urgency: "today", summary: `${english.see}. ${english.means} Everything the manual offers was tried and it still does not work.` });
      return { text: told(words, delivered) };
    }
    if (verb === "owner") {
      const { delivered } = await callOwner(deps, binding, { reason: "asked for you", urgency: "today", summary: c.problem });
      return { text: told(words, delivered) };
    }
    if (verb === "gave") {
      const gave = GAVE[rest[1]];
      const name = personOf(binding)?.name ?? "Someone at home";
      store.patchCase(c.id, (found) => void found.steps.push(gave?.said ?? "They say nothing was given away."));
      if (!gave) return { text: words.afterNothing, also: () => notifier.tellOwner(`Sticky: ${name} says nothing was given away. (${c.id})`, binding.sessionKey) };
      return {
        text: say(words[gave.line], { owner }),
        also: () => notifier.tellOwner(`🔴 Sticky: ${name} ${gave.owner}. This can't wait.\nI said: ${say(ENGLISH[gave.line], { owner })}\n(${c.id})`, binding.sessionKey, ownerButtons(store, c)),
      };
    }
    if (verb === "held") {
      if (rest[1] === "yes") return { text: words.glad };
      store.patchCase(c.id, (found) => {
        found.steps.push(`${clip(found.resolution ?? "", 160)} (worked for a day, then it came back)`);
        found.status = "open";
        delete found.card;
        delete found.resolution;
      });
      asks(binding, { see: true });
      return device && cards.length ? { text: `${words.sorry} ${words.whatSee}`, buttons: cardButtons(device, words, cards) } : { text: `${words.sorry} ${words.whatNow}` };
    }
    return undefined;
  };

  /** One tap in the owner's chat. */
  const owners = async (verb: string, rest: string[]): Promise<Answer | undefined> => {
    const c = store.read().cases.find((entry) => entry.id === rest[0]);
    if (!c) return undefined;
    const name = store.read().people[c.personKey]?.name ?? "them";
    if (verb === "closed") {
      if (c.status !== "resolved") {
        store.patchCase(c.id, (found) => {
          found.status = "resolved";
          found.resolution = `${settings().ownerName} dealt with it.`;
        });
      }
      return { text: `Closed. (${c.id})` };
    }
    const binding = store.getBinding(c.sessionKey);
    if (!binding) return { text: "That chat is no longer linked." };
    const key = rest[1] === "call" ? "sayCall" : "sayTonight";
    const words = wordsFor(binding);
    const text = say(words.fromOwner, { owner: settings().ownerName, text: words[key] });
    if (!(await notifier.send(binding, text))) return { text: "I could not reach their chat." };
    store.patchCase(c.id, (found) => (found.ownerReply = { text: ENGLISH[key], at: nowIso() }));
    tellHelper(binding, `passed on from ${settings().ownerName}`, ENGLISH[key]);
    return { text: `I told ${name}: "${ENGLISH[key]}"` };
  };

  /** The button that was pressed stays, with a tick. The others go, so nothing is pressed twice. */
  const pressed = (buttons: Buttons, tap: string, keep: Buttons): Buttons => {
    const hit = buttons.flat().find((button) => button.tap === tap);
    return [...(hit ? [[{ text: `✓ ${hit.text}`, tap: "seen" }]] : []), ...keep];
  };

  const handle = async (ctx: any): Promise<{ handled: true; submitText?: string }> => {
    const [verb, ...rest] = String(ctx.callback.payload).split(":");
    if (verb === "seen") return { handled: true };
    const chat = String(ctx.callback.chatId);
    const db = store.read();
    const isOwner = verb === "say" || verb === "closed";
    const owner = db.owner;
    const binding = Object.values(db.bindings).find((entry) => entry.channel === ctx.channel && entry.to === chat && (!entry.accountId || !ctx.accountId || entry.accountId === ctx.accountId));
    // A button belongs to the chat it was sent to.
    if (isOwner ? owner?.to !== chat : !binding) return { handled: true };

    const label = labelOf(verb, rest, isOwner ? undefined : binding);
    if (!isOwner && verb !== "see") activity.add({ kind: "ready", session: binding!.sessionKey, title: "" });
    const answer = isOwner ? await owners(verb, rest) : await family(binding!, verb, rest);
    if (answer?.text) await ctx.respond.reply({ text: answer.text, buttons: toTelegram(answer.buttons) });
    background.run(async () => {
      // More than one of these can be right: a list to choose from stays as it is.
      if (!["see", "more", "danger", "scam"].includes(verb)) {
        const keep = isOwner && verb === "say" ? ownerButtons(store, db.cases.find((entry) => entry.id === rest[0])!).slice(2) : [];
        await ctx.respond.editButtons({ buttons: toTelegram(pressed([[{ text: label, tap: ctx.callback.payload }]], ctx.callback.payload, keep)) ?? [] }).catch(() => {});
      }
      if (isOwner) {
        if (answer?.text && owner?.sessionKey) deps.notifier.note(owner.sessionKey, `[Sticky] ${settings().ownerName} tapped "${label}". ${answer.text}`);
        return;
      }
      store.audit({ kind: "tap", sessionKey: binding!.sessionKey, detail: label });
    });
    if (!isOwner) after(binding!, `they tapped "${label}" and got`, label, answer);
    return { handled: true, submitText: answer?.submit };
  };

  /** The words on the button that was pressed, in English, for the log. */
  const labelOf = (verb: string, rest: string[], binding: Binding | undefined): string => {
    if (verb === "see") return englishCard(store.getDevice(rest[0]), rest[1])?.see ?? "an old button";
    if (verb === "say") return ownerButtons(store, store.read().cases.find((entry) => entry.id === rest[0]) ?? ({ id: rest[0] } as Case)).flat().find((button) => button.tap === `say:${rest.join(":")}`)?.text ?? "an old button";
    if (verb === "closed") return "It's dealt with";
    const words = speakTo(binding!, store.getDevice(binding!.deviceId)).words;
    const key = ({ more: "other", danger: "dangerButton", scam: "scamButton", works: "works", still: "still", owner: "askOwner", "held:yes": "fine", "held:no": "back", "gave:code": "gaveCode", "gave:money": "gaveMoney", "gave:access": "gaveAccess", "gave:nothing": "gaveNothing", "job:done": "jobDone", "job:how": "jobHow", "job:later": "jobLater" } as Record<string, keyof Words>)[["held", "gave", "job"].includes(verb) ? `${verb}:${rest.at(-1)}` : verb];
    return key ? say(words[key], { owner: settings().ownerName }) : "an old button";
  };

  const toTelegram = (buttons: Buttons | undefined) => buttons?.map((row) => row.map((button) => ({ text: button.text, callback_data: `${TAP_NAMESPACE}:${button.tap}` })));

  const tapTexts = {
    /** The rounds: is yesterday's fix still holding? */
    async followUp(c: Case, binding: Binding): Promise<boolean> {
      const device = store.getDevice(c.deviceId);
      const { words } = speakTo(binding, device);
      const text = say(words.followUp, { name: nameOf(binding), device: device?.nickname });
      const [yes, no] = [`held:${c.id}:yes`, `held:${c.id}:no`];
      const sent = await notifier.send(binding, text, [[{ text: words.fine, tap: yes }, { text: words.back, tap: no }]]);
      if (sent) asks(binding, { yes, no });
      if (sent) tellHelper(binding, "asked them", text);
      return sent;
    },
    async upkeep(device: Device, taskId: string, binding: Binding): Promise<boolean> {
      const task = device.maintenance.find((entry) => entry.id === taskId)!;
      const { words, language } = speakTo(binding, device);
      const text = say(words.upkeep, { name: nameOf(binding), device: device.nickname, task: task.says?.[language] ?? task.task });
      const at = `job:${device.code}:${taskId}`;
      const sent = await notifier.send(binding, text, [[{ text: words.jobDone, tap: `${at}:done` }, { text: words.jobHow, tap: `${at}:how` }], [{ text: words.jobLater, tap: `${at}:later` }]]);
      if (sent) asks(binding);
      if (sent) tellHelper(binding, "reminded them", text);
      return sent;
    },
  };

  return { greet, asks, standsFor, answerTyped, readyFor, sendReady, handle, askAboutScam, wordsFor, ...tapTexts };
}
