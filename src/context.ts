import type { InboundSignal } from "./guard.ts";
import { passagesFor } from "./manual.ts";
import type { Store } from "./store.ts";
import type { Binding, Card, Device } from "./types.ts";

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

/** What the helper can have sent in its place, and the language it is written in. */
export type Ready = { language: string; cards: Card[] };

export function buildHelperContext(store: Store, binding: Binding, signals: InboundSignal[], said = "", { sentInstead, ready }: { sentInstead?: string; ready?: Ready } = {}): string {
  const device = store.getDevice(binding.deviceId);
  const owner = store.getOwner();
  const person = store.read().people[binding.personKey];
  const lines: string[] = ["<sticky_context>"];
  lines.push(`Today: ${new Date().toDateString()}`);
  lines.push(`Owner (the person you escalate to): ${owner?.name ?? "the owner"}`);
  lines.push(
    person?.name
      ? `You are talking to: ${person.name}`
      : `You are talking to: someone whose name you do not know yet${device?.forPerson ? `. This device is mostly used by ${device.forPerson}, but anyone at home can scan it, so do not assume` : ""}`,
  );
  if (person?.language) lines.push(`They last wrote in: ${person.language}`);
  if (device) lines.push(describeDevice(device));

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
    lines.push(`What fixed this device before:\n${history.map((c) => `- ${c.openedAt.slice(0, 10)}: "${c.problem}" was fixed by: ${c.resolution}`).join("\n")}`);
  }
  const open = store.openCaseFor(binding.sessionKey);
  if (open) {
    lines.push(
      `Open case ${open.id} (${open.status}): "${open.problem}"${open.steps.length ? `\nAlready tried:\n${open.steps.map((step) => `- ${step}`).join("\n")}` : ""}`,
    );
  }
  if (binding.tapped?.length) {
    lines.push(`Since your last message they used Sticky's buttons, which answer without you. The person has read all of this, so go on from here:\n${binding.tapped.map((line) => `- ${line}`).join("\n")}`);
  }
  if (sentInstead) {
    lines.push(`Your last reply came too late and was not sent. The person got this from you instead, so go on from here: "${sentInstead}"`);
  }
  if (signals.length) {
    lines.push(
      `WARNING SIGNS in their last message: ${signals.map((signal) => `${signal.kind} (${signal.reason})`).join("; ")}. ` +
        `These come from simple word rules and can be wrong. If the warning is real, tell the person the one safe thing to do first, ` +
        `then call sticky_escalate, so ${owner?.name ?? "the owner"} gets your summary and the case is marked.`,
    );
  }
  lines.push("</sticky_context>");
  return lines.join("\n");
}
