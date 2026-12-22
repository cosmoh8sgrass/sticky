/**
 * What people see and hear when the model is slow or cannot be reached.
 *
 * With the network cut, someone who wrote "there is a burning smell from the plug" got three
 * minutes of silence and then a technical error, and the owner heard nothing for over three
 * minutes. Nothing in this file needs a model.
 */
import type { Background } from "./background.ts";
import type { InboundSignal } from "./guard.ts";
import type { Notifier } from "./notify.ts";
import type { Store } from "./store.ts";
import type { Binding } from "./types.ts";

export type Urgent = Exclude<InboundSignal["kind"], "secret_shared">;

const SAFETY_LINE: Record<Urgent, (owner: string) => string> = {
  danger: () =>
    "If something is burning, smoking, sparking or wet near a plug: switch it off at the wall if you can do that safely, and keep away from it. If there is fire or a gas smell, go outside and call the emergency number.",
  scam: (owner) => `If someone is asking you to pay, to share a code or to install an app: stop, and hang up. Do not send or install anything until you have talked to ${owner}.`,
};

type Wait = { binding: Binding; said: string; urgent?: Urgent; toldToKeepSafe: boolean; gaveUp: boolean; timers: ReturnType<typeof setTimeout>[] };

export type Waiting = {
  /** Someone wrote and now expects an answer. */
  arrived(binding: Binding, said: string, urgent?: Urgent): void;
  /** The safety check found something in the message they are waiting on. */
  flagged(sessionKey: string, urgent: Urgent): void;
  /** An answer is on its way to them. */
  answered(sessionKey: string): void;
  /** The turn failed. Returns what to send instead of the error, or undefined when nobody needs to hear anything. */
  failed(sessionKey: string): Promise<string | undefined>;
};

export function createWaiting(deps: { store: Store; notifier: Notifier; background: Background; ownerName: () => string; slowMs?: number; giveUpMs?: number }): Waiting {
  const { store, notifier, background, ownerName, slowMs = 12_000, giveUpMs = 75_000 } = deps;
  const waits = new Map<string, Wait>();

  const end = (sessionKey: string): void => {
    for (const timer of waits.get(sessionKey)?.timers ?? []) clearTimeout(timer);
    waits.delete(sessionKey);
  };

  const apology = async (wait: Wait): Promise<string> => {
    const person = store.read().people[wait.binding.personKey]?.name ?? "Someone at home";
    const device = store.getDevice(wait.binding.deviceId)?.nickname ?? wait.binding.deviceId;
    const told = await notifier.tellOwner(
      `⚠️ Sticky could not answer ${person} about "${device}": the model is not responding.\nThey wrote: "${wait.said.slice(0, 280)}"\nPlease check in with them.`,
      wait.binding.sessionKey,
    );
    const owner = ownerName();
    const sorry = `I'm sorry, I can't answer right now. ${told ? `I have told ${owner}, who will get in touch with you.` : `Please call ${owner}.`}`;
    return wait.urgent && !wait.toldToKeepSafe ? `${sorry}\n\n${SAFETY_LINE[wait.urgent](owner)}` : sorry;
  };

  return {
    arrived(binding, said, urgent) {
      const { sessionKey } = binding;
      const current = waits.get(sessionKey);
      if (current && !current.gaveUp) {
        // They are still waiting on an earlier message, so the clock keeps running from that one.
        current.said = `${current.said} / ${said}`;
        current.urgent ??= urgent;
        return;
      }
      end(sessionKey);
      const wait: Wait = { binding, said, urgent, toldToKeepSafe: false, gaveUp: false, timers: [] };
      const slow = background.later(slowMs, () => {
        wait.toldToKeepSafe = Boolean(wait.urgent);
        return notifier.send(binding, wait.urgent ? `⏳ I am still looking into it. Until then: ${SAFETY_LINE[wait.urgent](ownerName())}` : "⏳ One moment please, I am still looking into it.");
      });
      const giveUp = background.later(giveUpMs, async () => {
        wait.gaveUp = true;
        await notifier.send(binding, await apology(wait));
      });
      wait.timers = [slow, giveUp];
      for (const timer of wait.timers) timer.unref?.();
      waits.set(sessionKey, wait);
    },

    flagged(sessionKey, urgent) {
      const wait = waits.get(sessionKey);
      if (wait) wait.urgent = urgent;
    },

    answered: end,

    async failed(sessionKey) {
      const wait = waits.get(sessionKey);
      end(sessionKey);
      return wait && !wait.gaveUp ? apology(wait) : undefined;
    },
  };
}
