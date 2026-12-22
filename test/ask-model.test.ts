import assert from "node:assert/strict";
import { test } from "node:test";
import { createScreen } from "../src/screen.ts";

const quiet = { warn() {} };

test("a safety check that hangs is asked again, so the owner still hears", async () => {
  const limits: number[] = [];
  const complete = async (request: any) => {
    limits.push(request.execution.timeoutMs);
    if (limits.length === 1) throw Object.assign(new Error("timed out"), { code: "LLM_COMPLETION_TIMEOUT" });
    return { text: '{"alert":"danger","reason":"burning smell"}' };
  };
  const verdict = await createScreen({ logger: quiet, runtime: { llm: { complete } } })("smells burnt");
  assert.equal(verdict?.alert, "danger");
  assert.ok(limits[0] <= 10_000, "a hung first try must not use up the time");
});

test("without a usable model the check gives no verdict instead of a wrong all-clear", async () => {
  assert.equal(await createScreen({ logger: quiet, runtime: {} })("smells burnt"), undefined);
  assert.equal(await createScreen({ logger: quiet, runtime: { llm: { complete: async () => ({ text: "", stopReason: "error" }) } } })("smells burnt"), undefined);
});
