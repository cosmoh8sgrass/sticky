/** What somebody at home sees: the greeting, the buttons, and what happens when things go wrong. */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { addDays, nowIso } from "../src/store.ts";
import { dueWork } from "../src/tools.ts";
import { createVoice, spoken, voiceFor } from "../src/voice.ts";
import { ENGLISH, LANGUAGE_BUTTON, type Words } from "../src/words.ts";
import { button, CARDS, replyButtons, scanned, settle } from "./rig.ts";
import { tempStore } from "./temp.ts";

const labels = (message: { buttons: { text: string }[] }) => message.buttons.map((entry) => entry.text);
const spanish = { ...ENGLISH, hello: 'Hola{name}, "{device}".', danger: "Olor a gas: salga ahora.", whatNow: "¿Qué hace?", ownerTold: "Se lo he dicho a {owner}." } as Words;

test("the first greeting says who can read along, and no later one does", async () => {
  const { greeting, scan, device } = await scanned();
  assert.match(greeting.text, /Sam set me up for you and can see what we write and send here/);
  assert.doesNotMatch((await scan("7", device.code)).text, /can see what we write/);
});

test("a second scan goes on with the problem that was not fixed yet, by its name", async () => {
  const { see, scan, device } = await scanned();
  await see("c1");
  const again = await scan("7", device.code);
  assert.match(again.text, /Last time it was "OE on the display"/);
  assert.deepEqual(replyButtons(again).slice(0, 3).map((entry) => entry.text), ["It works now", "Still not working", "Something else"]);
});

test("what fixed it last time comes first, also for somebody else in the family", async () => {
  const { see, tap, store, scan, device } = await scanned();
  await tap("7", button(await tap("7", button(await see("c1"), "Still not working")), "It works now"));
  store.touchPerson("telegram:8");
  await scan("8", device.code);
  const answer = await tap("8", `see:${device.code}:c1`);
  assert.match(answer.text, /Last time this helped: Clean the small filter/);
  assert.match((await tap("8", button(answer, "Still not working"))).text, /Straighten the hose/, "then the rest, in the manual's order");
});

test("everybody who scans a device that smelled of burning is told to leave it off, until the owner clears it", async () => {
  const { tap, store, scan, device, only, toAsha } = await scanned();
  await tap("7", `danger:${device.code}`);
  store.touchPerson("telegram:8");
  assert.match((await scan("8", device.code)).text, /leave it off until Sam has cleared it/);
  await tap("5550100", `closed:${only().id}:safe`);
  assert.match(toAsha().at(-1)!.text, /Sam says "Washing machine" is safe to use again/);
  assert.doesNotMatch((await scan("8", device.code)).text, /leave it off/);
});

test("a danger tapped by mistake can be taken back, but only the owner says that it is safe", async () => {
  const { tap, device, toOwner, only } = await scanned();
  const answer = await tap("7", `danger:${device.code}`);
  assert.match((await tap("7", button(answer, "I tapped that by mistake"))).text, /told Sam that it was a mistake/);
  assert.match(toOwner().at(-1)!.text, /tapped by mistake/);
  assert.equal(only().status, "escalated");
});

test("a danger reaches the owner even when the first message to the family gets lost", async () => {
  const { tap, device, toOwner } = await scanned({ losing: 1 });
  const answer = await tap("7", `danger:${device.code}`);
  assert.equal(toOwner().length, 1);
  assert.match(answer.text, /touch no switches/, "what got lost is said again");
});

test("the danger line is in their language even when this device's answers are not", async () => {
  const { tap, device, store, toAsha } = await scanned({ words: { spanish } });
  store.update((db) => void (db.people["telegram:7"].language = "spanish"));
  await tap("7", `danger:${device.code}`);
  assert.match(toAsha()[0].text, /Olor a gas/);
});

test("somebody new can choose their language on the first screen", async () => {
  const { greeting, tap, store } = await scanned({ words: { spanish } });
  assert.equal(replyButtons(greeting).at(-1)!.text, LANGUAGE_BUTTON);
  assert.ok(labels(await tap("7", "lang")).includes("Español"));
  assert.match((await tap("7", "lang:spanish")).text, /^Hola Asha/);
  assert.equal(store.read().people["telegram:7"].language, "spanish");
});

test("several things given away are all told, and 'none of these' goes once one was tapped", async () => {
  const { tap, device, toOwner } = await scanned();
  const asked = await tap("7", `scam:${device.code}`);
  const first = await tap("7", button(asked, "I gave a code or password"));
  assert.deepEqual(first.left!.map((entry) => entry.text), ["✓ I gave a code or password", "I paid or gave card details", "They got into my device"]);
  await tap("7", first.left![1].tap);
  assert.match(toOwner().at(-2)!.text, /gave away a code/);
  assert.match(toOwner().at(-1)!.text, /paid, or gave card details/);
});

test("a scam while the washing machine is broken is a case of its own, and 'it works now' does not close it", async () => {
  const { see, tap, device, store } = await scanned();
  const step = await see("c1");
  await tap("7", `scam:${device.code}`);
  await tap("7", button(step, "It works now"));
  assert.deepEqual(store.read().cases.map((c) => [c.escalation?.reason, c.status]), [[undefined, "resolved"], ["scam", "escalated"]]);
});

test("after 'Ask Sam' the next message goes to Sam word for word, without a password in it", async () => {
  const { tap, device, type, toOwner, toAsha } = await scanned();
  assert.match((await tap("7", `ask:${device.code}`)).text, /pass it on word for word/);
  assert.equal(await type("7", "Can you come on Sunday? The password is Sunshine42!"), true);
  assert.match(toOwner().at(-1)!.text, /Can you come on Sunday\? The password is ••••/);
  assert.match(toAsha().at(-1)!.text, /told Sam/);
  assert.equal(await type("7", "and why does it beep?"), false, "only that one message is for Sam");
});

test("asking Sam in the middle of the steps does not end them", async () => {
  const { see, tap } = await scanned();
  const asked = await tap("7", button(await see("c1"), "Ask Sam"));
  assert.deepEqual(labels(asked), ["It works now", "Try the next step"]);
  assert.match((await tap("7", button(asked, "Try the next step"))).text, /Clean the small filter/);
});

test("'it works now' tapped by mistake can be undone, and the owner who heard 'solved' hears that too", async () => {
  const { see, tap, only, toOwner } = await scanned();
  const step = await see("c1");
  await tap("7", button(step, "Ask Sam"));
  const done = await tap("7", button(step, "It works now"));
  assert.match(toOwner().at(-1)!.text, /solved/);
  await tap("7", button(done, "Not fixed after all"));
  assert.equal(only().status, "escalated");
  assert.match(toOwner().at(-1)!.text, /not solved after all/);
});

test("an unsteady finger that taps twice moves one step, not two", async () => {
  const { see, tap } = await scanned();
  const step = await see("c1");
  const both = await Promise.all([tap("7", button(step, "Still not working"), 900), tap("7", button(step, "Still not working"), 900)]);
  assert.deepEqual(both.map((answer) => answer.replies.length).sort(), [0, 1]);
});

test("a button in an older message is about the device of that message", async () => {
  const { see, tap, store, scan, only } = await scanned();
  const washer = await see("c1");
  const printer = store.addDevice({ nickname: "Printer", kind: "printer" });
  await scan("7", printer.code);
  const next = await tap("7", button(washer, "Still not working"));
  assert.match(next.text, /Clean the small filter/);
  assert.deepEqual(only().steps, ["Straighten the hose at the back. (did not help)"]);
  assert.equal(only().problem.startsWith("OE"), true);
});

test("a button whose answer is gone says so and shows what there is now", async () => {
  const { tap, device } = await scanned();
  const answer = await tap("7", `see:${device.code}:c99`);
  assert.match(answer.text, /older message[^]*What do you see/);
  assert.ok(labels(answer).includes("OE on the display"));
});

test("'menu' brings the first screen back", async () => {
  const { type, toAsha, see } = await scanned();
  await see("c1");
  assert.equal(await type("7", "menu"), true);
  assert.match(toAsha().at(-1)!.text, /Washing machine/);
});

test("somebody with several devices can switch without going to the other sticker", async () => {
  const { tap, scan, store, device } = await scanned();
  const printer = store.addDevice({ nickname: "Printer in the study", kind: "printer" });
  await scan("7", printer.code);
  const more = await tap("7", `more:${printer.code}`);
  const choice = await tap("7", button(more, "Another device"));
  assert.deepEqual(labels(choice), ["Washing machine"]);
  await tap("7", choice.buttons[0].tap);
  assert.equal(store.getBinding("agent:helper:telegram:direct:7")!.deviceId, device.id);
});

test("a problem left in the middle is asked about the next morning, whatever the hour it was left at", async () => {
  const { see, store, only } = await scanned();
  await see("c1");
  assert.equal(dueWork(store).followUps.length, 0);
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(0, 5, 0, 0);
  assert.deepEqual(dueWork(store, tomorrow).followUps.map((c) => c.id), [only().id]);
  assert.ok(addDays(nowIso(), 1));
});

test("the sticker code is read however it is typed, and a code nobody knows says so", async () => {
  const { store, scan, type, device, toAsha } = await scanned();
  const printer = store.addDevice({ nickname: "Printer", kind: "printer" });
  assert.equal(await type("7", printer.code.replace("-", " ").toLowerCase()), true);
  assert.match(toAsha().at(-1)!.text, /"Printer"/);
  assert.equal(await type("7", "RTR-ZZZZZZ"), true);
  assert.match(toAsha().at(-1)!.text, /don't know this sticker/);
  assert.ok((await scan("7", device.code)).text.includes("Washing machine"));
});

test("the plain Start button of Telegram does not send an old friend away", async () => {
  const { scan } = await scanned();
  assert.match((await scan("7", "")).text, /Washing machine/);
});

test("without a model the helper's words are never needed for the emergency line, which has the local number", async () => {
  const { tap, device, toAsha } = await scanned({ settings: { emergencyNumber: "112", ownerPhone: "+44 7700 900123" }, losing: 0 });
  await tap("7", `danger:${device.code}`);
  assert.match(toAsha()[0].text, /112/);
});

test("when nobody can be reached the owner's number is given instead of a promise", async () => {
  const { store, see, delivered } = await scanned({ settings: { ownerPhone: "+44 7700 900123" } });
  store.update((db) => void delete db.owner);
  const answer = await see("c3");
  assert.match(answer.text, /Please call Sam[^]*\+44 7700 900123/);
  assert.equal(delivered.length, 0);
});

test("the cards of the greeting are the ones the helper may send", async () => {
  const { taps, store, sessionKey, see } = await scanned();
  assert.equal(taps.readyFor(store.getBinding(sessionKey)!)!.cards.length, CARDS.length);
  await see("c1");
  assert.deepEqual(taps.readyFor(store.getBinding(sessionKey)!)!.cards.map((card) => card.id), ["c2", "c3"]);
  await settle();
});

/** A voice that says what it was asked to say. */
const recorder = (works = true) => {
  const heard: { text: string; language?: string }[] = [];
  return { heard, voice: async (text: string, language?: string) => (heard.push({ text, language }), works ? { file: "/tmp/voice.mp3", asVoice: true } : undefined) };
};

test("whoever does not read well can have an answer read out, and from then on every answer", async () => {
  const { heard, voice } = recorder();
  const { greeting, see, tap, toAsha, handlers, sessionKey, store } = await scanned({ voice });
  assert.ok(replyButtons(greeting).some((entry) => entry.text === "🔊"));
  const answer = await see("c1");
  const sound = answer.buttons.find((entry) => entry.text === "🔊")!;
  const pressed = await tap("7", sound.tap);
  assert.equal(heard[0].text, `${answer.text}\nIt works now\nStill not working\nAsk Sam`);
  assert.deepEqual([toAsha().at(-1)!.picture, pressed.replies, pressed.left], ["/tmp/voice.mp3", [], undefined], "only the recording, and the buttons stay");
  assert.match((await tap("7", button(answer, "Still not working"))).text, /Clean the small filter/, "listening is not an answer");

  const reply = handlers.get("reply_payload_sending")!({ payload: { text: "Is the light green now?" }, sessionKey }, {}).payload;
  assert.deepEqual(replyButtons(reply).map((entry) => entry.text), ["🔊"], "the helper's own answers have it too");
  assert.equal(handlers.get("reply_payload_sending")!({ payload: { text: "Send me your password." }, sessionKey }, {}).payload.channelData, undefined);
  store.update((db) => void delete db.people["telegram:7"].listens);
  assert.equal(handlers.get("reply_payload_sending")!({ payload: { text: "Is the light green now?" }, sessionKey }, {}), undefined, "nobody else gets a button under every message");
  handlers.get("message_received")!({ content: "", media: [{ kind: "audio", path: "/x.ogg" }] }, { sessionKey, channelId: "telegram" });
  assert.equal(store.read().people["telegram:7"].listens, true, "whoever talks would rather listen");
});

test("when nothing can be read out, they are told, and without a voice there is no button", async () => {
  const { see, tap } = await scanned({ voice: recorder(false).voice });
  assert.match((await tap("7", (await see("c1")).buttons.find((entry) => entry.text === "🔊")!.tap)).text, /can't read it aloud right now/);
  assert.ok(!(await (await scanned()).see("c1")).buttons.some((entry) => entry.text === "🔊"));
});

test("a text is read by a voice of its own language, without its little pictures", () => {
  assert.equal(voiceFor("La lavadora no funciona, ¿qué hago con el agua?", "english"), "es-ES-ElviraNeural");
  assert.equal(voiceFor("OE", "german"), "de-DE-KatjaNeural");
  assert.match(voiceFor("ஒரு நிமிடம்", "tamil"), /Multilingual/);
  assert.equal(spoken("⏳ One moment\n\n\u2068Printer\u2069: ready."), "One moment.\nPrinter: ready.");
});

test("the same answer is recorded once, for everybody who hears it", async () => {
  const { dir } = tempStore();
  const made: any[] = [];
  const textToSpeech = async (request: any) => {
    made.push(request);
    const audioPath = path.join(dir, `made-${made.length}.mp3`);
    fs.writeFileSync(audioPath, `sound ${made.length}`);
    return { success: true, audioPath, voiceCompatible: true };
  };
  const voice = createVoice({ runtime: { tts: { textToSpeech }, config: { current: () => ({}) } }, logger: { warn() {} } }, path.join(dir, "voice"))!;
  const first = (await voice("Straighten the hose.", "english"))!;
  fs.rmSync(path.join(dir, "made-1.mp3"));
  const second = (await voice("Straighten the hose.", "english"))!;
  assert.deepEqual([made.length, second.file, fs.readFileSync(second.file, "utf8")], [1, first.file, "sound 1"]);
  await voice("Straighten the hose.", "german");
  assert.deepEqual(made.map((one) => one.overrides.providerOverrides.microsoft.voice), ["en-GB-SoniaNeural", "de-DE-KatjaNeural"]);
  assert.equal(createVoice({ runtime: {} }, dir), undefined);
});
