/** A made-up printer with a manual of its own, so that a new sandbox has a sticker to scan. */
import fs from "node:fs";
import path from "node:path";
import { HOME_LANGUAGE } from "./cards.ts";
import { PLUGIN_ROOT } from "./helper-files.ts";
import { fetchManual, type Manual } from "./manual.ts";
import { addDays, nowIso, type Store } from "./store.ts";
import type { Device } from "./types.ts";

const MODEL = "2100 (made up)";
export const isSample = (device: Pick<Device, "make" | "model">): boolean => device.make === "BrightJet" && device.model === MODEL;

export async function addSample(store: Store): Promise<Device> {
  const profile = JSON.parse(fs.readFileSync(path.join(PLUGIN_ROOT, "demo", "brightjet-2100-profile.json"), "utf8"));
  const manual = await fetchManual({ filePath: path.join(PLUGIN_ROOT, "demo", "brightjet-2100-manual.pdf") });
  return putSample(store, profile, manual);
}

export function putSample(store: Store, profile: any, { pages, pdf }: Manual): Device {
  const device = store.listDevices().find(isSample) ?? store.addDevice({ nickname: "Sample printer", kind: profile.kind, make: profile.make, model: MODEL, notes: profile.notes });
  store.saveManual(device.id, pages, pdf);
  return store.patchDevice(device.id, (d) => {
    d.manual = { title: "BrightJet 2100 user guide (made up)", pages: pages.length, chars: pages.reduce((sum, page) => sum + page.text.length, 0), fetchedAt: nowIso(), paged: true };
    d.profile = { summary: profile.summary, quickFacts: profile.quickFacts, errorCodes: profile.errorCodes };
    d.cards = { [HOME_LANGUAGE]: profile.cards };
    d.maintenance = profile.maintenance.map((entry: any, index: number) => ({ id: `m${index + 1}`, task: entry.task, everyDays: entry.everyDays, page: entry.page, remind: entry.remind, nextDue: addDays(nowIso(), entry.everyDays) }));
  });
}
