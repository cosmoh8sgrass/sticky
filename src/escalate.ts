/** Calling the owner about a case, whether the helper decided to or a tap did. */
import fs from "node:fs";
import { clip } from "./activity.ts";
import type { Background } from "./background.ts";
import { quote } from "./guard.ts";
import { isSound, type Buttons, type Notifier } from "./notify.ts";
import { isWish, nowIso, type Store } from "./store.ts";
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
  background: Background;
  /** Asks the owner again when a call that can't wait gets no answer. */
  chase?: (c: Case) => void;
};

/** What one chat may send the owner in an hour. A scam or a danger always goes through. */
const CALLS_AN_HOUR = 5;

/** Scams and dangers. Nobody at home can close one, however well the printer works again. */
export const isOwnersToClose = (c: Case | undefined): boolean => c?.escalation?.reason === "scam" || c?.escalation?.reason === "danger";

/** A photo from before that is about something else. */
const PHOTO_IS_FRESH_MS = 30 * 60_000;
const PHOTOS_AN_HOUR = 10;
const mediaOf = (store: Store, c: Case) => {
  const media = store.getBinding(c.sessionKey)?.media;
  return media && Date.now() - new Date(media.at).getTime() < PHOTO_IS_FRESH_MS ? media : undefined;
};

/** What the owner can have said to them, by the last part of the button. */
export const OWNER_SAYS = {
  call: { key: "sayCall", label: (name: string) => `Tell ${name}: I'll call in 10 minutes` },
  tonight: { key: "sayTonight", label: (name: string) => `Tell ${name}: I'll look tonight` },
  photo: { key: "sayPhoto", label: (name: string) => `Ask ${name} for a photo` },
} as const;

/** What the owner can answer with one tap. The words themselves are in words.ts. */
export function ownerButtons(store: Store, c: Case, except?: string): Buttons {
  const name = store.speaker(c.personKey) ?? "them";
  if (isWish(c)) {
    const pictured = c.photos?.length || mediaOf(store, c);
    return [[{ text: "Add it", tap: `add:${c.id}` }], ...(pictured ? [] : [[{ text: OWNER_SAYS.photo.label(name), tap: `say:${c.id}:photo` }]]), [{ text: "It's dealt with", tap: `closed:${c.id}` }]].filter(([button]) => button.tap !== except);
  }
  // Nobody goes back to a burning socket to photograph it, and a caller has nothing to photograph.
  const says = (["call", "tonight", "photo"] as const).filter((what) => what !== "photo" || (!isOwnersToClose(c) && !mediaOf(store, c)?.files.some((file) => !isSound(file))));
  return [
    ...says.map((what) => [{ text: OWNER_SAYS[what].label(name), tap: `say:${c.id}:${what}` }]),
    [c.escalation?.reason === "danger" ? { text: "It's safe to use again", tap: `closed:${c.id}:safe` } : { text: "It's dealt with", tap: `closed:${c.id}` }],
  ].filter(([button]) => button.tap !== except);
}

/** The dashboard shows them next to the case, also when no alert gets through. */
function keepPhotos(store: Store, c: Case): void {
  const fresh = mediaOf(store, c)?.files.filter((file) => /\.(?:jpe?g|png|webp)$/i.test(file) && !c.photos?.includes(file)) ?? [];
  if (fresh.length) store.patchCase(c.id, (found) => void (found.photos = [...(found.photos ?? []), ...fresh].slice(-3)));
}

const isAway = (store: Store): boolean => (store.getOwner()?.awayUntil ?? "") > nowIso();

/** The owner gets what they photographed or said. A picture of the display says more than "it shows an error". */
export async function showMedia({ store, notifier }: Pick<Caller, "store" | "notifier">, c: Case, silent = false): Promise<void> {
  keepPhotos(store, c);
  const media = mediaOf(store, c);
  if (!media || media.shown) return;
  const anHourAgo = new Date(Date.now() - 3_600_000).toISOString();
  const lately = store.read().audit.filter((event) => event.kind === "photo" && event.sessionKey === c.sessionKey && event.at > anHourAgo).length;
  const mark = (shown: boolean) => store.update((db) => {
    const found = db.bindings[c.sessionKey]?.media;
    if (found?.at !== media.at) return;
    if (shown) found.shown = true;
    else delete found.shown;
  });
  mark(true);
  const caption = `📷 ${store.speakerForOwner(c.personKey) ?? "Someone at home"} sent this. (${c.id})`;
  for (const file of media.files.filter((one) => fs.existsSync(one)).slice(0, Math.max(0, PHOTOS_AN_HOUR - lately))) {
    if (!(await notifier.showOwner(file, caption, { session: c.sessionKey, backup: c.escalation?.urgency === "now" && isAway(store), silent }))) return mark(false);
    store.audit({ kind: "photo", sessionKey: c.sessionKey, detail: `passed on for ${c.id}` });
  }
  // The owner asked to see it, and now it is the owner's turn again.
  store.patchCase(c.id, (found) => {
    if (found.ownerReply?.line === "sayPhoto") delete found.ownerReply;
  });
}

/** Sends an alert about a case. When the owner said they are away, whoever stands in for them gets the urgent ones too. */
async function alert(deps: Caller, c: Case, message: string): Promise<boolean> {
  const { store, notifier, background, chase } = deps;
  keepPhotos(store, c);
  const buttons = ownerButtons(store, c);
  const urgent = c.escalation?.urgency === "now";
  const [owner, backup] = await Promise.all([notifier.tellOwner(message, c.sessionKey, buttons, c.id), urgent && isAway(store) ? notifier.tellBackup(message, c.sessionKey, buttons) : false]);
  const delivered = owner || backup;
  store.patchCase(c.id, (found) => {
    if (found.escalation) found.escalation.delivered = delivered;
  });
  if (delivered && urgent) chase?.(c);
  // The person waits for their answer, not for a picture to upload.
  if (delivered) background.run(() => showMedia(deps, c, true));
  return delivered;
}

export async function callOwner(deps: Caller, binding: Binding, call: Call): Promise<{ c: Case; delivered: boolean }> {
  const { store } = deps;
  const wish = call.reason === "new_device";
  const open = call.about ?? (wish ? store.openWish(binding.sessionKey) : store.openCaseFor(binding.sessionKey, binding.deviceId));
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
    wish ? `${marker} Sticky: ${store.speakerForOwner(c.personKey) ?? "Someone at home"} asks for help with something that has no sticker yet` : `${marker} Sticky: ${store.speakerForOwner(c.personKey) ?? "Someone at home"} needs you (${call.urgency})`,
    wish ? "" : `Device: ${device?.nickname ?? c.deviceId}${device?.model ? ` (${[device.make, device.model].filter(Boolean).join(" ")})` : ""}`,
    covered && !wish ? `Under warranty until ${device.warrantyUntil}.` : "",
    wish ? "" : `Why: ${call.reason.replace("_", " ")}`,
    summary,
    c.steps.length ? `\nAlready tried:\n${c.steps.map((step) => `• ${step}`).join("\n")}` : "",
    calls === CALLS_AN_HOUR - 1 && call.urgency !== "now" ? "\nThat is the fifth message from this chat in an hour. More of them go to the dashboard only. A scam or a danger still reaches you here." : "",
    wish ? `\nShall I add it? I look for its manual and make the sticker. (${c.id})` : `\nYour answer goes straight to them: pick one, or write it here. (${c.id})`,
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
