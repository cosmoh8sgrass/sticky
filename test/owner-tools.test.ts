/** What the owner's agent can change afterwards. */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { pagePicture } from "../src/page-picture.ts";
import { addDays, nowIso } from "../src/store.ts";
import { dueWork } from "../src/tools.ts";
import { button, CARDS, helperTurn, scanned, settle } from "./rig.ts";
import { pixelsOf } from "./png.ts";

async function owned(options = {}) {
  const setup = await scanned(options);
  return { ...setup, call: (name: string, params: Record<string, unknown>) => setup.callTool("agent:main:telegram:direct:5550100", name, params) };
}

test("a password is refused as a note, because the helper would tell it to anybody with the sticker", async () => {
  const { call, device, store } = await owned();
  assert.match(await call("sticky_note", { device: device.id, note: "The Wi-Fi password is Sunshine42!" }), /Not saved/);
  assert.deepEqual(store.getDevice(device.id)!.notes, []);
  assert.match(await call("sticky_note", { device: device.id, note: "Error code 1202 comes after a power cut." }), /Noted/);
});

test("the same model twice is asked about before it gets a second sticker", async () => {
  const { call, store } = await owned();
  const adopt = (extra = {}) => call("sticky_adopt", { nickname: "AC in the bedroom", kind: "ac", make: "Daikin", model: "FTXM35", ...extra });
  await adopt();
  assert.match(await adopt({ nickname: "AC" }), /There is already a Daikin FTXM35: "AC in the bedroom"/);
  assert.equal(store.listDevices().length, 2);
  assert.match(await adopt({ nickname: "AC in the hall", another: true }), /Adopted/);
});

test("a device that is gone keeps its history, but its sticker and its reminders stop", async () => {
  const { call, store, device, scan } = await owned();
  store.patchDevice(device.id, (d) => void (d.maintenance = [{ id: "m1", task: "Clean the filter", everyDays: 30, nextDue: addDays(nowIso(), -1), remind: "person" }]));
  await call("sticky_device_edit", { device: "Washing machine", retired: true });
  assert.match((await scan("8", device.code)).text, /don't know this sticker/);
  assert.equal(dueWork(store).maintenance.length, 0);
  await call("sticky_device_edit", { device: device.id, retired: false });
  assert.match((await scan("8", device.code)).text, /Washing machine/);
});

test("one wrong code is corrected without writing the rest again, and its old answer is gone at once", async () => {
  const { call, device, store } = await owned();
  store.patchDevice(device.id, (d) => void (d.profile = { summary: "A washer.", quickFacts: ["Front loader"], errorCodes: [{ code: "OE", meaning: "Drain", fix: "Hose" }, { code: "LE", meaning: "Motor", fix: "Wait" }] }));
  await call("sticky_code_set", { device: device.id, code: "oe", fix: "Clean the filter, then the hose." });
  const now = store.getDevice(device.id)!;
  assert.deepEqual(now.profile!.errorCodes[0], { code: "OE", meaning: "Drain", fix: "Clean the filter, then the hose." });
  assert.deepEqual(now.profile!.quickFacts, ["Front loader"]);
  assert.deepEqual(now.cards!.english.map((card) => card.code), ["LE", "tE"]);
});

test("a wrong ready answer is taken out at once, in every language", async () => {
  const { call, device, store, scan } = await owned();
  store.patchDevice(device.id, (d) => void (d.cards!.spanish = structuredClone(CARDS)));
  assert.match(await call("sticky_answer_hide", { device: device.id, answer: "OE on the display" }), /is out/);
  const { cards, hidden } = store.getDevice(device.id)!;
  assert.deepEqual([cards!.english.length, cards!.spanish.length, hidden], [2, 2, ["OE on the display"]]);
  assert.ok(!JSON.stringify(await scan("7", device.code)).includes("OE on"));
});

test("upkeep dates survive when the profile is written again", async () => {
  const { call, device, store } = await owned();
  const profile = { device: device.id, summary: "A washer.", maintenance: [{ task: "Clean the filter", every_days: 30 }] };
  await call("sticky_profile_set", profile);
  await call("sticky_maintenance_done", { device: device.id, task_id: "m1" });
  const { lastDone } = store.getDevice(device.id)!.maintenance[0];
  await call("sticky_profile_set", { ...profile, maintenance: [{ task: "Descale it", every_days: 90 }, ...profile.maintenance] });
  assert.equal(store.getDevice(device.id)!.maintenance[1].lastDone, lastDone);
});

test("upkeep that needs tools goes to the owner's own chat, to tick off with a tap", async () => {
  const { call, tap, device, store, toOwner } = await owned();
  store.patchDevice(device.id, (d) => void (d.maintenance = [{ id: "m1", task: "Replace the drain pump filter", everyDays: 365, nextDue: addDays(nowIso(), -1), remind: "owner" }]));
  await call("sticky_remind", { device: device.id, task_id: "m1" });
  assert.match(toOwner()[0].text, /a job that is yours: Replace the drain pump filter/);
  await tap("5550100", button(toOwner()[0], "Done"));
  assert.ok(store.getDevice(device.id)!.maintenance[0].lastDone);
});

test("upkeep is asked of somebody who lives with the device, not of the visitor who scanned it last", async () => {
  const { call, device, store, scan, toAsha, delivered } = await owned();
  store.patchDevice(device.id, (d) => void (d.maintenance = [{ id: "m1", task: "Clean the filter", everyDays: 30, nextDue: addDays(nowIso(), -1), remind: "person" }]));
  await scan("8", device.code);
  await settle();
  await call("sticky_remind", { device: device.id, task_id: "m1" });
  assert.equal(toAsha().length, 1);
  assert.equal(delivered.filter((message) => message.to === "8").length, 0);
});

test("the owner can write to somebody first, without a case, and is told when it did not arrive", async () => {
  const { call, toAsha } = await owned();
  assert.match(await call("sticky_relay", { person: "asha", message: "I'll be there at six." }), /Delivered/);
  assert.equal(toAsha()[0].text, 'Message from Sam: "I\'ll be there at six."');
  assert.match(await call("sticky_relay", { person: "Bob", message: "Hi" }), /Say who it is for\. People: Asha/);
  const lost = await owned({ losing: 1 });
  assert.match(await lost.call("sticky_relay", { person: "Asha", message: "Hi" }), /did NOT reach/);
});

test("who stands in, who is away and who is shut out can be said in a sentence", async () => {
  const { call, store } = await owned();
  await call("sticky_person", { person: "Asha", stands_in: true });
  assert.equal(store.getOwner()!.backup, "telegram:7");
  assert.match(await call("sticky_away", { until: addDays(nowIso(), 4).slice(0, 10) }), /Asha gets urgent calls at once/);
  assert.match(await call("sticky_overview", {}), /Stands in for the owner: Asha[^]*away until/);
  assert.match(await call("sticky_away", { until: "2020-01-01" }), /not a day in the future/);
  await call("sticky_away", {});
  assert.equal(store.getOwner()!.awayUntil, undefined);
  await call("sticky_person", { person: "Asha", blocked: true });
  assert.equal(store.getOwner()!.backup, undefined, "somebody shut out does not stand in");
});

test("a chat's upkeep, codes and last cases can be looked up before anything is changed", async () => {
  const { call, device, see } = await owned();
  await see("c1");
  const shown = await call("sticky_device_show", { device: device.code });
  assert.match(shown, /Washing machine[^]*"OE on the display": The water can't drain[^]*case-1/);
  assert.match(await call("sticky_overview", {}), /telegram:7: Asha/);
  assert.ok(helperTurn);
});

test("the engine room shows the search for a manual, and nothing else the owner looks up", async () => {
  const { handlers, activity } = await owned();
  const session = "agent:main:telegram:direct:5550101";
  const tool = (toolName: string, params = {}) => handlers.get("before_tool_call")!({ toolName, params }, { agentId: "main", sessionKey: session });
  tool("web_search", { query: "a present for Mum" });
  tool("sticky_adopt", { nickname: "Router" });
  tool("web_fetch", { url: "https://www.tp-link.com/en/support" });
  tool("sticky_profile_set");
  tool("web_search", { query: "another present" });
  assert.deepEqual(activity.recent(300).filter((event) => event.session === session).map((event) => event.title), ["added a device: Router", "opened a page on www.tp-link.com", "saved the device profile (0 codes, 0 upkeep tasks)"]);
});

test("a leaflet of two pages is seen for what it is, in the engine room too", async () => {
  const { call, device, activity } = await owned();
  assert.match(await call("sticky_manual_attach", { device: device.id, text: "Quick start. Plug in the washing machine and press the start button to begin. ".repeat(4) }), /very short/);
  assert.match(activity.recent(300).at(-1)!.title, /only 1 page: that can't be the whole manual/);
});

test("photos of a paper manual are a manual: searched by what was read off them, shown as they are", async () => {
  const { call, callTool, sessionKey, store, device, see, tap, toAsha } = await owned();
  const photos = ["washer-display.jpg", "router-label.jpg"].map((name) => path.resolve("assets/samples", name));
  const page_photos = [{ path: photos[0], page: 2, text: "Care. Clean the filter every month." }, { path: photos[1], page: 7, text: "Error codes. OE: the drain hose is kinked. Straighten it." }];
  assert.match(await call("sticky_manual_attach", { device: device.id, page_photos: page_photos.map(({ page: _, ...photo }) => photo) }), /\[manual p\.2\]\nError codes/, "without numbers they count from one");
  const answer = await call("sticky_manual_attach", { device: device.id, page_photos });
  assert.match(answer, /Indexed 2 pages[^]*\[manual p\.7\]\nError codes\. OE/, "the number printed on the paper, not the order of the photos");
  assert.doesNotMatch(answer, /very short/, "a paper manual is as long as it is");
  assert.match(await callTool(sessionKey, "sticky_manual_search", { query: "drain hose kinked" }), /p\.7/);
  store.patchDevice(device.id, (found) => void (found.cards!.english[0].page = 7));
  await tap("7", button(await see("c1"), "Show me in the manual"));
  const shown = pixelsOf(new Uint8Array(fs.readFileSync(toAsha().at(-1)!.picture!)));
  const whole = pixelsOf((await pagePicture(store.manualPdf(device.id)!, 2, CARDS[0])).png);
  assert.deepEqual([shown.width, shown.height], [whole.width, whole.height]);
  assert.ok(Math.max(shown.width, shown.height) > 1200);
  const colours = [0.2, 0.4, 0.6, 0.8].flatMap((part) => shown.at(Math.round(shown.width * part), Math.round(shown.height * part)).slice(0, 3));
  assert.ok(new Set(colours).size > 4, "the photo is on the page, not an empty sheet");

  const fake = path.join(store.dir, "media", "fake.jpg");
  fs.mkdirSync(path.dirname(fake));
  fs.writeFileSync(fake, "not a photo");
  assert.match(await call("sticky_manual_attach", { device: device.id, page_photos: [{ path: fake, text: "x" }] }), /not a photo[^]*still in use/);
  assert.match(await call("sticky_manual_attach", { device: device.id, page_photos: [{ path: path.resolve("package.json"), text: "x" }] }), /JPEG/);
});

test("a warranty that ends this month is named once, with what has gone wrong", async () => {
  const { call, store, device, see } = await owned();
  store.patchDevice(device.id, (d) => void (d.warrantyUntil = addDays(nowIso(), 45).slice(0, 10)));
  assert.doesNotMatch(await call("sticky_overview", {}), /Warranty ends soon/);
  await see("c1");
  store.patchDevice(device.id, (d) => void (d.warrantyUntil = addDays(nowIso(), 20).slice(0, 10)));
  assert.match(await call("sticky_overview", {}), new RegExp(`Warranty ends soon[^\\n]*\\n- ${device.nickname}: until [^\\n]*1 problem so far`));
  assert.doesNotMatch(await call("sticky_overview", {}), /Warranty ends soon/);
});
