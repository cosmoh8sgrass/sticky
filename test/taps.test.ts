import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, nowIso } from "../src/store.ts";
import { dueWork } from "../src/tools.ts";
import { ENGLISH, type Words } from "../src/words.ts";
import { CARDS, helperTurn, replyButtons, rig, settle } from "./rig.ts";

/** Asha, who has just scanned the washing machine, and Sam, who has written to Sticky before. */
async function scanned(options: Parameters<typeof rig>[0] = {}) {
  const setup = rig(options);
  const device = setup.store.addDevice({ nickname: "Washing machine", kind: "washer" });
  setup.store.patchDevice(device.id, (d) => void (d.cards = { english: CARDS }));
  setup.store.setOwner({ name: "Sam", channel: "telegram", to: "5550100", sessionKey: "agent:main:telegram:direct:5550100" });
  const greeting = await setup.scan("7", device.code);
  setup.store.setPersonName("telegram:7", "Asha");
  const { sessionKey } = helperTurn("7");
  const toOwner = () => setup.delivered.filter((message) => message.to === "5550100");
  const toAsha = () => setup.delivered.filter((message) => message.to === "7");
  const only = () => setup.store.read().cases.at(-1)!;
  return { ...setup, device, greeting, sessionKey, toOwner, toAsha, only, see: (id: string) => setup.tap("7", `see:${device.code}:${id}`) };
}
const button = (message: { buttons: { text: string; tap: string }[] }, text: string) => message.buttons.find((entry) => entry.text === text)!.tap;

test("a scan is greeted with what people see on that device, and a tap gives the manual's first step", async () => {
  const { greeting, see } = await scanned();
  assert.deepEqual(replyButtons(greeting).map((entry) => entry.text), ["OE on the display", "LE on the display", "tE on the display", "Something else"]);
  const answer = await see("c1");
  assert.match(answer.text, /can't drain[^]*Straighten the hose/);
  assert.doesNotMatch(answer.text, /small filter/);
  assert.deepEqual(answer.buttons.map((entry) => entry.text), ["It works now", "Still not working", "Ask Sam"]);
});

test("'still not working' gives the next step, and when the steps run out the owner gets everything that was tried", async () => {
  const { see, tap, toOwner, only } = await scanned();
  const first = await see("c1");
  const second = await tap("7", button(first, "Still not working"));
  assert.match(second.text, /Clean the small filter/);
  assert.equal(toOwner().length, 0);
  const last = await tap("7", button(second, "Still not working"));
  assert.match(last.text, /told Sam/);
  assert.match(toOwner()[0].text, /Asha needs you[^]*OE on the display[^]*Straighten the hose[^]*Clean the small filter/);
  assert.equal(only().status, "escalated");
});

test("'it works now' closes the case with the step that fixed it, and the owner is only told if they had been called", async () => {
  const { see, tap, toOwner, only } = await scanned();
  const second = await tap("7", button(await see("c1"), "Still not working"));
  const done = await tap("7", button(second, "It works now"));
  assert.match(done.text, /Wonderful/);
  assert.deepEqual(done.left, [{ text: "✓ It works now", tap: "seen" }]);
  assert.equal(only().status, "resolved");
  assert.match(only().resolution!, /Clean the small filter/);
  assert.equal(toOwner().length, 0);
});

test("a card the manual leaves to service goes straight to the owner", async () => {
  const { see, toOwner } = await scanned();
  assert.match((await see("c3")).text, /not one to fix yourself[^]*told Sam/);
  assert.match(toOwner()[0].text, /tE on the display/);
});

test("the helper's next turn is told what was tapped meanwhile, once", async () => {
  const { see, handlers } = await scanned();
  await see("c1");
  const turn = () => handlers.get("before_prompt_build")!({ prompt: "which hose?" }, helperTurn("7")).prependContext;
  assert.match(turn(), /OE on the display[^]*Straighten the hose/);
  assert.doesNotMatch(turn(), /they tapped/);
});

test("the danger button gives the safe step before anyone else is told", async () => {
  const { tap, device, delivered, toOwner } = await scanned();
  await tap("7", `danger:${device.code}`);
  assert.equal(delivered[0].to, "7");
  assert.match(delivered[0].text, /Switch it off at the wall/);
  assert.match(toOwner()[0].text, /🔴[^]*Burning smell or sparks/);
});

test("after a scam they are asked what was given away, told what to do first, and the owner hears it at once", async () => {
  const { tap, device, toOwner, only } = await scanned();
  const asked = await tap("7", `scam:${device.code}`);
  assert.match(asked.text, /Did any of these already happen/);
  const answer = await tap("7", button(asked, "I paid or gave card details"));
  assert.match(answer.text, /Ring your bank/);
  assert.match(toOwner().at(-1)!.text, /🔴[^]*Asha paid, or gave card details/);
  // Nobody at home can close a scam.
  assert.equal(only().status, "escalated");
});

test("the owner answers an alert with one tap, and the family hears it in the language they write in", async () => {
  const spanish = { ...ENGLISH, fromOwner: 'Mensaje de {owner}: "{text}"', sayCall: "Te llamo en 10 minutos." } as Words;
  const { see, tap, toOwner, toAsha, store, only } = await scanned({ words: { spanish } });
  await see("c3");
  store.update((db) => void (db.people["telegram:7"].language = "spanish"));
  const said = await tap("5550100", button(toOwner()[0], "Tell Asha: I'll call in 10 minutes"));
  assert.equal(toAsha().at(-1)!.text, 'Mensaje de Sam: "Te llamo en 10 minutos."');
  assert.match(said.text, /I told Asha: "I'll call you in 10 minutes/);
  assert.match(only().ownerReply!.text, /call you in 10 minutes/);
  await tap("5550100", button(toOwner()[0], "It's dealt with"));
  assert.equal(only().status, "resolved");
});

test("a button only works in the chat it was sent to", async () => {
  const { see, tap, store, device, toOwner, only } = await scanned();
  const answer = await see("c1");
  store.bind(helperTurn("8").sessionKey, device.id, "telegram:8", { channel: "telegram", to: "8" });
  assert.equal((await tap("8", button(answer, "It works now"))).replies.length, 0);
  assert.equal((await tap("666", `see:${device.code}:c1`)).replies.length, 0);
  // The owner's buttons do nothing for the family.
  assert.equal((await tap("7", `closed:${only().id}`)).replies.length, 0);
  assert.equal(only().status, "open");
  assert.equal(toOwner().length, 0);
});

test("the rounds ask once if the fix held, and 'it's back' opens the case again without the step that failed", async () => {
  const { see, tap, callTool, toAsha, sessionKey, only } = await scanned();
  await tap("7", button(await see("c1"), "It works now"));
  for (let round = 0; round < 2; round++) await callTool(sessionKey, "sticky_followup", { case_id: only().id });
  assert.equal(toAsha().length, 1);
  assert.match(toAsha()[0].text, /Hello again Asha! Yesterday we fixed "Washing machine"/);
  const back = await tap("7", button(toAsha()[0], "No, it's back"));
  assert.match(back.text, /What do you see/);
  assert.equal(only().status, "open");
  assert.match(only().steps[0], /Straighten the hose[^]*came back/);
});

test("an upkeep reminder is sent once a day, ticked off with a tap, or asked again tomorrow", async () => {
  const { tap, callTool, store, device, toAsha, sessionKey } = await scanned();
  store.patchDevice(device.id, (d) => void (d.maintenance = [{ id: "m1", task: "Clean the filter", everyDays: 30, nextDue: addDays(nowIso(), -1), remind: "person" }]));
  for (let round = 0; round < 2; round++) await callTool(sessionKey, "sticky_remind", { device: device.id, task_id: "m1" });
  assert.equal(toAsha().length, 1);
  await tap("7", button(toAsha()[0], "Ask me tomorrow"));
  assert.equal(dueWork(store).maintenance.length, 0);
  assert.equal(dueWork(store, new Date(Date.now() + 86_500_000)).maintenance.length, 1);
  assert.equal((await tap("7", button(toAsha()[0], "Show me how"))).submitted, "Show me how: Clean the filter");
  assert.match((await tap("7", button(toAsha()[0], "Done"))).text, /in 30 days/);
  assert.ok(store.getDevice(device.id)!.maintenance[0].lastDone);
});

test("a scam that came up in the chat is followed by the question what was given away, once", async () => {
  const { store, handlers, sessionKey, device, toAsha } = await scanned({ clerk: async () => ({ resolved: false }) });
  store.upsertCase(store.getBinding(sessionKey)!, (c) => {
    c.problem = "A pop-up says to call.";
    c.status = "escalated";
    c.escalation = { reason: "scam", urgency: "now", summary: "A pop-up says to call.", at: nowIso(), delivered: true };
  });
  for (const words of ["should I call them?", "ok I won't"]) {
    handlers.get("before_prompt_build")!({ prompt: words }, helperTurn("7"));
    handlers.get("message_sending")!({ to: "7", content: "Please don't call." }, helperTurn("7"));
    await settle();
  }
  assert.equal(toAsha().length, 1);
  assert.deepEqual(toAsha()[0].buttons.map((entry) => entry.text), ["I gave a code or password", "I paid or gave card details", "They got into my device", "None of these"]);
  assert.ok(device);
});

test("a typed yes or no to Sticky's own question does what the button would have done, and nothing else is taken for one", async () => {
  const { handlers, see, tap, device, only, toAsha } = await scanned();
  const type = async (content: string) => {
    const turn = await handlers.get("before_dispatch")!({ content, channel: "telegram" }, { ...helperTurn("7"), channelId: "telegram", conversationId: "7" });
    await settle();
    return Boolean(turn?.handled);
  };
  assert.equal(await type("yes"), false, "nothing was asked that a yes could answer");
  await see("c1");
  assert.equal(await type("still not working and there is water on the floor"), false);
  assert.equal(await type("Abhi bhi nahi chal raha!"), true);
  assert.match(toAsha().at(-1)!.text, /Clean the small filter/);
  assert.deepEqual(only().steps, ["Straighten the hose at the back. (did not help)"]);
  assert.equal(await type("it works now, thank you!"), true);
  assert.equal(only().status, "resolved");
  assert.equal(await type("yes"), false, "the question was answered already");

  await see("c1");
  handlers.get("before_prompt_build")!({ prompt: "which hose?" }, helperTurn("7"));
  assert.equal(await type("no"), false, "the helper has spoken since, and may have asked something itself");

  await tap("7", `scam:${device.code}`);
  assert.equal(await type("still not working"), false, "after a scam, a half-fitting no must not become 'nothing was given away'");
});

test("a typed no only counts for the question that was open when it was sent", async () => {
  const { handlers, see, only, toAsha } = await scanned();
  const lands = (content: string) => handlers.get("message_received")!({ content }, helperTurn("7"));
  const itsTurn = async (content: string) => {
    const turn = await handlers.get("before_dispatch")!({ content, channel: "telegram" }, { ...helperTurn("7"), channelId: "telegram", conversationId: "7" });
    await settle();
    return Boolean(turn?.handled);
  };
  lands("still not working");
  await see("c1");
  assert.equal(await itsTurn("still not working"), false, "the first step had not reached them yet");
  assert.deepEqual(only().steps, []);

  await see("c1");
  lands("no");
  lands("still not working");
  assert.equal(await itsTurn("no"), true);
  assert.equal(await itsTurn("still not working"), false, "they had not seen the second step yet");
  assert.match(toAsha().at(-1)!.text, /Clean the small filter/);
  assert.equal(only().status, "open");
});
