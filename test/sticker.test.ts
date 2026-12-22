/** The sticker as a picture, on its way from the plugin to the owner's phone. */
import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { inflateSync } from "node:zlib";
import jsqr from "jsqr";
import { isQuiet } from "../src/notify.ts";
import { TelegramSim } from "../src/sim.ts";
import { stickerPng } from "../src/sticker-image.ts";
import { scanned } from "./rig.ts";

/** Reads what a phone's camera would read from it. */
function read(png: Buffer): string | undefined {
  const chunks: Record<string, Buffer> = {};
  for (let at = 8; at < png.length; at += 12 + png.readUInt32BE(at)) chunks[png.toString("latin1", at + 4, at + 8)] = png.subarray(at + 8, at + 8 + png.readUInt32BE(at));
  const [width, height, rows] = [chunks.IHDR.readUInt32BE(0), chunks.IHDR.readUInt32BE(4), inflateSync(chunks.IDAT)];
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) pixels.set([...chunks.PLTE.subarray(rows[y * (width + 1) + x + 1] * 3).subarray(0, 3), 255], (y * width + x) * 4);
  return (((jsqr as any).default ?? jsqr) as typeof jsqr)(pixels, width, height)?.data;
}

test("a phone reads the sticker's code, whatever the language, the device or the length of its name", () => {
  const link = "https://t.me/a_rather_long_family_bot?start=WSH-TSG3K3";
  for (const [nickname, kind, language] of [["AC", "ac", "english"], ["Washing machine in the utility room next to the stairs", "washer", "arabic"], ["洗衣机", "toaster", "klingon"]]) assert.equal(read(stickerPng({ code: "WSH-TSG3K3", nickname, kind, language }, link)), link);
});

test("the owner gets the sticker as a picture when the device is ready, and again only when asked or when it changed", async () => {
  const { callTool, delivered, device, store } = await scanned({ settings: { telegramBot: "family_bot" } });
  const call = (name: string, params: object) => callTool("agent:main:telegram:direct:5550100", name, { device: device.id, ...params });
  const oldLink = `https://t.me/family_bot?start=${device.code}`;
  const pictures = () => delivered.filter((message) => message.picture);
  assert.match(await call("sticky_profile_set", { summary: "A washer." }), /in the owner's chat now/);
  assert.equal(read(fs.readFileSync(pictures()[0].picture!)), oldLink);
  await call("sticky_profile_set", { summary: "A washing machine." });
  assert.equal(pictures().length, 1);
  await call("sticky_device_edit", { new_code: true });
  const newLink = read(fs.readFileSync(pictures()[1].picture!));
  assert.equal(newLink, `https://t.me/family_bot?start=${store.getDevice(device.id)!.code}`);
  assert.notEqual(newLink, oldLink);
  await call("sticky_sticker", {});
  assert.equal(pictures().length, 3);
});

test("no picture is sent of a sticker that would open nothing", async () => {
  const { callTool, delivered, device } = await scanned();
  assert.match(await callTool("agent:main:telegram:direct:5550100", "sticky_sticker", { device: device.id }), /would open nothing/);
  assert.ok(!delivered.some((message) => message.picture));
});

test("at night only what can't wait makes a sound", async () => {
  const at = (time: string) => new Date(`2026-12-22T${time}:00`);
  assert.deepEqual(["21:59", "22:00", "03:00", "07:59", "08:00"].map((time) => isQuiet("22:00-08:00", at(time))), [false, true, true, true, false]);
  assert.deepEqual([isQuiet("13-15", at("14:00")), isQuiet("off", at("03:00"))], [true, false]);
  const { notifier, delivered } = await scanned({ settings: { quietHours: "0:00-24:00" } });
  delivered.length = 0;
  for (const text of ["✅ Sticky: solved.", "🔴 Sticky: Mum needs you now."]) await notifier.tellOwner(text);
  assert.deepEqual(delivered.map((message) => message.silent), [true, undefined]);
});

test("a picture the bot sends shows on the sandbox phone", async () => {
  const sim = new TelegramSim({ fresh: true });
  const png = stickerPng({ code: "AC-1", nickname: "AC", kind: "ac" }, "x");
  const body = Buffer.concat([Buffer.from('--b\r\nContent-Disposition: form-data; name="chat_id"\r\n\r\n5550100\r\n--b\r\nContent-Disposition: form-data; name="caption"\r\n\r\nYour sticker\r\n--b\r\nContent-Disposition: form-data; name="p1"; filename="s.png"\r\nContent-Type: application/octet-stream\r\n\r\n'), png, Buffer.from("\r\n--b--\r\n")]);
  const req: any = (async function* () {})();
  Object.assign(req, { method: "POST", url: "/sticky/sim/botT/sendPhoto", headers: { "content-type": "multipart/form-data; boundary=b" }, on: (name: string, run: (chunk?: Buffer) => void) => (name === "data" ? run(body) : name === "end" ? setImmediate(run) : undefined) });
  await sim.handleBotApi(req, { setHeader() {}, end() {} }, "/botT/sendPhoto", "T");
  const [message] = sim.snapshot().chats[0].messages;
  assert.equal(message.text, "Your sticker");
  assert.deepEqual(sim.fileById(message.photo!)?.bytes, png);
});
