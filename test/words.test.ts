/** A line that is missing in one language, or that lost its {owner}, reaches people as a hole in a sentence. */
import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { ENGLISH } from "../src/words.ts";

const languages: Record<string, Record<string, unknown>> = JSON.parse(fs.readFileSync(new URL("../assets/words.json", import.meta.url), "utf8"));
const holes = (line: unknown): string => [...new Set([...String(line).matchAll(/\{\w+\}/g)].map(String))].sort().join(" ");

test("every language has every line, with the same places to fill in", () => {
  for (const [language, words] of Object.entries(languages)) {
    for (const [key, line] of Object.entries(ENGLISH)) {
      assert.ok(words[key], `${language} has no "${key}"`);
      assert.equal(holes(words[key]), holes(line), `${language}, "${key}"`);
    }
    assert.deepEqual(Object.keys(words).filter((key) => !(key in ENGLISH)), [], `${language} has lines that nobody uses`);
  }
});
