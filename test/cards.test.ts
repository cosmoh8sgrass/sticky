import assert from "node:assert/strict";
import { test } from "node:test";
import { cardFor, cardSource, readCards, readTranslatedCards } from "../src/cards.ts";
import { ENGLISH, readWords } from "../src/words.ts";
import { CARDS, helperTurn, rig, scanned } from "./rig.ts";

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

test("a card the second reading finds wrong is written again, and shown only if the next reading passes it", async () => {
  const drafted = { cards: [card("OE on the display", { code: "OE" }), card("LE on the display", { code: "LE" }), card("No water comes in")] };
  const better = { cards: [{ id: "c2", ...card("LE on the display", { code: "LE", steps: ["Unplug it first. Then turn the filter until it clicks."] }) }] };
  const wrong = { wrong: [{ id: "c2", why: "p.35 says to unplug it first" }] };
  const run = async (checks: unknown[]) => {
    let repairInput = "";
    const { store, packs } = rig({
      model: (purpose, input) => {
        if (purpose === "sticky.ready-answers") return drafted;
        if (purpose === "sticky.ready-answers-check") return checks.shift();
        repairInput = input;
        return better;
      },
    });
    const device = store.addDevice(DEVICE);
    store.patchDevice(device.id, (d) => void (d.profile = PROFILE));
    await packs.write(device.id);
    return { cards: store.getDevice(device.id)!.cards?.english, repairInput };
  };
  const repaired = await run([wrong, { wrong: [] }]);
  assert.match(repaired.repairInput, /unplug it first/);
  assert.deepEqual(repaired.cards!.map((entry) => [entry.id, entry.see]), [["c1", "OE on the display"], ["c2", "LE on the display"], ["c3", "No water comes in"]]);
  assert.match(repaired.cards![1].steps[0], /until it clicks/);
  assert.deepEqual((await run([wrong, wrong])).cards!.map((entry) => entry.id), ["c1", "c3"]);
  assert.equal((await run(["no idea", "no idea"])).cards, undefined, "answers nobody checked are not used");
});

test("the writer sees which sockets the device has, although no code points to that page", () => {
  const { store } = rig();
  const device = store.addDevice({ nickname: "Printer", kind: "printer" });
  store.patchDevice(device.id, (d) => void (d.profile = { ...PROFILE, errorCodes: [{ code: "E-1", meaning: "No network", fix: "Check the network cable", page: 27 }] }));
  const pages = [
    { page: 16, text: "Product Parts - Back\n1 AC inlet\n2 USB port" },
    ...Array.from({ length: 10 }, (_, index) => ({ page: 17 + index, text: "Choose a paper type and press the copy button to make a copy." })),
    { page: 27, text: "E-1 Make sure the network cable is securely connected. Codes listed here may not all apply to your product." },
  ];
  assert.match(cardSource(store.getDevice(device.id)!, pages), /\[manual p\.16\]\nProduct Parts - Back/);
});

test("a display code the writer left out is asked for, checked, and shown next to its neighbour in the notes", async () => {
  const notes = ["UE", "OE", "dE / dE1", "Blue light, blinking"].map((code) => ({ code, meaning: "See the manual", fix: "Do this", page: 34 }));
  let asked = "";
  const { store, packs } = rig({
    model: (purpose, input) => {
      if (purpose === "sticky.ready-answers") return { cards: [card("UE on the display", { code: "UE" }), card("dE1 on the display"), card("No water comes in")] };
      if (purpose === "sticky.ready-answers-check") return { wrong: [] };
      asked = input.split("Codes without a card")[1];
      return { cards: [{ id: "c4", ...card("OE on the display", { code: "OE" }) }, { id: "c9", ...card("Something nobody asked for") }] };
    },
  });
  const device = store.addDevice(DEVICE);
  store.patchDevice(device.id, (d) => void (d.profile = { ...PROFILE, errorCodes: notes }));
  await packs.write(device.id);
  assert.match(asked, /^[^\n]*\n\[\{"id":"c4","code":"OE"[^\n]*\}\]\n/);
  assert.doesNotMatch(asked.split("\n")[1], /dE|UE|Blue/);
  assert.deepEqual(store.getDevice(device.id)!.cards!.english.map((entry) => entry.see), ["UE on the display", "OE on the display", "dE1 on the display", "No water comes in"]);
});

test("the engine room puts a translation under the person who needed it, also when somebody else writes meanwhile", async () => {
  const { store, activity, tap } = await scanned({
    words: { spanish: ENGLISH },
    model: () => ({ cards: CARDS.map(({ id, see, steps }) => ({ id, see: `${see}!`, means: "No sale el agua.", steps })) }),
  });
  const other = store.addDevice({ nickname: "Printer", kind: "printer" });
  store.patchDevice(other.id, (device) => void (device.cards = { english: CARDS }));
  await tap("7", "lang:spanish");
  const made = activity.recent().filter((event) => event.title.startsWith("put the ready answers"));
  assert.deepEqual(made.map((event) => event.session), Array(2).fill(helperTurn("7").sessionKey));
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
