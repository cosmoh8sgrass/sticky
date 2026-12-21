import assert from "node:assert/strict";
import { test } from "node:test";
import { readScreening } from "../src/screen.ts";

test("a safety-check answer is read even when the model wraps it in prose or a code fence", () => {
  assert.deepEqual(readScreening('{"alert":"scam","reason":"caller wants the bank code"}'), { alert: "scam", reason: "caller wants the bank code" });
  assert.deepEqual(readScreening('Here you go:\n```json\n{"alert": "danger", "reason": "sparks  from the plug"}\n```'), { alert: "danger", reason: "sparks from the plug" });
});

test("anything but one of the three verdicts counts as no answer, so the word rules decide", () => {
  assert.equal(readScreening('{"alert":"maybe","reason":"unsure"}'), undefined);
  assert.equal(readScreening('{"alert":"scam", reason}'), undefined);
  assert.equal(readScreening("I cannot help with that."), undefined);
});
