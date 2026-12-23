/**
 * What people see and hear when the model is slow or cannot be reached.
 *
 * Whoever waits long hears that Sticky is still busy, and a stand-in is asked for the answer (see
 * stand-in.ts). If that fails too, they get a plain apology and the owner is told.
 *
 * With the network cut, someone who wrote "there is a burning smell from the plug" got three
 * minutes of silence and then a technical error, and the owner heard nothing for over three
 * minutes. Everything they hear from this file is fixed text, so it works without any model.
 */
import type { Background } from "./background.ts";
import { plainKey } from "./cards.ts";
import { maskSecrets, quote, type InboundSignal } from "./guard.ts";
import type { Notifier } from "./notify.ts";
import { nowIso, type Store } from "./store.ts";
import type { Binding } from "./types.ts";
import { dial, say, type Words } from "./words.ts";

export type Urgent = Exclude<InboundSignal["kind"], "secret_shared">;

/** Said when only the word rules or the safety check found something, so both start with "if". */
const SAFETY_LINE = { hurt: "ifHurt", danger: "ifDanger", scam: "ifScam" } as const satisfies Record<Urgent, keyof Words>;

const SEPARATOR = " / ";

/** An answer from outside the helper's turn. `send` returns its text once it is out. */
export type Substitute = { send: () => Promise<string | undefined>; /** It only says "I am not sure". */ unsure?: boolean };

type Wait = { binding: Binding; /** Empty after a scan, when they wait for a greeting. */ said: string; urgent?: Urgent; canStandIn: boolean; toldToKeepSafe: boolean; gaveUp: boolean; /** The helper's turn ended in an error. */ failed?: boolean; since: number; standIn?: Promise<boolean>; /** Nothing better is coming, or it is here. */ stopHoping?: () => void; timers: ReturnType<typeof setTimeout>[] };

export type Waiting = {
  /** Someone scanned (`said` is empty) or wrote, and now expects an answer. `canStandIn` is false when the words alone are not the whole message. */
  arrived(binding: Binding, said: string, options?: { urgent?: Urgent; canStandIn?: boolean }): void;
  /** The safety check found something in the message they are waiting on, or found nothing where the word rules had. */
  flagged(sessionKey: string, urgent: Urgent | undefined): void;
  /** The helper has an answer. False when a stand-in was faster, and this one must not be sent as well. */
  answered(sessionKey: string): boolean;
  /** The helper's turn failed. Whoever is waiting still gets an answer or an apology, never the error. */
  failed(sessionKey: string): void;
  /** The helper's next turn starts. Returns what a stand-in told the person in the last one. */
  nextTurn(sessionKey: string): string | undefined;
};

type Deps = {
  store: Store;
  notifier: Notifier;
  background: Background;
  ownerName: () => string;
  /** Numbers to ring, when the owner gave some. */
  phones?: () => { owner?: string; emergency?: string };
  /** The fixed lines, in the language this person writes in. What they just wrote says more than what they wrote last week. */
  wordsFor: (binding: Binding, said: string) => Words;
  /** Asks for an answer outside the helper's turn. */
  standIn?: (binding: Binding, said: string) => Promise<Substitute | undefined>;
  /** A stand-in's answer went out. */
  stoodIn?: (sessionKey: string, reply: string) => void;
  /** Nobody answered someone who may be talking to a scammer or be in danger. The owner has been told. */
  unanswered?: (binding: Binding, urgent: Urgent) => void;
  slowMs?: number;
  /** Someone in danger does not wait as long for the safe thing to do. */
  urgentMs?: number;
  giveUpMs?: number;
  /** The helper can search the manual and a stand-in cannot. So "I am not sure" waits this long for something better. */
  unsureMs?: number;
};

export function createWaiting(deps: Deps): Waiting {
  const { store, notifier, background, ownerName, wordsFor, phones = () => ({}), slowMs = 12_000, urgentMs = Math.min(4000, slowMs), giveUpMs = 75_000, unsureMs = 20_000 } = deps;
  const waits = new Map<string, Wait>();
  const instead = new Map<string, string>();

  const stopClock = (wait: Wait | undefined): void => wait?.timers.forEach((timer) => clearTimeout(timer));
  const end = (sessionKey: string): void => {
    const wait = waits.get(sessionKey);
    stopClock(wait);
    waits.delete(sessionKey);
    wait?.stopHoping?.();
    if (store.getBinding(sessionKey)?.waiting) store.update((db) => void delete db.bindings[sessionKey]?.waiting);
  };
  const safetyLine = (words: Words, urgent: Urgent): string => `${say(words[SAFETY_LINE[urgent]], { owner: ownerName() })}${urgent === "scam" ? dial(phones().owner, ownerName()) : dial(phones().emergency)}`;
  const keepSafe = async (wait: Wait): Promise<void> => {
    if (!wait.urgent || wait.toldToKeepSafe || !stillWaiting(wait)) return;
    wait.toldToKeepSafe = true;
    const words = wordsFor(wait.binding, wait.said);
    await notifier.send(wait.binding, `⏳ ${say(words.untilThen, { text: safetyLine(words, wait.urgent) })}`);
  };
  const stillWaiting = (wait: Wait): boolean => waits.get(wait.binding.sessionKey) === wait && !wait.gaveUp;

  const giveUp = async (wait: Wait): Promise<void> => {
    if (!stillWaiting(wait)) return;
    wait.gaveUp = true;
    stopClock(wait);
    const person = store.speakerForOwner(wait.binding.personKey) ?? "Someone at home";
    const device = store.getDevice(wait.binding.deviceId)?.nickname ?? wait.binding.deviceId;
    const told = await notifier.tellOwner(
      `⚠️ Sticky could not answer ${person} about "${device}": the model is not responding.\n${wait.said ? `They wrote: "${quote(wait.said)}"` : "They scanned the sticker."}\nPlease check in with them.`,
      wait.binding.sessionKey,
    );
    store.update((db) => void delete db.bindings[wait.binding.sessionKey]?.waiting);
    const owner = ownerName();
    const words = wordsFor(wait.binding, wait.said);
    const sorry = `${words.cantAnswer} ${say(told ? words.ownerTold : words.ownerNotTold, { owner })}${told ? "" : dial(phones().owner, owner)}`;
    await notifier.send(wait.binding, wait.urgent && !wait.toldToKeepSafe ? `${sorry}\n\n${safetyLine(words, wait.urgent)}` : sorry);
    if (wait.urgent && told) deps.unanswered?.(wait.binding, wait.urgent);
  };

  /** Whoever answers first, the stand-in or the helper, is the one the person hears. False when the stand-in has no answer either. */
  const overtake = (wait: Wait): Promise<boolean> =>
    (wait.standIn ??= (async () => {
      const { sessionKey } = wait.binding;
      const asked = wait.said;
      const answer = wait.canStandIn ? await deps.standIn?.(wait.binding, asked) : undefined;
      if (!answer) return false;
      if (answer.unsure && stillWaiting(wait) && !wait.failed) {
        await new Promise<void>((resolve) => {
          wait.stopHoping = resolve;
          wait.timers.push(background.later(unsureMs, async () => resolve()));
        });
      }
      if (!stillWaiting(wait)) return true;
      end(sessionKey);
      // Set before it is out: the helper's own answer may come in this very moment.
      instead.set(sessionKey, "");
      const reply = (await answer.send()) ?? "";
      if (instead.has(sessionKey)) instead.set(sessionKey, reply);
      if (reply) deps.stoodIn?.(sessionKey, reply);
      // What they wrote in the meantime is still unanswered, unless they only said it again.
      const more = wait.said.slice(asked.length + SEPARATOR.length).split(SEPARATOR).filter((line) => plainKey(line) && plainKey(line) !== plainKey(asked));
      if (more.length) arrived(wait.binding, more.join(SEPARATOR), { urgent: wait.urgent, canStandIn: wait.canStandIn });
      return true;
    })());

  const arrived: Waiting["arrived"] = (binding, said, { urgent, canStandIn = false } = {}) => {
    const { sessionKey } = binding;
    const current = waits.get(sessionKey);
    if (said) store.update((db) => void (db.bindings[sessionKey] && (db.bindings[sessionKey].waiting = { said: maskSecrets(said).slice(0, 1000), at: nowIso() })));
    if (current?.said && !current.gaveUp) {
      // They are still waiting on an earlier message, so the clock keeps running from that one.
      current.said = `${current.said}${SEPARATOR}${said}`;
      if (urgent && !current.urgent) {
        current.urgent = urgent;
        current.timers.push(background.later(urgentMs, () => keepSafe(current)));
      }
      current.canStandIn &&= canStandIn;
      return;
    }
    stopClock(current);
    const wait: Wait = { binding, said, urgent, canStandIn, toldToKeepSafe: false, gaveUp: false, since: Date.now(), timers: [] };
    const slow = async (): Promise<void> => {
      // Asked for before the note goes out, so sending the note costs no time.
      const answer = overtake(wait);
      if (wait.urgent) await keepSafe(wait);
      else await notifier.send(binding, `⏳ ${wordsFor(binding, wait.said).oneMoment}`);
      await answer;
    };
    wait.timers = [background.later(urgentMs, () => keepSafe(wait)), background.later(slowMs, slow), background.later(giveUpMs, () => giveUp(wait))];
    for (const timer of wait.timers) timer.unref?.();
    waits.set(sessionKey, wait);
  };

  return {
    arrived,

    flagged(sessionKey, urgent) {
      const wait = waits.get(sessionKey);
      // The safety check knows only scams and dangers. That somebody is hurt comes from the word rules, and stays.
      if (!wait || wait.urgent === "hurt") return;
      wait.urgent = urgent;
      if (Date.now() - wait.since >= urgentMs) background.run(() => keepSafe(wait));
    },

    answered(sessionKey) {
      if (instead.has(sessionKey)) return false;
      end(sessionKey);
      return true;
    },

    failed(sessionKey) {
      const wait = waits.get(sessionKey);
      if (!wait || instead.has(sessionKey)) return;
      wait.failed = true;
      wait.stopHoping?.();
      background.run(async () => {
        if (!(await overtake(wait))) await giveUp(wait);
      });
    },

    nextTurn(sessionKey) {
      const said = instead.get(sessionKey);
      instead.delete(sessionKey);
      return said;
    },
  };
}
