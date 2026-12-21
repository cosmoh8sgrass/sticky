import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { fetchManual, keyPages, pageNumbers, passagesFor, searchManual } from "../src/manual.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const sample = fs.readFileSync(path.join(here, "..", "demo", "brightjet-2100-manual.md"), "utf8");

test("the sample manual is split into searchable pages", async () => {
  const { pages } = await fetchManual({ text: sample });
  assert.ok(pages.length >= 2);
  assert.ok(pages.every((page) => page.text.length > 0));
});

test("an error code finds the passage that explains it", async () => {
  const { pages } = await fetchManual({ text: sample });
  const [best] = searchManual(pages, "E21");
  assert.ok(best, "expected a hit for E21");
  assert.match(best.text, /E21: Ink system needs attention/);
});

test("a plain-language symptom finds the right section", async () => {
  const { pages } = await fetchManual({ text: sample });
  const hits = searchManual(pages, "paper jam rear door");
  assert.match(hits.map((hit) => hit.text).join("\n"), /rear access door/);
});

test("a query with no matching words returns nothing rather than a guess", async () => {
  const { pages } = await fetchManual({ text: sample });
  assert.deepEqual(searchManual(pages, "zxqv helicopter"), []);
});

test("what a person types brings up matching passages, but a short yes brings up none", async () => {
  const { pages } = await fetchManual({ text: sample });
  assert.match(passagesFor(pages, "the paper is jammed at the rear and i cant get it out").map((hit) => hit.text).join("\n"), /rear access door/);
  assert.deepEqual(passagesFor(pages, "yes, printing now"), []);
});

test("the pages for a profile hold the codes and the upkeep, not the contents page or the small print", () => {
  const filler = "Place the appliance on a level floor and keep the packaging for transport. ".repeat(12);
  const pages = [
    { page: 1, text: "Contents\nSafety ........ 2\nTroubleshooting ........ 4\nError codes ........ 5\nCleaning ........ 6" },
    { page: 2, text: `Warning. Do not immerse. ${filler}` },
    { page: 3, text: filler },
    { page: 4, text: "Troubleshooting. Problem: no water. Possible cause: tap closed. Solution: open the tap." },
    { page: 5, text: "Error codes. E1 water inlet. E2 drain. E3 door. The light blinks red." },
    { page: 6, text: "Maintenance. Clean the filter every month. Replace the filter every year." },
  ];
  assert.deepEqual(keyPages(pages).map((page) => page.page), [4, 5, 6]);
  assert.equal(keyPages(pages, 80).length, 1, "the size limit holds");
});

test("several page ranges can be asked for at once", () => {
  assert.deepEqual(pageNumbers("27-30, 144 and 9"), [27, 28, 29, 30, 144, 9]);
  assert.equal(pageNumbers("1-500").length, 20);
});

test("private addresses are refused as manual sources", async () => {
  await assert.rejects(fetchManual({ url: "http://127.0.0.1:18789/secret" }), /private or local/);
  await assert.rejects(fetchManual({ url: "http://192.168.1.1/admin.pdf" }), /private or local/);
  await assert.rejects(fetchManual({ url: "file:///etc/passwd" }), /Only http and https/);
});
