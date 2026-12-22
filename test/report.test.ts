/** The numbers people are shown must be the numbers that were measured. */
import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
// @ts-expect-error a plain script
import { answersPage, tables } from "../eval/report.mjs";

const read = (file: string): string => fs.readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

test("every table in the README is what the saved results say", () => {
  const readme = read("README.md");
  for (const { title, lines } of tables()) for (const line of lines) assert.ok(readme.includes(line), `${title}: the README does not have "${line}"`);
});

test("eval/ANSWERS.md shows the run the README counts (node eval/report.mjs --answers)", () => {
  assert.equal(read("eval/ANSWERS.md"), answersPage());
});
