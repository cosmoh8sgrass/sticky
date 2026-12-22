/**
 * Messages that came while the owner's computer was asleep, off or without internet.
 *
 * Telegram keeps them for a day and hands them over when OpenClaw is back. The answer then comes
 * hours late and out of nowhere, and the owner never learns that somebody at home was waiting.
 */
import type { Background } from "./background.ts";
import { quote } from "./guard.ts";
import type { Notifier } from "./notify.ts";
import type { Store } from "./store.ts";
import type { Binding } from "./types.ts";
import type { Words } from "./words.ts";

/** A plugin update takes minutes too, and is not worth a word. */
const LATE_MS = 10 * 60_000;

type Missed = { name?: string; device: string; at: number; said: string };

export type Late = {
  /** Called for every message, with the moment it was written. */
  arrived(binding: Binding, sentAt: number | undefined, said: string): void;
  /** Resolves once they have been told why it took so long, so that the answer comes after it. */
  told(sessionKey: string): Promise<unknown>;
};

const clock = (at: number): string => {
  const [when, now] = [new Date(at), new Date()];
  const time = when.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return when.toDateString() === now.toDateString() ? time : `${when.toLocaleDateString("en-GB", { weekday: "short" })} ${time}`;
};

export function createLate(deps: { store: Store; notifier: Notifier; background: Background; wordsFor: (binding: Binding, said: string) => Words; /** They all arrive at once, and the owner gets one message. */ gatherMs?: number }): Late {
  const { store, notifier, background, wordsFor, gatherMs = 15_000 } = deps;
  const missed: Missed[] = [];
  const excuses = new Map<string, Promise<unknown>>();

  const report = async (): Promise<void> => {
    const all = missed.splice(0).sort((a, b) => a.at - b.at);
    excuses.clear();
    const lines = all.slice(0, 8).map((one) => `- ${clock(one.at)}, ${one.name ?? "somebody at home"}, "${one.device}"${one.said ? `: "${quote(one.said, 90)}"` : ""}`);
    if (all.length > lines.length) lines.push(`- and ${all.length - lines.length} more`);
    await notifier.tellOwner(`💤 Sticky was off or had no internet, and your family was waiting:\n${lines.join("\n")}\nI am answering them now. Does this computer go to sleep? Sticky can only help while it is awake.`);
  };

  return {
    arrived(binding, sentAt, said) {
      const { sessionKey } = binding;
      const isLate = Boolean(sentAt) && Date.now() - sentAt! >= LATE_MS;
      if (isLate || binding.writtenAt) store.update((db) => {
        if (isLate) db.bindings[sessionKey].writtenAt = new Date(sentAt!).toISOString();
        else delete db.bindings[sessionKey].writtenAt;
      });
      if (!isLate) return;
      if (!missed.length) background.later(gatherMs, report);
      missed.push({ name: store.speakerForOwner(binding.personKey), device: store.getDevice(binding.deviceId)?.nickname ?? binding.deviceId, at: sentAt!, said });
      if (!excuses.has(sessionKey)) excuses.set(sessionKey, notifier.send(binding, `💤 ${wordsFor(binding, said).wasOff}`).catch(() => false));
    },
    told: async (sessionKey) => excuses.get(sessionKey),
  };
}
