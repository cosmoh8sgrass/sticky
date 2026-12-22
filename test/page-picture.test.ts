/** "The paper light" means nothing beside four unlabelled symbols. The manual's page shows which one it is. */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fetchManual } from "../src/manual.ts";
import { pagePicture, partsFor } from "../src/page-picture.ts";
import { ENGLISH } from "../src/words.ts";
import { pixelsOf } from "./png.ts";
import { button, scanned, settle } from "./rig.ts";
import { tempStore } from "./temp.ts";

const ROWS = [["OE", "Water does not drain. Straighten the hose."], ["LE", "Too heavy. Take out some clothes."], ["tE", "Sensor fault. Call for service."]];

/** A one-page PDF with a table: a rule above and below each row. */
function tablePdf(): Uint8Array {
  const draw = ROWS.flatMap(([code, text], at) => [`BT /F 14 Tf 60 ${700 - at * 60} Td (${code}) Tj ET`, `BT /F 14 Tf 160 ${700 - at * 60} Td (${text}) Tj ET`]);
  const rules = [0, 1, 2, 3].map((at) => `50 ${730 - at * 60} m 550 ${730 - at * 60} l S`);
  const content = [...draw, "2 w", ...rules].join("\n");
  const parts = ["<</Type/Catalog/Pages 2 0 R>>", "<</Type/Pages/Kids[3 0 R]/Count 1>>", "<</Type/Page/Parent 2 0 R/MediaBox[0 0 600 800]/Contents 4 0 R/Resources<</Font<</F 5 0 R>>>>>>", `<</Length ${content.length}>>stream\n${content}\nendstream`, "<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>"];
  let pdf = "%PDF-1.4\n";
  const starts = parts.map((part, at) => {
    const start = pdf.length;
    pdf += `${at + 1} 0 obj${part}endobj\n`;
    return start;
  });
  const table = pdf.length;
  pdf += `xref\n0 6\n0000000000 65535 f \n${starts.map((start) => `${String(start).padStart(10, "0")} 00000 n \n`).join("")}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${table}\n%%EOF`;
  return new Uint8Array(Buffer.from(pdf, "latin1"));
}

test("the page is cut to what is printed on it, and only the row about this problem is yellow", async () => {
  const dir = tempStore().dir;
  const file = path.join(dir, "manual.pdf");
  fs.writeFileSync(file, tablePdf());
  const { png, marked } = await pagePicture(file, 1, { see: "LE on the display", code: "LE", means: "The load is too heavy.", steps: ["Take out some clothes."] });
  assert.equal(marked, true);
  const { width, height, at } = pixelsOf(png);
  assert.ok(width > height, "a table at the top of a tall page is a wide picture once the empty paper is gone");
  // Three rows of the same height, looked at between the two columns.
  const yellow = [1 / 6, 3 / 6, 5 / 6].map((share) => { const [red, , blue] = at(Math.round(width * 0.15), Math.round(height * share)); return red > 200 && blue < 160; });
  assert.deepEqual(yellow, [false, true, false]);
});

test("a part is marked only when it is clearly the one", () => {
  const part = (text: string) => ({ left: 0, right: 1, top: 0, bottom: 1, text });
  const parts = [part("The ink and paper lights are flashing simultaneously. An ink pad is at the end of its life."), part("The ink and paper lights are flashing alternately. A borderless printing ink pad is at its end."), part("All lights are flashing. Paper is stuck inside the product.")];
  const said = (see: string, means: string, code?: string) => partsFor({ see, means, code, steps: [] }, parts)[0]?.text.slice(0, 80);
  assert.match(said("All lights blinking", "Paper is stuck inside the printer.")!, /^All lights/);
  assert.match(said("Lights blink in turns", "The borderless printing pad is full.")!, /alternately/);
  assert.equal(said("Printer is noisy", "It makes a grinding sound."), undefined);
  assert.equal(said("E-3 on the display", "No signal.", "E-3"), undefined);
  const codes = [part("E-1 Check the cable."), part("E-12 Check the password."), part("E-13 Check the password again.")];
  assert.deepEqual(partsFor({ see: "E-12 or E-13", means: "", code: "E-12 / E-13", steps: [] }, codes), codes.slice(1), "two codes on one button");
});

test("'show me in the manual' sends the page with the same buttons under it", async () => {
  const { see, tap, store, device, delivered, context } = await scanned();
  assert.ok(!(await see("c1")).buttons.some((entry) => entry.text === ENGLISH.seePage), "without a PDF there is no page to show");
  const { pages, pdf } = await fetchManual({ filePath: (fs.writeFileSync(path.join(store.dir, "washer.pdf"), tablePdf()), path.join(store.dir, "washer.pdf")) });
  store.saveManual(device.id, pages, pdf);
  store.patchDevice(device.id, (found) => void (found.cards!.english[0].page = 1));
  const answer = await see("c1");
  const pressed = await tap("7", button(answer, ENGLISH.seePage));
  await settle();
  const sent = delivered.at(-1)!;
  assert.equal(sent.to, "7");
  assert.match(sent.text, /page from the manual[^]*yellow part/);
  assert.deepEqual(sent.buttons.map((entry) => entry.text), ["It works now", "Still not working", "Ask Sam"]);
  assert.ok(pixelsOf(fs.readFileSync(sent.picture!)).width > 500);
  assert.equal(pressed.submitted, undefined);
  assert.match((await tap("7", button(sent, "Still not working"))).text, /Clean the small filter/);
  assert.match(context("7", "which hose?"), /a picture of page 1 of the manual/);
});

test("a page that cannot be drawn is a question for the helper, not a dead button", async () => {
  const { see, tap, store, device } = await scanned();
  store.saveManual(device.id, [{ page: 1, text: "OE" }], new Uint8Array(Buffer.from("%PDF-broken")));
  store.patchDevice(device.id, (found) => void (found.cards!.english[0].page = 1));
  assert.equal((await tap("7", button(await see("c1"), ENGLISH.seePage))).submitted, ENGLISH.seePage);
});
