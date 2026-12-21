import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { fetchManual, outlineManual, passagesFor, searchManual } from "../src/manual.ts";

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

test("the outline points at troubleshooting and maintenance pages", async () => {
  const { pages } = await fetchManual({ text: sample });
  const reasons = outlineManual(pages)
    .map((entry) => entry.why)
    .join(" ");
  assert.match(reasons, /error codes|maintenance|troubleshooting/);
});

test("private addresses are refused as manual sources", async () => {
  await assert.rejects(fetchManual({ url: "http://127.0.0.1:18789/secret" }), /private or local/);
  await assert.rejects(fetchManual({ url: "http://192.168.1.1/admin.pdf" }), /private or local/);
  await assert.rejects(fetchManual({ url: "file:///etc/passwd" }), /Only http and https/);
});
