import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { CODE_PATTERN, Store } from "../src/store.ts";

function tempStore(): Store {
  return new Store(fs.mkdtempSync(path.join(os.tmpdir(), "sticky-test-")));
}

test("a new device gets a unique sticker code that the pattern recognises", () => {
  const store = tempStore();
  const first = store.addDevice({ nickname: "Printer in the study", kind: "printer" });
  const second = store.addDevice({ nickname: "Printer in the study", kind: "printer" });
  assert.notEqual(first.id, second.id);
  assert.notEqual(first.code, second.code);
  assert.match(first.code, CODE_PATTERN);
  assert.equal(store.findDeviceByCodeIn(`hello Sticky ${first.code.toLowerCase()} please`)?.id, first.id);
});

test("a made-up code matches no device", () => {
  const store = tempStore();
  store.addDevice({ nickname: "Router", kind: "router" });
  assert.equal(store.findDeviceByCodeIn("Sticky RTR-ZZZZZZ"), undefined);
  assert.equal(store.findDeviceByCodeIn("no code here"), undefined);
});

test("a second process sees what the first one wrote", () => {
  const first = tempStore();
  const second = new Store(first.dir);
  const device = first.addDevice({ nickname: "TV", kind: "tv" });
  assert.equal(second.getDevice(device.code)?.nickname, "TV");
});

test("a resolved case is closed and the next problem opens a new one", () => {
  const store = tempStore();
  const device = store.addDevice({ nickname: "Washer", kind: "washer" });
  const binding = store.bind("agent:helper:x", device.id, "telegram:1", { channel: "telegram", to: "1" });
  const one = store.upsertCase(binding, (c) => {
    c.problem = "won't drain";
  });
  store.upsertCase(binding, (c) => {
    c.status = "resolved";
    c.resolution = "cleaned the filter";
  });
  const two = store.upsertCase(binding, (c) => {
    c.problem = "door stuck";
  });
  assert.notEqual(one.id, two.id);
  assert.equal(store.casesForDevice(device.id).length, 2);
});

test("upkeep that is due is offered once, then again only after three days or when done", async () => {
  const { dueWork, markUpkeepDone } = await import("../src/tools.ts");
  const store = tempStore();
  const device = store.addDevice({ nickname: "Printer", kind: "printer" });
  const yesterday = new Date(Date.now() - 86_400_000).toISOString();
  store.patchDevice(device.id, (d) => {
    d.maintenance = [{ id: "m1", task: "Print a colour page", everyDays: 14, nextDue: yesterday, remind: "person" }];
  });
  assert.equal(dueWork(store).maintenance.length, 1);
  store.patchDevice(device.id, (d) => {
    d.maintenance[0].lastRemindedAt = new Date().toISOString();
  });
  assert.equal(dueWork(store).maintenance.length, 0);
  assert.equal(dueWork(store, new Date(Date.now() + 4 * 86_400_000)).maintenance.length, 1);
  const next = markUpkeepDone(store, device.id, "m1");
  assert.equal(next, new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10));
  assert.equal(dueWork(store, new Date(Date.now() + 4 * 86_400_000)).maintenance.length, 0);
  assert.equal(markUpkeepDone(store, device.id, "m9"), undefined);
});
