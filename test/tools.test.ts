import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { Activity } from "../src/activity.ts";
import { buildHelperContext } from "../src/context.ts";
import { createNotifier } from "../src/notify.ts";
import { Store, addDays, nowIso } from "../src/store.ts";
import { registerTools, type StickySettings } from "../src/tools.ts";

const SETTINGS: StickySettings = { helperAgentId: "helper", ownerName: "Sam", dashboardUrl: "http://x/sticky", sheetUrl: "http://x/sticky/sheet", sandbox: false };

/** The real tools and store, registered on a stand-in for the OpenClaw plugin API. */
function rig() {
  const store = new Store(fs.mkdtempSync(path.join(os.tmpdir(), "sticky-tools-")));
  const tools = new Map<string, any>();
  const api = {
    registerTool: (tool: any, meta: { name: string }) => tools.set(meta.name, tool),
    logger: { info() {}, warn() {} },
    runtime: { config: { current: () => ({}) }, channel: { outbound: { loadAdapter: async () => undefined } }, system: { enqueueSystemEvent() {} } },
  };
  registerTools(api, { store, notifier: createNotifier(api, store, new Activity()), settings: () => SETTINGS });
  const sessionKey = "agent:helper:telegram:direct:7";
  const call = async (name: string, params: Record<string, unknown>) => {
    const registered = tools.get(name);
    const tool = typeof registered === "function" ? registered({ agentId: "helper", sessionKey }) : registered;
    return (await tool.execute("call-1", params)).content[0].text as string;
  };
  return { store, call, sessionKey };
}

test("a manual search shows the helper the whole matching passage, not just its start", async () => {
  const { store, call, sessionKey } = rig();
  const device = store.addDevice({ nickname: "AC in the bedroom", kind: "ac" });
  store.bind(sessionKey, device.id, "telegram:7", { channel: "telegram", to: "7" });
  // The fact a person asks about sits near the end of a long page, as it does in real manuals.
  const filler = "Do not touch the aluminium fins of the indoor unit. Hold the front panel by the tabs on both sides and open it until it stops. ".repeat(10);
  store.saveManual(device.id, [{ page: 18, text: `Care and cleaning. ${filler}It is recommended to clean the air filters every 2 weeks.` }]);
  const reply = await call("sticky_manual_search", { query: "air filter clean how often" });
  assert.match(reply, /every 2 weeks/);
});

test("the helper is told each upkeep job and how often the manual says to do it", () => {
  const { store, sessionKey } = rig();
  const device = store.addDevice({ nickname: "AC in the bedroom", kind: "ac" });
  store.patchDevice(device.id, (d) => {
    d.maintenance = [{ id: "m1", task: "Clean the air filters", everyDays: 14, page: 18, remind: "person", nextDue: addDays(nowIso(), 14) }];
  });
  const binding = store.bind(sessionKey, device.id, "telegram:7", { channel: "telegram", to: "7" });
  const context = buildHelperContext(store, binding, []);
  assert.match(context, /Clean the air filters.*every 14 days.*p\.18/);
});

test("a manual that is only one short chapter is called out when it is indexed", async () => {
  const { store, call } = rig();
  const device = store.addDevice({ nickname: "Router in the hall", kind: "router" });
  const line = "The Internet LED is orange when there is no internet. ";
  assert.match(await call("sticky_manual_attach", { device: device.id, text: line.repeat(90) }), /not the whole manual/);
  assert.doesNotMatch(await call("sticky_manual_attach", { device: device.id, text: line.repeat(900) }), /not the whole manual/);
});
