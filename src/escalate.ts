/** Calling the owner about a case, whether the helper decided to or a tap did. */
import { clip } from "./activity.ts";
import type { Buttons, Notifier } from "./notify.ts";
import { nowIso, type Store } from "./store.ts";
import type { Binding, Case } from "./types.ts";

export type Call = { reason: string; urgency: "now" | "today" | "whenever"; summary: string };

/** What the owner can answer with one tap. The words themselves are in words.ts. */
export function ownerButtons(store: Store, c: Case, except?: string): Buttons {
  const name = store.read().people[c.personKey]?.name ?? "them";
  return [
    [{ text: `Tell ${name}: I'll call in 10 minutes`, tap: `say:${c.id}:call` }],
    [{ text: `Tell ${name}: I'll look tonight`, tap: `say:${c.id}:tonight` }],
    [{ text: "It's dealt with", tap: `closed:${c.id}` }],
  ].filter(([button]) => button.tap !== except);
}

export async function callOwner(deps: { store: Store; notifier: Notifier }, binding: Binding, call: Call): Promise<{ c: Case; delivered: boolean }> {
  const { store, notifier } = deps;
  const device = store.getDevice(binding.deviceId);
  const person = store.read().people[binding.personKey];
  const c = store.upsertCase(binding, (found) => {
    if (!found.problem) found.problem = clip(call.summary, 160);
    found.status = "escalated";
    found.escalation = { reason: call.reason, urgency: call.urgency, summary: call.summary, at: nowIso(), delivered: false };
  });
  const marker = call.urgency === "now" ? "🔴" : call.urgency === "today" ? "🟠" : "🟡";
  const message = [
    `${marker} Sticky: ${person?.name ?? "Someone at home"} needs you (${call.urgency})`,
    `Device: ${device?.nickname ?? binding.deviceId}${device?.model ? ` (${[device.make, device.model].filter(Boolean).join(" ")})` : ""}`,
    `Why: ${call.reason.replace("_", " ")}`,
    call.summary,
    c.steps.length ? `\nAlready tried:\n${c.steps.map((step) => `• ${step}`).join("\n")}` : "",
    `\nTap an answer, or write one here and I will pass it on. (${c.id})`,
  ]
    .filter((line) => line !== "")
    .join("\n");
  const delivered = await notifier.tellOwner(message, binding.sessionKey, ownerButtons(store, c));
  store.patchCase(c.id, (found) => {
    if (found.escalation) found.escalation.delivered = delivered;
  });
  store.audit({ kind: "escalation", sessionKey: binding.sessionKey, detail: `${call.reason}/${call.urgency}: ${clip(call.summary, 200)}` });
  return { c, delivered };
}

/** The owner was called about this one, so the owner hears that it is over. */
export async function tellSolved(deps: { store: Store; notifier: Notifier }, closed: Case): Promise<void> {
  if (!closed.escalation) return;
  const who = deps.store.read().people[closed.personKey]?.name ?? "The person";
  const device = deps.store.getDevice(closed.deviceId)?.nickname ?? closed.deviceId;
  await deps.notifier.tellOwner(`✅ Sticky: solved. ${who} says "${device}" is fine now.\nIt was: ${closed.problem}\nWhat worked: ${closed.resolution}\nCase ${closed.id} is closed.`, closed.sessionKey);
}
