import type { InboundSignal } from "./guard.ts";
import { passagesFor } from "./manual.ts";
import type { Store } from "./store.ts";
import { ownerAnswered } from "./tools.ts";
import type { Binding, Card, Case, Device } from "./types.ts";

function describeDevice(device: Device): string {
  const identity = [device.make, device.model].filter(Boolean).join(" ");
  const lines = [`Device: ${device.nickname}${identity ? ` (${identity})` : ""}${device.location ? `, in ${device.location}` : ""}`];
  if (device.profile?.summary) lines.push(`About it: ${device.profile.summary}`);
  if (device.warrantyUntil) lines.push(`Warranty until: ${device.warrantyUntil}`);
  if (device.profile?.quickFacts.length) lines.push(`Quick facts:\n${device.profile.quickFacts.map((fact) => `- ${fact}`).join("\n")}`);
  if (device.notes.length) lines.push(`Notes from the owner (these beat the manual):\n${device.notes.map((note) => `- ${note}`).join("\n")}`);
  const codes = device.profile?.errorCodes ?? [];
  if (codes.length) {
    lines.push(
      `Error codes and light patterns from this device's manual:\n${codes
        .slice(0, 60)
        .map((entry) => `- ${entry.code}: ${entry.meaning}. Fix: ${entry.fix}${entry.page ? ` (manual p.${entry.page})` : ""}`)
        .join("\n")}`,
    );
  }
  if (device.maintenance.length) {
    lines.push(
      `Upkeep jobs from this device's manual:\n${device.maintenance
        .map((task) => `- ${task.id}: ${task.task}, every ${task.everyDays} days${task.page ? ` (manual p.${task.page})` : ""}${task.lastDone ? `, last done ${task.lastDone.slice(0, 10)}` : ""}`)
        .join("\n")}`,
    );
  }
  lines.push(
    device.manual
      ? `The full manual is indexed (${device.manual.pages} pages). Use sticky_manual_search with English keywords for anything not listed above.`
      : "No manual is indexed for this device. Say so if you are unsure, and escalate rather than guess.",
  );
  return lines.join("\n");
}

const ago = (iso: string): string => {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  return minutes < 2 ? "just now" : minutes < 120 ? `${minutes} minutes ago` : minutes < 2880 ? `${Math.round(minutes / 60)} hours ago` : `${Math.round(minutes / 1440)} days ago`;
};

/** Without this the helper says "Sam has been told" about an alert that never arrived, or promises an answer Sam gave an hour ago. */
function describeCall(c: Case, owner: string): string {
  if (!c.escalation) return "";
  if (ownerAnswered(c) && c.ownerReply!.line === "sayPhoto") return `\n${owner} was told about this and asked them for a photo. ${owner} gets every photo they send here.`;
  if (ownerAnswered(c)) return `\n${owner} answered ${ago(c.ownerReply!.at)}, and they have read it: "${c.ownerReply!.text}"`;
  // Told that the owner knows, the helper did not call. The owner never got its account, and nobody asked what the scammer already had.
  if (c.escalation.unconfirmed) return `\nSticky's own check took their message for a ${c.escalation.reason} and ${c.escalation.delivered ? `has warned ${owner}` : `could not reach ${owner}`}. That check only reads words and is wrong now and then. If you see a ${c.escalation.reason} too, call sticky_escalate now, so that ${owner} gets your account of it.`;
  return c.escalation.delivered ? `\n${owner} was told about this ${ago(c.escalation.at)} and has not answered yet. Do not call ${owner} again unless something new has happened. ${owner} also gets the photos they send here.` : `\nThe alert to ${owner} could NOT be delivered. Do not say that ${owner} knows: ask them to ring ${owner}.`;
}

/** What the helper can have sent in its place, and the language it is written in. */
export type Ready = { language: string; cards: Card[] };

export function buildHelperContext(store: Store, binding: Binding, signals: InboundSignal[], said = "", { sentInstead, ready, phones }: { sentInstead?: string; ready?: Ready; phones?: { owner?: string; emergency?: string } } = {}): string {
  const device = store.getDevice(binding.deviceId);
  const owner = store.getOwner();
  const person = store.read().people[binding.personKey];
  const lines: string[] = ["<sticky_context>"];
  lines.push(`Today: ${new Date().toDateString()}`);
  const ownerName = owner?.name ?? "the owner";
  lines.push(`Owner (the person you escalate to): ${ownerName}${phones?.owner ? `, phone ${phones.owner}` : ""}`);
  if (phones?.emergency) lines.push(`Emergency number here: ${phones.emergency}`);
  if (owner?.awayUntil && owner.awayUntil > new Date().toISOString()) lines.push(`${ownerName} is away until ${new Date(owner.awayUntil).toDateString()} and may answer late.`);
  const speaker = store.speakerForOwner(binding.personKey);
  lines.push(
    speaker
      ? `You are talking to: ${speaker}`
      : `You are talking to: someone whose name you do not know yet${device?.forPerson ? `. This device is mostly used by ${device.forPerson}, but anyone at home can scan it, so do not assume` : ""}`,
  );
  if (person?.language) lines.push(`They last wrote in: ${person.language}`);
  if (device) lines.push(describeDevice(device));
  const danger = store.read().cases.findLast((c) => c.deviceId === binding.deviceId && c.status === "escalated" && c.escalation?.reason === "danger");
  if (danger) lines.push(`DANGER reported on this device ${ago(danger.escalation!.at)}, not cleared yet: "${danger.problem}" Nobody may use it, and you do not help to start it, until ${ownerName} says it is safe. Say so if they ask how to use it.`);

  if (ready?.cards.length) {
    lines.push(`Ready answers, written in ${ready.language}. See "Ready answers" in your rules:\n${ready.cards.map((card) => `- READY ${card.id}: ${card.see}. ${card.means}`).join("\n")}`);
  }

  const passages = device?.manual && said ? passagesFor(store.loadManual(device.id), said) : [];
  if (passages.length) {
    lines.push(
      `Manual passages that match their words. They may be about something else. Search only if these and the list above do not answer it:\n${passages
        .map((passage) => `[manual p.${passage.page}]\n${passage.text}`)
        .join("\n\n")}`,
    );
  }

  const history = store.casesForDevice(binding.deviceId, 4).filter((c) => c.status === "resolved" && c.resolution);
  if (history.length) {
    // What somebody else wrote stays out of this chat. What helped them does not.
    const what = (c: Case) => (c.personKey === binding.personKey ? `"${c.problem}"` : `someone else's problem${c.card ? ` ("${device?.cards?.english?.find((card) => card.id === c.card)?.see ?? c.card}")` : ""}`);
    lines.push(`What fixed this device before:\n${history.map((c) => `- ${c.openedAt.slice(0, 10)}: ${what(c)} was fixed by: ${c.resolution}`).join("\n")}`);
  }
  const open = store.openCaseFor(binding.sessionKey, binding.deviceId);
  if (open) {
    lines.push(
      `Open case ${open.id} (${open.status}): "${open.problem}"${open.steps.length ? `\nAlready tried:\n${open.steps.map((step) => `- ${step}`).join("\n")}` : ""}${describeCall(open, ownerName)}`,
    );
  }
  const elsewhere = store.read().cases.filter((c) => c.sessionKey === binding.sessionKey && c.status !== "resolved" && c.id !== open?.id).slice(-2);
  for (const c of elsewhere) lines.push(`Also open with them, not what they scanned for now: "${c.problem}" (${store.getDevice(c.deviceId)?.nickname ?? c.deviceId})${describeCall(c, ownerName)}`);
  if (binding.tapped?.length) {
    lines.push(`Since your last message they used Sticky's buttons, which answer without you. The person has read all of this, so go on from here:\n${binding.tapped.map((line) => `- ${line}`).join("\n")}`);
  }
  if (sentInstead) {
    lines.push(`Your last reply came too late and was not sent. The person got this from you instead, so go on from here: "${sentInstead}"`);
  }
  if (binding.writtenAt) {
    lines.push(`Their last message was written ${ago(binding.writtenAt)}, while Sticky was off. They have been told so. It may look different now, so ask how it is before you give steps, unless the message is a plain question.`);
  }
  if (signals.length) {
    lines.push(
      `WARNING SIGNS in their last message: ${signals.map((signal) => `${signal.kind} (${signal.reason})`).join("; ")}. ` +
        `These come from simple word rules and can be wrong. If the warning is real, tell the person the one safe thing to do first, ` +
        `then call sticky_escalate, so ${ownerName} gets your summary and the case is marked.`,
    );
  }
  lines.push("</sticky_context>");
  return lines.join("\n");
}
