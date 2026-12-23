import assert from "node:assert/strict";
import { test } from "node:test";
import { createScreen } from "../src/screen.ts";

const quiet = { warn() {} };

/** A model that answers after `ms`, unless the caller gives up on it sooner. */
const modelThatTakes = (msOfCall: (call: number) => number) => {
  let calls = 0;
  const complete = (request: any) =>
    new Promise((resolve, reject) => {
      const takes = msOfCall(++calls);
      setTimeout(() => reject(Object.assign(new Error("timed out"), { code: "LLM_COMPLETION_TIMEOUT" })), request.execution.timeoutMs);
      if (Number.isFinite(takes)) setTimeout(() => resolve({ text: '{"alert":"danger","reason":"burning smell"}' }), takes);
    });
  return { complete, calls: () => calls };
};

/** What the check says about a message within `seconds`, on a clock that the test moves. */
async function verdictWithin(t: any, seconds: number, complete: unknown): Promise<string | undefined> {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let alert: string | undefined;
  void createScreen({ logger: quiet, runtime: { llm: { complete } } })("smells burnt").then((verdict) => (alert = verdict?.alert));
  for (let second = 0; second < seconds; second++) {
    t.mock.timers.tick(1000);
    await new Promise((resolve) => setImmediate(resolve));
  }
  return alert;
}

test("a safety check that hangs is asked again soon", async (t) => {
  const model = modelThatTakes((call) => (call === 1 ? Infinity : 3000));
  assert.equal(await verdictWithin(t, 12, model.complete), "danger");
  assert.equal(model.calls(), 2);
});

test("on a slow computer the safety check still gets its answer, late", async (t) => {
  assert.equal(await verdictWithin(t, 26, modelThatTakes(() => 25_000).complete), "danger");
});

test("a safety check that fails at once is asked again at once", async () => {
  let calls = 0;
  const complete = async () => {
    if (++calls === 1) throw new Error("connection lost");
    return { text: '{"alert":"danger","reason":"burning smell"}' };
  };
  assert.equal((await createScreen({ logger: quiet, runtime: { llm: { complete } } })("smells burnt"))?.alert, "danger");
});

test("without a usable model the check gives no verdict instead of a wrong all-clear", async () => {
  assert.equal(await createScreen({ logger: quiet, runtime: {} })("smells burnt"), undefined);
  assert.equal(await createScreen({ logger: quiet, runtime: { llm: { complete: async () => ({ text: "", stopReason: "error" }) } } })("smells burnt"), undefined);
});
