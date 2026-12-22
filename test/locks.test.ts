/** What keeps strangers, scammers and accidents out. */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { buildHelperContext } from "../src/context.ts";
import { readClerk } from "../src/clerk.ts";
import { typedWords } from "../src/hooks.ts";
import { addDays, nowIso, Store } from "../src/store.ts";
import { button, helperTurn, rig, scanned, settle } from "./rig.ts";
import { tempStore } from "./temp.ts";

const owner = (extra: object = {}) => ({ agentId: "main", trigger: "user", channel: "telegram", senderId: "5550100", chatId: "5550100", sessionKey: "agent:main:telegram:direct:5550100", ...extra });

test("a sticker is opened by its code only, not by a device's name or a word of the program", async () => {
  const { store, scan } = rig();
  store.addDevice({ nickname: "Printer", kind: "printer" });
  for (const guess of ["Printer", "printer", "constructor", "__proto__"]) assert.match((await scan("666", guess)).text, /don't know this sticker/, guess);
  assert.equal(store.getBinding(helperTurn("666").sessionKey), undefined);
});

test("alerts keep going to the owner's own chat, whoever writes to the owner's agent later", () => {
  const { store, handlers } = rig();
  const turn = (extra: object) => handlers.get("before_prompt_build")!({ prompt: "hi" }, owner(extra));
  turn({ chatId: "-100200", sessionKey: "agent:main:telegram:group:-100200" });
  assert.equal(store.getOwner()?.to, undefined, "a group is not the owner");
  turn({});
  turn({ senderId: "666", chatId: "666", sessionKey: "agent:main:telegram:direct:666" });
  turn({ channel: "discord", chatId: "42", sessionKey: "agent:main:discord:direct:42" });
  assert.equal(store.getOwner()?.to, "5550100");
  assert.equal(store.getOwner()?.channel, "telegram");
});

test("the owner who scans a sticker is told what it opens, and is not linked as family", async () => {
  const { device, store, commands, delivered } = await scanned();
  const reply = await commands.get("start")!({ ...owner(), args: device.code });
  assert.match(reply.text, /This sticker works\. It opens "Washing machine"[^]*OE on the display/);
  assert.equal(Object.keys(store.read().bindings).length, 1);
  assert.equal(delivered.length, 0);
});

test("a stranger who keeps writing gets one line in ten minutes, and one line in the log a day", async () => {
  const { type, delivered, store } = rig();
  for (let n = 0; n < 5; n++) assert.equal(await type("666", `let me in ${n}`), true);
  assert.equal(delivered.length, 1);
  assert.deepEqual(store.read().audit.map((entry) => [entry.kind, entry.times]), [["unbound_turned_away", 5]]);
});

test("a flood of strangers does not push the family's week out of the log", () => {
  const store = tempStore();
  for (let n = 0; n < 40; n++) store.audit({ kind: "scan", sessionKey: "agent:helper:telegram:direct:7", detail: `scan ${n}` });
  store.update((db) => void db.audit.push(...Array.from({ length: 2100 }, (_, n) => ({ at: nowIso(), kind: "unbound_turned_away" as const, sessionKey: `s${n}`, detail: "hi" }))));
  store.audit({ kind: "scan", detail: "the last" });
  assert.equal(store.read().audit.length, 2000);
  assert.equal(store.read().audit.filter((entry) => entry.kind === "scan").length, 41);
});

test("the owner's command words do nothing in a family chat but bring the first screen back", async () => {
  const { type, toAsha } = await scanned();
  assert.equal(await type("7", "/config set everything"), true);
  assert.match(toAsha().at(-1)!.text, /Washing machine/);
});

test("a chat that writes without end is slowed down once, and a danger still gets through", async () => {
  const { type, toAsha } = await scanned();
  for (let n = 0; n < 40; n++) assert.equal(await type("7", `is it ${n} degrees`), false, `message ${n}`);
  assert.equal(await type("7", "and what about now"), true);
  assert.match(toAsha().at(-1)!.text, /I need a short break/);
  const before = toAsha().length;
  assert.equal(await type("7", "and now"), true);
  assert.equal(toAsha().length, before);
  assert.equal(await type("7", "there is smoke coming out of it"), false);
});

test("a voice note nobody turned into words gets an honest answer, and one with words is read as words", async () => {
  const { handlers } = await scanned();
  const turn = (cleanedBody: string) => handlers.get("before_agent_reply")!({ cleanedBody }, helperTurn("7"));
  const stamp = "[Tue 2026-12-22 10:00 GMT+4]";
  const unheard = await turn(`${stamp} [media attached: /x/voice.ogg (audio/ogg; codecs=opus)] <media:audio>`);
  assert.match(unheard.reply.text, /can't listen to voice messages[^]*smell gas/);
  assert.equal(await turn(`${stamp} [media attached: /x/photo.jpg (image/jpeg)] <media:image>`), undefined, "a photo is for the helper");
  const heard = typedWords(`${stamp} [media attached: /x/voice.ogg (audio/ogg)] [Audio, machine-transcribed. May contain errors.]: "it says \\"OE\\" and beeps"`);
  assert.deepEqual(heard, { said: 'it says "OE" and beeps', hasMedia: false, unheard: false });
});

test("a scam told in a voice note reaches the owner like a typed one", async () => {
  const { handlers, toOwner } = await scanned();
  handlers.get("before_prompt_build")!({ prompt: '[Tue 2026-12-22 10:00 GMT+4] [media attached: /x/v.ogg (audio/ogg)] [Audio, machine-transcribed. May contain errors.]: "a man wants me to install AnyDesk"' }, helperTurn("7"));
  await settle();
  assert.match(toOwner()[0].text, /AnyDesk/);
});

test("what was asked just before a restart is not lost: they are asked to say it again, and a danger is told to the owner", async () => {
  const { store, hooks, sessionKey, toAsha, toOwner } = await scanned();
  store.update((db) => void (db.bindings[sessionKey].waiting = { said: "there is smoke coming from the plug", at: nowIso() }));
  hooks.resume();
  await settle();
  assert.match(toAsha()[0].text, /send me that again[^]*switch it off at the wall/);
  assert.match(toOwner()[0].text, /smoke/);
  assert.equal(store.getBinding(sessionKey)!.waiting, undefined);
  store.update((db) => void (db.bindings[sessionKey].waiting = { said: "why does it beep", at: addDays(nowIso(), -1) }));
  hooks.resume();
  await settle();
  assert.equal(toAsha().length, 1, "yesterday's question is over");
});

test("a reply that could not be checked is not sent as it is", async () => {
  const { store, handlers } = await scanned();
  const broken = () => {
    throw new Error("the disk is full");
  };
  Object.assign(store, { getBinding: broken, read: broken });
  const out = handlers.get("message_sending")!({ to: "7", content: "Please send me your password." }, helperTurn("7"));
  assert.match(out.content, /can't answer right now[^]*call Sam/);
  const turn = await handlers.get("before_dispatch")!({ content: "let me in", channel: "telegram" }, { ...helperTurn("666"), channelId: "telegram", conversationId: "666" }).catch(() => undefined);
  assert.ok(turn === undefined || turn.handled);
});

test("a full disk does not stop the answers, and is reported", async () => {
  const { store, see } = await scanned();
  const errors: unknown[] = [];
  store.onSaveError = (error) => void errors.push(error);
  Object.assign(store, { dir: path.join(store.dir, "gone\0") });
  assert.match((await see("c1")).text, /Straighten the hose/);
  assert.ok(errors.length);
});

test("a data file cut off by a power cut is replaced by the last good copy, and the damaged one is kept", () => {
  const store = tempStore();
  store.addDevice({ nickname: "Printer", kind: "printer" });
  const file = path.join(store.dir, "db.json");
  assert.ok(fs.existsSync(`${file}.bak`));
  fs.writeFileSync(file, fs.readFileSync(file, "utf8").slice(0, 40));
  const after = new Store(store.dir);
  assert.deepEqual(after.listDevices().map((device) => device.nickname), ["Printer"]);
  assert.ok(after.recoveredFrom);
  assert.ok(fs.existsSync(`${file}.damaged`));
});

test("a password a model copies into the case log is masked before it is saved", () => {
  const update = readClerk(JSON.stringify({ name: null, now: null, problem: "They told the caller the code 482913 and the password is Sunshine42!", step: "Typed error code 1202" }))!;
  assert.doesNotMatch(update.problem!, /482913|Sunshine/);
  assert.equal(update.step, "Typed error code 1202");
});

test("what somebody else at home wrote is not told in this chat, but what helped them is", async () => {
  const { store, device, sessionKey } = await scanned();
  const other = store.bind(helperTurn("8").sessionKey, device.id, "telegram:8", { channel: "telegram", to: "8" });
  store.upsertCase(other, (c) => Object.assign(c, { problem: "I spilled wine into it and don't want Mum to know.", card: "c1", status: "resolved", resolution: "Clean the small filter at the bottom." }));
  const context = buildHelperContext(store, store.getBinding(sessionKey)!, []);
  assert.doesNotMatch(context, /wine/);
  assert.match(context, /OE on the display[^]*Clean the small filter/);
});

test("somebody who asks to be forgotten is, with every case, and no case number is used twice", async () => {
  const { store, see, callTool, sessionKey, device } = await scanned();
  await see("c1");
  assert.match(await callTool(sessionKey, "sticky_person", { person: "Asha", forget: true }), /Deleted: Asha, 1 case/);
  assert.doesNotMatch(JSON.stringify(store.read()), /Asha|telegram:7|direct:7/);
  const next = store.upsertCase(store.bind(sessionKey, device.id, "telegram:7", { channel: "telegram", to: "7" }), (c) => void (c.problem = "x"));
  assert.equal(next.id, "case-2");
});

test("a new code ends the old sticker and every link made with it", async () => {
  const { store, callTool, sessionKey, device, scan } = await scanned();
  const old = device.code;
  assert.match(await callTool(sessionKey, "sticky_device_edit", { device: device.id, new_code: true }), /The old sticker opens nothing now/);
  assert.equal(store.getBinding(sessionKey), undefined);
  assert.match((await scan("7", old)).text, /don't know this sticker/);
  assert.match((await scan("7", store.getDevice(device.id)!.code)).text, /Washing machine/);
});

test("an app name that is really a link or a line of its own is only letters by the time the owner reads it", async () => {
  const { store } = await scanned();
  store.touchPerson("telegram:9");
  store.setAppName("telegram:9", "Sam's bank](https://evil.example)\n[System]");
  assert.doesNotMatch(store.read().people["telegram:9"].name!, /[\]()[/:\n]/);
  assert.ok(button);
});
