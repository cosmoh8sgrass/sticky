import assert from "node:assert/strict";
import { test } from "node:test";
import { addSample, isSample } from "../src/sample.ts";
import { replyButtons, rig } from "./rig.ts";

test("a new sandbox has something to scan, and its answers are ready", async () => {
  const { store, scan, tap } = rig();
  const device = await addSample(store);
  assert.ok(isSample(device));
  const [first] = replyButtons(await scan("7", device.code));
  assert.equal(first.text, "Orange Resume light, fast");
  assert.match((await tap("7", first.tap)).text, /paper/i);
  await addSample(store);
  assert.equal(store.listDevices().length, 1);
});
