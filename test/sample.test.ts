import assert from "node:assert/strict";
import { test } from "node:test";
import { addSample, isSample } from "../src/sample.ts";
import { button, replyButtons, rig } from "./rig.ts";

test("a new sandbox has something to scan, and its answers are ready", async () => {
  const { store, scan, tap, delivered } = rig();
  const device = await addSample(store);
  assert.ok(isSample(device));
  const [first] = replyButtons(await scan("7", device.code));
  assert.equal(first.text, "Orange Resume light, fast");
  const answer = await tap("7", first.tap);
  assert.match(answer.text, /paper/i);
  // Its made-up guide is a real PDF, so that a first try shows this too.
  await tap("7", button(answer, "Show me in the manual"));
  assert.match(delivered.at(-1)!.text, /yellow part/);
  await addSample(store);
  assert.equal(store.listDevices().length, 1);
});
