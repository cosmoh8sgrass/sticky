import assert from "node:assert/strict";
import { test } from "node:test";
import { applyClerk, clerkTurn, readClerk } from "../src/clerk.ts";
import { tempStore } from "./temp.ts";

function chat() {
  const store = tempStore();
  const device = store.addDevice({ nickname: "Printer", kind: "printer" });
  store.touchPerson("telegram:9");
  const binding = store.bind("agent:helper:telegram:direct:9", device.id, "telegram:9", { channel: "telegram", to: "9" });
  return { store, device, binding };
}

test("a problem, a step and a fix build up one case that is closed and followed up", () => {
  const { store, binding } = chat();
  applyClerk(store, binding, { name: "Asha", problem: "Nothing prints.", resolved: false });
  applyClerk(store, binding, { step: "Pulled out the paper: still blinking", resolved: false });
  applyClerk(store, binding, { resolved: true, resolution: "Remove the jam, then press the paper button." });
  const [only, ...rest] = store.read().cases;
  assert.equal(rest.length, 0);
  assert.equal(only.status, "resolved");
  assert.deepEqual(only.steps, ["Pulled out the paper: still blinking"]);
  assert.match(only.resolution!, /paper button/);
  assert.ok(only.followUpAt);
});

test("a scam is not closed because the person says all is well", () => {
  const { store, binding } = chat();
  store.upsertCase(binding, (c) => {
    c.problem = "A caller wants remote access.";
    c.status = "escalated";
    c.escalation = { reason: "scam", urgency: "now", summary: "A caller wants remote access.", at: new Date().toISOString(), delivered: true };
  });
  const { closed } = applyClerk(store, binding, { step: "Hung up", resolved: true, resolution: "They hung up." });
  assert.equal(closed, undefined);
  assert.equal(store.read().cases[0].status, "escalated");
  // Another problem in the same chat is its own case and closes normally.
  applyClerk(store, binding, { otherProblem: "Nothing prints.", resolved: false });
  assert.equal(applyClerk(store, binding, { resolved: true, resolution: "Turned it on." }).closed?.problem, "Nothing prints.");
});

test("a second, different problem opens its own case instead of overwriting the first", () => {
  const { store, binding } = chat();
  applyClerk(store, binding, { problem: "Nothing prints.", resolved: false });
  applyClerk(store, binding, { otherProblem: "Wants to scan to a phone.", resolved: false });
  assert.deepEqual(store.read().cases.map((c) => c.problem), ["Nothing prints.", "Wants to scan to a phone."]);
});

test("saying that it works now closes the open case, even when the note describes the problem again", () => {
  const { store, binding } = chat();
  applyClerk(store, binding, { problem: "The paper light keeps flashing and nothing prints.", resolved: false });
  applyClerk(store, binding, { problem: "Paper light flashing after a jam.", resolved: true, resolution: "Press the copy button once." });
  assert.deepEqual(store.read().cases.map((c) => [c.problem, c.status]), [["The paper light keeps flashing and nothing prints.", "resolved"]]);
});

test("the same problem in other words does not open a second case", () => {
  const { store, binding } = chat();
  applyClerk(store, binding, { problem: "The paper light on the printer keeps flashing and nothing prints.", resolved: false });
  applyClerk(store, binding, { problem: "Printer paper light is flashing after a stuck sheet was removed.", step: "Pulled out a sheet; the light still flashes", resolved: false });
  const [only, ...rest] = store.read().cases;
  assert.equal(rest.length, 0);
  assert.equal(only.steps.length, 1);
  assert.match(only.problem, /nothing prints/);
});

test("small talk opens no case, and a known name is not replaced", () => {
  const { store, binding } = chat();
  store.setPersonName("telegram:9", "Asha");
  assert.deepEqual(applyClerk(store, binding, { name: "Asha", step: "Said thanks", resolved: true }).lines, []);
  assert.equal(store.read().cases.length, 0);
  assert.equal(store.read().people["telegram:9"].name, "Asha");
});

test("someone else on her phone is named to the owner together with whose phone it is, for a few hours", () => {
  const { store, binding } = chat();
  store.setPersonName("telegram:9", "Asha");
  applyClerk(store, binding, { name: "Ravi", resolved: false });
  assert.equal(store.speaker("telegram:9"), "Ravi");
  assert.equal(store.speakerForOwner("telegram:9"), "Ravi (on Asha's phone)");
  store.update((db) => (db.people["telegram:9"].speaking!.at = new Date(Date.now() - 7 * 3_600_000).toISOString()));
  assert.equal(store.speakerForOwner("telegram:9"), "Asha");
});

test("one message in another language does not change theirs, two do", () => {
  const { store, binding } = chat();
  const after = (language: string) => {
    applyClerk(store, binding, { language, resolved: false });
    return store.read().people["telegram:9"].language;
  };
  assert.deepEqual(["hindi", "english", "hindi", "english", "english"].map(after), ["hindi", "hindi", "hindi", "hindi", "english"]);
});

test("only upkeep they were reminded of lately can be ticked off", () => {
  const { store, device, binding } = chat();
  store.patchDevice(device.id, (d) => {
    d.maintenance.push(
      { id: "m1", task: "Clean the glass", everyDays: 30, nextDue: "2026-01-01T00:00:00.000Z", remind: "person", lastRemindedAt: new Date().toISOString() },
      { id: "m2", task: "Replace the pad", everyDays: 30, nextDue: "2026-01-01T00:00:00.000Z", remind: "person" },
    );
  });
  assert.deepEqual(clerkTurn(store, binding, { said: "done", reply: "Great!" }).upkeep, [{ id: "m1", task: "Clean the glass" }]);
  applyClerk(store, binding, { resolved: false, upkeepDone: "m1" });
  assert.ok(store.getDevice(device.id)!.maintenance[0].lastDone);
});

const noted = (fields: object) => readClerk(JSON.stringify({ now: null, question_done: false, named: false, asked: null, ...fields }))!;

test("a fix nobody explained is logged as unknown, not as the model's guess", () => {
  const { store, binding } = chat();
  applyClerk(store, binding, noted({ problem: "Orange light on the router." }));
  const guess = "Pressed the small Reset button.";
  const { closed } = applyClerk(store, binding, noted({ now: "works", told_not_to: "Don't press the small Reset button.", asked: "Is the light orange?", step: guess, resolution: guess }));
  assert.equal(closed?.status, "resolved");
  assert.deepEqual(closed?.steps, []);
  assert.match(closed!.resolution!, /not known/);
});

test("what they did is kept when they say it, when the helper had asked for it, or when nothing was forbidden", () => {
  for (const known of [{ named: true }, { asked: "Straighten the hose." }, { told_not_to: null }]) {
    const { store, binding } = chat();
    applyClerk(store, binding, noted({ problem: "Shows OE." }));
    assert.equal(applyClerk(store, binding, noted({ now: "works", told_not_to: "open the door", resolution: "Straightened the hose.", ...known })).closed?.resolution, "Straightened the hose.");
  }
});

test("'it works now' closes the case even when the model leaves the resolution out", () => {
  const { store, binding } = chat();
  applyClerk(store, binding, noted({ problem: "Shows OE." }));
  assert.equal(applyClerk(store, binding, noted({ now: "works", asked: "straighten the hose", step: "Straightened the hose; it runs." })).closed?.status, "resolved");
});

test("an answer that is not the expected object changes nothing", () => {
  assert.equal(readClerk("Sure, logged!"), undefined);
  assert.equal(readClerk('{"note":"hi"}'), undefined);
  assert.deepEqual(readClerk('```json\n{"name":"null","problem":"  Leaks  water ","step":null,"now":"yes"}\n```'), {
    name: undefined, language: undefined, problem: "Leaks water", otherProblem: undefined, step: undefined, resolved: false, resolution: undefined, unexplained: false, upkeepDone: undefined,
  });
});
