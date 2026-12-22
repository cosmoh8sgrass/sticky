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
import type { InboundSignal } from "./guard.ts";
import type { Notifier } from "./notify.ts";
import type { Store } from "./store.ts";
import type { Binding } from "./types.ts";
import { say, type Words } from "./words.ts";

export type Urgent = Exclude<InboundSignal["kind"], "secret_shared">;

/** Said when only the word rules or the safety check found something, so both start with "if". */
const SAFETY_LINE = { danger: "ifDanger", scam: "ifScam" } as const satisfies Record<Urgent, keyof Words>;

const SEPARATOR = " / ";

type Wait = { binding: Binding; /** Empty after a scan, when they wait for a greeting. */ said: string; urgent?: Urgent; canStandIn: boolean; toldToKeepSafe: boolean; gaveUp: boolean; standIn?: Promise<boolean>; timers: ReturnType<typeof setTimeout>[] };

export type Waiting = {
  /** Someone scanned (`said` is empty) or wrote, and now expects an answer. `canStandIn` is false when the words alone are not the whole message. */
  arrived(binding: Binding, said: string, options?: { urgent?: Urgent; canStandIn?: boolean }): void;
  /** The safety check found something in the message they are waiting on. */
  flagged(sessionKey: string, urgent: Urgent): void;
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
  /** The fixed lines, in the language this person writes in. */
  wordsFor: (binding: Binding) => Words;
  /** Asks for an answer outside the helper's turn. What comes back sends it and returns its text. */
  standIn?: (binding: Binding, said: string) => Promise<(() => Promise<string | undefined>) | undefined>;
  /** A stand-in's answer went out. */
  stoodIn?: (sessionKey: string, reply: string) => void;
  slowMs?: number;
  giveUpMs?: number;
};

export function createWaiting(deps: Deps): Waiting {
  const { store, notifier, background, ownerName, wordsFor, slowMs = 12_000, giveUpMs = 75_000 } = deps;
  const waits = new Map<string, Wait>();
  const instead = new Map<string, string>();

  const stopClock = (wait: Wait | undefined): void => wait?.timers.forEach((timer) => clearTimeout(timer));
  const end = (sessionKey: string): void => {
    stopClock(waits.get(sessionKey));
    waits.delete(sessionKey);
  };
  const stillWaiting = (wait: Wait): boolean => waits.get(wait.binding.sessionKey) === wait && !wait.gaveUp;

  const giveUp = async (wait: Wait): Promise<void> => {
    if (!stillWaiting(wait)) return;
    wait.gaveUp = true;
    stopClock(wait);
    const person = store.read().people[wait.binding.personKey]?.name ?? "Someone at home";
    const device = store.getDevice(wait.binding.deviceId)?.nickname ?? wait.binding.deviceId;
    const told = await notifier.tellOwner(
      `⚠️ Sticky could not answer ${person} about "${device}": the model is not responding.\n${wait.said ? `They wrote: "${wait.said.slice(0, 280)}"` : "They scanned the sticker."}\nPlease check in with them.`,
      wait.binding.sessionKey,
    );
    const owner = ownerName();
    const words = wordsFor(wait.binding);
    const sorry = `${words.cantAnswer} ${say(told ? words.ownerTold : words.ownerNotTold, { owner })}`;
    await notifier.send(wait.binding, wait.urgent && !wait.toldToKeepSafe ? `${sorry}\n\n${say(words[SAFETY_LINE[wait.urgent]], { owner })}` : sorry);
  };

  /** Whoever answers first, the stand-in or the helper, is the one the person hears. False when the stand-in has no answer either. */
  const overtake = (wait: Wait): Promise<boolean> =>
    (wait.standIn ??= (async () => {
      const { sessionKey } = wait.binding;
      const asked = wait.said;
      const deliver = wait.canStandIn ? await deps.standIn?.(wait.binding, asked) : undefined;
      if (!deliver) return false;
      if (!stillWaiting(wait)) return true;
      end(sessionKey);
      // Set before it is out: the helper's own answer may come in this very moment.
      instead.set(sessionKey, "");
      const reply = (await deliver()) ?? "";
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
    if (current?.said && !current.gaveUp) {
      // They are still waiting on an earlier message, so the clock keeps running from that one.
      current.said = `${current.said}${SEPARATOR}${said}`;
      current.urgent ??= urgent;
      current.canStandIn &&= canStandIn;
      return;
    }
    end(sessionKey);
    const wait: Wait = { binding, said, urgent, canStandIn, toldToKeepSafe: false, gaveUp: false, timers: [] };
    const slow = async (): Promise<void> => {
      wait.toldToKeepSafe = Boolean(wait.urgent);
      // Asked for before the note goes out, so sending the note costs no time.
      const answer = overtake(wait);
      const words = wordsFor(binding);
      await notifier.send(binding, `⏳ ${wait.urgent ? say(words.untilThen, { text: say(words[SAFETY_LINE[wait.urgent]], { owner: ownerName() }) }) : words.oneMoment}`);
      await answer;
    };
    wait.timers = [background.later(slowMs, slow), background.later(giveUpMs, () => giveUp(wait))];
    for (const timer of wait.timers) timer.unref?.();
    waits.set(sessionKey, wait);
  };

  return {
    arrived,

    flagged(sessionKey, urgent) {
      const wait = waits.get(sessionKey);
      if (wait) wait.urgent = urgent;
    },

    answered(sessionKey) {
      if (instead.has(sessionKey)) return false;
      end(sessionKey);
      return true;
    },

    failed(sessionKey) {
      const wait = waits.get(sessionKey);
      if (!wait || instead.has(sessionKey)) return;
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
