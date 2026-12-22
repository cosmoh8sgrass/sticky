/** Calling the owner about a case, whether the helper decided to or a tap did. */
import { clip } from "./activity.ts";
import { quote } from "./guard.ts";
import type { Buttons, Notifier } from "./notify.ts";
import { nowIso, type Store } from "./store.ts";
import type { Binding, Case } from "./types.ts";

export type Call = {
  reason: string;
  urgency: "now" | "today" | "whenever";
  summary: string;
  /** The case it is about. Without it, the one this chat has open for this device. */
  about?: Case;
};

export type Caller = {
  store: Store;
  notifier: Notifier;
  /** Asks the owner again when a call that can't wait gets no answer. */
  chase?: (c: Case) => void;
};

/** What one chat may send the owner in an hour. A scam or a danger always goes through. */
const CALLS_AN_HOUR = 5;

/** Scams and dangers. Nobody at home can close one, however well the printer works again. */
export const isOwnersToClose = (c: Case | undefined): boolean => c?.escalation?.reason === "scam" || c?.escalation?.reason === "danger";

/** What the owner can answer with one tap. The words themselves are in words.ts. */
export function ownerButtons(store: Store, c: Case, except?: string): Buttons {
  const name = store.speaker(c.personKey) ?? "them";
  return [
    [{ text: `Tell ${name}: I'll call in 10 minutes`, tap: `say:${c.id}:call` }],
    [{ text: `Tell ${name}: I'll look tonight`, tap: `say:${c.id}:tonight` }],
    [c.escalation?.reason === "danger" ? { text: "It's safe to use again", tap: `closed:${c.id}:safe` } : { text: "It's dealt with", tap: `closed:${c.id}` }],
  ].filter(([button]) => button.tap !== except);
}

const isAway = (store: Store): boolean => (store.getOwner()?.awayUntil ?? "") > nowIso();

/** Sends an alert about a case. When the owner said they are away, whoever stands in for them gets the urgent ones too. */
async function alert({ store, notifier, chase }: Caller, c: Case, message: string): Promise<boolean> {
  const buttons = ownerButtons(store, c);
  const urgent = c.escalation?.urgency === "now";
  const [owner, backup] = await Promise.all([notifier.tellOwner(message, c.sessionKey, buttons, c.id), urgent && isAway(store) ? notifier.tellBackup(message, c.sessionKey, buttons) : false]);
  const delivered = owner || backup;
  store.patchCase(c.id, (found) => {
    if (found.escalation) found.escalation.delivered = delivered;
  });
  if (delivered && urgent) chase?.(c);
  return delivered;
}

export async function callOwner(deps: Caller, binding: Binding, call: Call): Promise<{ c: Case; delivered: boolean }> {
  const { store } = deps;
  const open = call.about ?? store.openCaseFor(binding.sessionKey, binding.deviceId);
  // A scam that comes up while the washing machine is broken is a case of its own. On the washing
  // machine's case it would be closed by "it works now", and a later call would hide what it was.
  const mixes = (isOwnersToClose(open) || call.reason === "scam" || call.reason === "danger") && open?.escalation?.reason !== call.reason;
  const summary = quote(call.summary, 900);
  const anHourAgo = new Date(Date.now() - 3_600_000).toISOString();
  const calls = store.read().audit.filter((event) => event.kind === "escalation" && event.sessionKey === binding.sessionKey && event.at > anHourAgo && !/^(?:scam|danger)\//.test(event.detail)).length;
  const quiet = call.urgency !== "now" && calls >= CALLS_AN_HOUR;
  const write = (found: Case): void => {
    if (!found.problem) found.problem = clip(summary, 160);
    found.status = "escalated";
    found.escalation = { reason: call.reason, urgency: call.urgency, summary, at: nowIso(), delivered: quiet };
  };
  const c = open && (call.about || !mixes) ? store.patchCase(open.id, write)! : store.upsertCase(binding, write, true);
  store.audit({ kind: "escalation", sessionKey: c.sessionKey, detail: `${call.reason}/${call.urgency}: ${clip(summary, 200)}` });
  if (quiet) return { c, delivered: true };
  const device = store.getDevice(c.deviceId);
  const marker = call.urgency === "now" ? "🔴" : call.urgency === "today" ? "🟠" : "🟡";
  const covered = device?.warrantyUntil && device.warrantyUntil >= nowIso().slice(0, 10) && !isOwnersToClose(c);
  const message = [
    `${marker} Sticky: ${store.speakerForOwner(c.personKey) ?? "Someone at home"} needs you (${call.urgency})`,
    `Device: ${device?.nickname ?? c.deviceId}${device?.model ? ` (${[device.make, device.model].filter(Boolean).join(" ")})` : ""}`,
    covered ? `Under warranty until ${device.warrantyUntil}.` : "",
    `Why: ${call.reason.replace("_", " ")}`,
    summary,
    c.steps.length ? `\nAlready tried:\n${c.steps.map((step) => `• ${step}`).join("\n")}` : "",
    calls === CALLS_AN_HOUR - 1 && call.urgency !== "now" ? "\nThat is the fifth message from this chat in an hour. More of them go to the dashboard only. A scam or a danger still reaches you here." : "",
    `\nTap an answer, or write one here and I will pass it on. (${c.id})`,
  ]
    .filter((line) => line !== "")
    .join("\n");
  return { c, delivered: await alert(deps, c, message) };
}

/**
 * The first word about a likely scam or danger, before the helper has made up its mind. It has a case
 * from the start, so the owner can answer at once. When the helper calls too, it fills in the same one.
 */
export async function warnOwner(deps: Caller, binding: Binding, kind: "scam" | "danger", signs: string[], said: string): Promise<boolean> {
  const { store } = deps;
  const open = store.openCaseFor(binding.sessionKey, binding.deviceId);
  const words = quote(said);
  const write = (found: Case): void => {
    found.problem ||= clip(signs.join("; "), 160);
    found.status = "escalated";
    found.escalation = { reason: kind, urgency: "now", summary: `Signs: ${signs.join("; ")}. They wrote: "${words}"`, at: nowIso(), delivered: false, unconfirmed: true };
  };
  const c = open?.escalation?.reason === kind ? open : store.upsertCase(binding, write, true);
  return alert(
    deps,
    c,
    [
      `⚠️ Sticky: warning signs in ${store.speakerForOwner(binding.personKey) ?? "a family member"}'s chat about "${store.getDevice(binding.deviceId)?.nickname ?? binding.deviceId}"`,
      `Signs: ${signs.join("; ")}`,
      `They wrote: "${words}"`,
      `The helper is answering them now. You can answer them too: tap, or write here. (${c.id})`,
    ].join("\n"),
  );
}

/** The owner was called about this one, so the owner hears that it is over. */
export async function tellSolved(deps: { store: Store; notifier: Notifier }, closed: Case): Promise<void> {
  if (!closed.escalation) return;
  const who = deps.store.speakerForOwner(closed.personKey) ?? "The person";
  const device = deps.store.getDevice(closed.deviceId)?.nickname ?? closed.deviceId;
  await deps.notifier.tellOwner(`✅ Sticky: solved. ${who} says "${device}" is fine now.\nIt was: ${quote(closed.problem)}\nWhat worked: ${quote(closed.resolution ?? "")}\nCase ${closed.id} is closed.`, closed.sessionKey);
}
