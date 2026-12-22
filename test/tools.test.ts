import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { Activity } from "../src/activity.ts";
import { buildHelperContext } from "../src/context.ts";
import { createNotifier } from "../src/notify.ts";
import { dashboardHtml } from "../src/pages.ts";
import { Store, addDays, nowIso } from "../src/store.ts";
import { registerTools, type StickySettings } from "../src/tools.ts";

const SETTINGS: StickySettings = { helperAgentId: "helper", ownerName: "Sam", dashboardUrl: "http://x/sticky", sheetUrl: "http://x/sticky/sheet", sandbox: false };

/** The real tools and store, registered on a stand-in for the OpenClaw plugin API. */
function rig() {
  const store = new Store(fs.mkdtempSync(path.join(os.tmpdir(), "sticky-tools-")));
  const tools = new Map<string, any>();
  // What reaches the family's chats. Like OpenClaw, a second event with the same key is accepted and then dropped.
  const heard = new Map<string, string>();
  const enqueueSessionEvent = (text: string, options: { idempotencyKey: string }) => {
    if (!heard.has(options.idempotencyKey)) heard.set(options.idempotencyKey, text);
    return { accepted: Promise.resolve({ ok: true }), completion: Promise.resolve({ ok: true }) };
  };
  const api = {
    registerTool: (tool: any, meta: { name: string }) => tools.set(meta.name, tool),
    logger: { info() {}, warn() {} },
    runtime: { config: { current: () => ({}) }, channel: { outbound: { loadAdapter: async () => undefined } }, system: { enqueueSystemEvent() {}, captureSessionEventTarget: async () => ({}), enqueueSessionEvent } },
  };
  registerTools(api, { store, notifier: createNotifier(api, store, new Activity()), settings: () => SETTINGS });
  const sessionKey = "agent:helper:telegram:direct:7";
  const call = async (name: string, params: Record<string, unknown>) => {
    const registered = tools.get(name);
    const tool = typeof registered === "function" ? registered({ agentId: "helper", sessionKey }) : registered;
    return (await tool.execute("call-1", params)).content[0].text as string;
  };
  return { store, call, sessionKey, heard };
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

test("the owner can send the same words twice, and both reach the family", async () => {
  const { store, call, sessionKey, heard } = rig();
  const device = store.addDevice({ nickname: "Router in the hall", kind: "router" });
  const { id } = store.upsertCase(store.bind(sessionKey, device.id, "telegram:7", { channel: "telegram", to: "7" }), (c) => { c.problem = "A pop-up says to call a number."; });
  await call("sticky_relay", { case_id: id, message: "Do not ring that number." });
  await call("sticky_relay", { case_id: id, message: "Do not ring that number." });
  assert.equal(heard.size, 2);
  // A reminder is different: the rounds may run twice in a day, and nobody wants the same one again.
  await call("sticky_followup", { case_id: id });
  await call("sticky_followup", { case_id: id });
  assert.equal(heard.size, 3);
});

test("a case the owner has answered no longer counts as waiting for the owner", async () => {
  const { store, call, sessionKey } = rig();
  const device = store.addDevice({ nickname: "Router in the hall", kind: "router" });
  const binding = store.bind(sessionKey, device.id, "telegram:7", { channel: "telegram", to: "7" });
  const { id } = store.upsertCase(binding, (c) => {
    c.problem = "A pop-up says to call a number.";
    c.status = "escalated";
    c.escalation = { reason: "scam", urgency: "now", summary: "A pop-up says to call a number.", at: nowIso(), delivered: true };
  });
  assert.match(await call("sticky_overview", {}), /Waiting for the owner \(1\)/);
  assert.match(dashboardHtml(store, SETTINGS), /1 thing needs you/);

  await call("sticky_relay", { case_id: id, message: "I'll call you in 10 minutes." });
  const overview = await call("sticky_overview", {});
  assert.match(overview, /Waiting for the owner \(0\)/);
  assert.match(overview, /Answered by the owner, still open \(1\)[^]*I'll call you in 10 minutes/);
  assert.doesNotMatch(dashboardHtml(store, SETTINGS), /1 thing needs you/);
  assert.match(dashboardHtml(store, SETTINGS), /You answered[^]*I&#39;ll call you in 10 minutes|You answered[^]*I'll call you in 10 minutes/);
});
