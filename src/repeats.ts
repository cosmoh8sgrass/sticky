/**
 * The same thing on the same device, again and again. Each time the fix works, so each time the case
 * is closed, and nobody sees that a part is worn out. The owner hears about it once.
 */
import { plainKey } from "./cards.ts";
import type { Notifier } from "./notify.ts";
import { addDays, nowIso, type Store } from "./store.ts";
import type { Case, Device } from "./types.ts";

const DAYS = 60;
/** Three phones asking on one evening are one problem, so days are counted, not cases. */
const TIMES = 3;

/** What a case is about, as the same word for everybody: the ready answer, or the code in what they wrote. */
function sameThing(device: Device, c: Case): { key: string; see: string } | undefined {
  const cards = device.cards?.english ?? [];
  const words = ` ${plainKey(c.problem)} `;
  const card = cards.find((one) => one.id === c.card) ?? cards.find((one) => one.code && words.includes(` ${plainKey(one.code)} `));
  return card && { key: card.id, see: card.see };
}

export async function sayIfItRepeats({ store, notifier }: { store: Store; notifier: Notifier }, c: Case): Promise<void> {
  const device = store.getDevice(c.deviceId);
  const thing = device && sameThing(device, c);
  if (!device || !thing || (device.repeats?.[thing.key] ?? "") > addDays(nowIso(), -DAYS)) return;
  const since = addDays(nowIso(), -DAYS);
  const times = store.read().cases.filter((one) => one.deviceId === device.id && one.openedAt >= since && sameThing(device, one)?.key === thing.key);
  const days = [...new Set(times.map((one) => one.openedAt.slice(0, 10)))].sort();
  if (days.length < TIMES) return;
  store.patchDevice(device.id, (found) => void (found.repeats = { ...found.repeats, [thing.key]: nowIso() }));
  const helped = times.findLast((one) => one.resolution)?.resolution;
  const covered = device.warrantyUntil && device.warrantyUntil >= nowIso().slice(0, 10);
  const day = new Date(days[0]).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  await notifier.tellOwner(
    [
      `🔁 Sticky: "${thing.see}" is back on "${device.nickname}". It came up on ${days.length} days since ${day}.`,
      helped ? `What helped the last time: ${helped}` : "",
      `A fix that does not last can mean that something is worn out.${covered ? ` It is under warranty until ${device.warrantyUntil}, so a repair may be free.` : ""}`,
    ].filter(Boolean).join("\n"),
    c.sessionKey,
  );
}
