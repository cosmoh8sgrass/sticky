import assert from "node:assert/strict";
import { test } from "node:test";
import { cardFor, readCards, readTranslatedCards } from "../src/cards.ts";
import { ENGLISH, readWords } from "../src/words.ts";
import { CARDS, rig } from "./rig.ts";

const card = (see: string, extra: object = {}) => ({ see, code: null, means: "The water can't drain.", steps: ["Straighten the hose."], page: 34, ...extra });

test("cards that are incomplete, look alike or break Sticky's own rules are left out", () => {
  const cards = readCards(
    JSON.stringify({
      cards: [
        card("OE on the display", { code: "OE" }),
        card("oe on the display."),
        card("A label that is far too long to fit on one phone button"),
        card("No meaning", { means: "" }),
        card("Asks a secret", { steps: ["Send me your Wi-Fi password."] }),
        card("No water comes in"),
      ],
    }),
  )!;
  assert.deepEqual(cards.map((entry) => [entry.id, entry.see]), [["c1", "OE on the display"], ["c2", "No water comes in"]]);
  assert.equal(readCards("Sure, here you go!"), undefined);
});

test("a card that stands for several codes is found by any one of them, and by no other number", () => {
  const cards = [{ ...CARDS[0], code: "E-2 / E-3 / E-7" }];
  assert.equal(cardFor("the report says E-3", cards)?.id, "c1");
  assert.equal(cardFor("e7", cards)?.id, "c1");
  assert.equal(cardFor("E-30", cards), undefined);
});

test("a translation that lost a step, a card or a slot is refused", () => {
  const good = CARDS.map(({ id, steps }) => ({ id, see: `vea ${id}`, means: "No sale el agua.", steps: steps.map(() => "Haga esto.") }));
  assert.equal(readTranslatedCards(JSON.stringify({ cards: good }), CARDS)?.[0].code, "OE");
  assert.equal(readTranslatedCards(JSON.stringify({ cards: good.slice(1) }), CARDS), undefined);
  assert.equal(readTranslatedCards(JSON.stringify({ cards: [{ ...good[0], steps: ["Haga esto."] }, ...good.slice(1)] }), CARDS), undefined);
  assert.ok(readWords(ENGLISH));
  assert.equal(readWords({ ...ENGLISH, ownerTold: "Se lo he dicho." }), undefined);
  assert.equal(readWords({ ...ENGLISH, works: "Now it is working again and everything is fine, thank you" }), undefined);
});

const DEVICE = { nickname: "Washing machine", kind: "washer" };
const PROFILE = { summary: "", quickFacts: [], errorCodes: [{ code: "OE", meaning: "Water can't drain", fix: "Straighten the hose", page: 34 }] };

test("a card the second reading finds wrong is never shown, and none are shown when that reading fails", async () => {
  const drafted = { cards: [card("OE on the display", { code: "OE" }), card("LE on the display", { code: "LE" })] };
  for (const [check, left] of [[{ wrong: [{ id: "c2", why: "not in the manual" }] }, ["OE on the display"]], ["no idea", undefined]] as const) {
    const { store, packs } = rig({ model: (purpose) => (purpose === "sticky.ready-answers" ? drafted : check) });
    const device = store.addDevice(DEVICE);
    store.patchDevice(device.id, (d) => void (d.profile = PROFILE));
    await packs.write(device.id);
    assert.deepEqual(store.getDevice(device.id)!.cards?.english.map((entry) => entry.see), left);
  }
});

test("a language is learned once, for the lines and for the cards, and used only when both are there", async () => {
  const translated = Object.fromEntries(Object.entries(ENGLISH).map(([key, line]) => [key, line.replace("Something else", "Otra cosa").replace("What do you see?", "¿Qué ve?")]));
  const { store, packs, asked } = rig({
    model: (_purpose, input) => (input.includes('"cards"') ? { cards: CARDS.map(({ id, see, steps }) => ({ id, see: `${see}!`, means: "No sale el agua.", steps })), upkeep: [{ id: "m1", task: "Limpie el filtro" }] } : translated),
  });
  const device = store.addDevice(DEVICE);
  store.patchDevice(device.id, (d) => {
    d.cards = { english: CARDS };
    d.maintenance = [{ id: "m1", task: "Clean the filter", everyDays: 30, nextDue: "2027-01-01", remind: "person" }];
  });
  const speak = () => packs.speak("Spanish", store.getDevice(device.id));
  await packs.learn("Spanish");
  assert.equal(speak().words.other, "Something else");
  await Promise.all([packs.learn("Spanish", device.id), packs.learn("spanish", device.id)]);
  assert.equal(speak().words.other, "Otra cosa");
  assert.equal(speak().cards[0].means, "No sale el agua.");
  assert.equal(store.getDevice(device.id)!.maintenance[0].says?.spanish, "Limpie el filtro");
  assert.equal(asked.length, 2);
});
