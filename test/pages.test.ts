/** The dashboard, the sticker sheet, and who may open them. */
import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { isLocal } from "../src/http.ts";
import { dashboardHtml, sheetHtml } from "../src/pages.ts";
import { addDays, nowIso } from "../src/store.ts";
import { ENGLISH } from "../src/words.ts";
import { scanned, SETTINGS } from "./rig.ts";

const live = { ...SETTINGS, telegramBot: "nani_home_bot" };
const request = (headers: object, remoteAddress = "127.0.0.1") => ({ headers: { host: "127.0.0.1:18789", ...headers }, socket: { remoteAddress } });

test("the pages open on this machine only, not through a tunnel and not for a web page with a name of its own", () => {
  assert.equal(isLocal(request({})), true);
  assert.equal(isLocal(request({ host: "localhost:18789" })), true);
  assert.equal(isLocal(request({}, "192.168.1.20")), false);
  assert.equal(isLocal(request({ "x-forwarded-for": "203.0.113.9" })), false);
  assert.equal(isLocal(request({ "cf-connecting-ip": "203.0.113.9" })), false);
  assert.equal(isLocal(request({ host: "evil.example" })), false);
});

test("stickers that would open nothing are not offered for printing", async () => {
  const { store } = await scanned();
  assert.match(sheetHtml(store.listDevices(), SETTINGS), /Do not print these yet[^]*--telegram-bot/);
  assert.doesNotMatch(sheetHtml(store.listDevices(), live), /Do not print these yet/);
  assert.match(dashboardHtml(store, SETTINGS), /The stickers open nothing yet/);
});

test("one sticker can be printed again, twice, on a sheet that was used before", async () => {
  const { store, device } = await scanned();
  store.addDevice({ nickname: "Printer", kind: "printer" });
  const html = sheetHtml(store.listDevices(), live, { only: device.code, copies: "2", skip: "4", paper: "letter" });
  assert.equal(html.match(/<article class="sticker"/g)?.length, 2);
  assert.match(html, /<div class="sheet">(?:<i class="slot"><\/i>\s*){4}<article/);
  assert.equal(html.match(/class="slot"/g)?.length, 9 - 2);
  assert.match(html, /size: letter/);
  assert.equal(sheetHtml(store.listDevices(), live, { copies: "6" }).match(/class="paper"/g)?.length, 2, "twelve stickers need a second page");
  assert.match(sheetHtml(store.listDevices(), live, { only: "none" }), /Nothing chosen/);
});

test("a sticker speaks the language of whoever it is for, and the router's says how to scan without internet", async () => {
  const { store, device } = await scanned();
  store.patchDevice(device.id, (d) => void (d.language = "spanish"));
  store.addDevice({ nickname: "Router", kind: "router" });
  const html = sheetHtml(store.listDevices(), live, { wordsOf: (one) => (one.language === "spanish" ? { ...ENGLISH, stickerTitle: "¿Falla algo? Escanéame primero." } : ENGLISH) });
  assert.match(html, /¿Falla algo\?<br>Escanéame primero\./);
  assert.match(html, /Turn off Wi-Fi on your phone, then scan/);
});

test("the dashboard leads with what did not work", async () => {
  const { store, see } = await scanned({ losing: 1, retryMs: [60_000] });
  await see("c3");
  store.update((db) => void (db.checksMissed = 3));
  const html = dashboardHtml(store, live);
  assert.match(html, /1 alert has not reached you/);
  assert.match(html, /The safety check does not answer/);
  assert.match(html, /The alert did not reach your chat\. Asha was told to call you/);
});

test("each ready answer links to the page of the manual it comes from", async () => {
  const { store, device } = await scanned();
  store.patchDevice(device.id, (d) => void Object.assign(d, { manual: { url: "https://maker.example/washer.pdf", title: "Owner's manual", pages: 60, chars: 1, fetchedAt: nowIso(), paged: true }, warrantyUntil: addDays(nowIso(), 30).slice(0, 10) }));
  const html = dashboardHtml(store, live);
  assert.match(html, /href="https:\/\/maker\.example\/washer\.pdf#page=34"[^>]*>page 34</);
  assert.match(html, /Warranty<\/dt><dd>until /);
  store.patchDevice(device.id, (d) => void (d.manual!.url = "javascript:alert(1)"));
  assert.doesNotMatch(dashboardHtml(store, live), /javascript:/);
  store.patchDevice(device.id, (d) => void (d.manual!.paged = false));
  assert.match(dashboardHtml(store, live), />part 34</);
});

test("the dashboard lists every phone that has a sticker, and what anybody wrote is only text there", async () => {
  const { store, scan, device } = await scanned();
  await scan("8", device.code);
  store.setPersonName("telegram:8", "Tara");
  store.update((db) => void (db.people["telegram:8"].blocked = true));
  store.upsertCase(store.getBinding("agent:helper:telegram:direct:7")!, (c) => void (c.problem = "<img src=x onerror=alert(1)>"));
  const html = dashboardHtml(store, live);
  assert.match(html, /Asha[^]*Shut out[^]*Tara|Shut out[^]*Tara[^]*Asha/);
  assert.doesNotMatch(html, /<img src=x/);
});

test("a card to give with the stickers: one for each person, in their language, about their own things", async () => {
  const { store, device } = await scanned();
  store.patchDevice(device.id, (d) => void Object.assign(d, { forPerson: "Grandma", language: "spanish" }));
  store.addDevice({ nickname: "Router <b>", kind: "router", forPerson: "Dad" } as any);
  const words = JSON.parse(fs.readFileSync("assets/words.json", "utf8"));
  const html = sheetHtml(store.listDevices(), { ...live, ownerPhone: "+44 7700 900123" }, { card: "1", paper: "letter", wordsOf: (one) => words[one.language ?? ""] ?? ENGLISH });
  assert.match(html, /2 cards to give with the stickers/);
  const [grandma, dad] = html.split('<main class="paper fold letter">').slice(1);
  assert.match(grandma, /Para Grandma[^]*De parte de Sam/);
  assert.match(grandma, /Nunca pide contraseñas/);
  assert.ok(grandma.includes(device.nickname) && !dad.includes(device.nickname), "only their own things");
  assert.match(dad, /Router &lt;b&gt;[^]*For Dad/);
  assert.match(html, /☎ \+44 7700 900123/);
  assert.doesNotMatch(sheetHtml(store.listDevices(), live), /paper fold/, "the stickers stay as they were");
});
