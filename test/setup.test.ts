/** What setup changes in somebody's OpenClaw, and whether it can all be taken back. */
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { sleepsAfter } from "../src/sleep.ts";
import { askBotName, ROUNDS_PROMPT, roundsEdits } from "../src/cli.ts";
import { helperFiles, writeHelperFiles } from "../src/helper-files.ts";
import { doctorChecks, rememberBefore, setupPlan, setupProblem, undoPlan } from "../src/setup.ts";
import { newSandboxToken } from "../src/sim.ts";
import { tempStore } from "./temp.ts";

const OPEN_BOT = { channels: { telegram: { botToken: "123:abc", dmPolicy: "open", allowFrom: ["*"] } } };
const routes = (owner: string, extra: object[] = []) => ({
  bindings: [{ agentId: "main", match: { channel: "telegram", accountId: "default", peer: { kind: "direct", id: owner } } }, { agentId: "helper", match: { channel: "telegram", accountId: "default" } }, ...extra],
});
const failed = (config: object) => doctorChecks(config).filter(([ok]) => !ok).map(([, label]) => label).join("\n");

/** What `openclaw config patch` does: objects merge, null deletes, everything else replaces. */
function applied(config: any, patch: any): any {
  if (patch === null || typeof patch !== "object" || Array.isArray(patch)) return patch;
  const out = { ...(typeof config === "object" && config && !Array.isArray(config) ? config : {}) };
  for (const [key, value] of Object.entries(patch)) {
    if (value === null) delete out[key];
    else out[key] = applied(out[key], value);
  }
  return out;
}

test("setup refuses to open the bot to everyone when nothing sends family chats to the helper", () => {
  assert.match(setupProblem({ openTelegram: true }, OPEN_BOT) ?? "", /--owner-telegram/);
  assert.equal(setupProblem({ openTelegram: true, ownerTelegram: "4242" }, OPEN_BOT), undefined);
  assert.equal(setupProblem({ openTelegram: true }, { ...OPEN_BOT, ...routes("4242") }), undefined);
  assert.equal(setupProblem({ sandbox: true }, {}), undefined);
});

test("setup says what is wrong with an answer it cannot use, before it changes anything", () => {
  assert.match(setupProblem({ ownerTelegram: "@sam" }, {}) ?? "", /numeric/);
  assert.match(setupProblem({ tz: "Gulf Time" }, {}) ?? "", /not a time zone/);
  assert.match(setupProblem({ at: "9 am" }, {}) ?? "", /09:00/);
  assert.match(setupProblem({ emergency: "the police" }, {}) ?? "", /phone number/);
  assert.match(setupProblem({ sandbox: true }, { channels: { telegram: { botToken: "123:abc" } } }) ?? "", /real Telegram bot/);
});

test("an agent called helper that Sticky did not make is left alone", () => {
  const mine = { agents: { entries: { helper: { workspace: "/x", tools: { allow: ["exec"] } } } } };
  assert.match(setupProblem({}, mine) ?? "", /--helper-id/);
  assert.equal(setupProblem({ helperId: "sticky-helper" }, mine), undefined);
  const { patch, pluginConfig } = setupPlan({ helperId: "sticky-helper", ownerTelegram: "4242" }, mine);
  assert.deepEqual(Object.keys(patch.agents.entries), ["sticky-helper"]);
  assert.equal(patch.bindings.at(-1).agentId, "sticky-helper");
  assert.equal(pluginConfig.helperAgentId, "sticky-helper");
});

test("with several bots only the family's is opened, and setup asks which one that is", () => {
  const config = { channels: { telegram: { accounts: { work: { botToken: "1:a" }, family: { botToken: "2:b" } } } } };
  assert.match(setupProblem({ openTelegram: true, ownerTelegram: "4242" }, config) ?? "", /work, family/);
  const after = applied(config, setupPlan({ openTelegram: true, ownerTelegram: "4242", telegramAccount: "family" }, config).patch);
  assert.equal(after.channels.telegram.accounts.family.dmPolicy, "open");
  assert.equal(after.channels.telegram.accounts.work.dmPolicy, undefined);
  assert.equal(after.channels.telegram.dmPolicy, undefined);
  assert.equal(after.bindings.at(-1).match.accountId, "family");
  assert.equal(failed(after).includes("another bot"), false);
  after.channels.telegram.accounts.work.allowFrom = ["*"];
  assert.match(failed(after), /no other bot of yours is open to strangers \(work\)/);
});

test("WhatsApp stickers are refused until family chats there go to the helper as well", () => {
  assert.match(setupProblem({ whatsapp: "+44 7700 900000" }, {}) ?? "", /--owner-whatsapp/);
  const { patch } = setupPlan({ whatsapp: "+44 7700 900000", ownerWhatsapp: "+44 7700 900123" }, {});
  assert.deepEqual(patch.bindings.map((one: any) => [one.agentId, one.match.channel, one.match.peer?.id]), [["main", "whatsapp", "+447700900123"], ["helper", "whatsapp", undefined]]);
  assert.match(failed({ plugins: { entries: { sticky: { config: { whatsappNumber: "+44" } } } } }), /WhatsApp chats/);
});

test("in a bot that is open to all, OpenClaw's own commands stay with the owner", () => {
  const { patch } = setupPlan({ openTelegram: true, ownerTelegram: "4242" }, OPEN_BOT);
  assert.deepEqual(patch.commands, { allowFrom: { telegram: ["4242"] } });
  assert.equal(patch.channels.telegram.commands.native, false, "and are not offered in the family's menu");
  assert.match(failed({ ...OPEN_BOT, ...routes("4242") }), /own commands/);
  assert.equal(setupPlan({ openTelegram: true, ownerTelegram: "4242" }, { ...OPEN_BOT, commands: { allowFrom: { telegram: ["7"] } } }).patch.commands, undefined, "somebody's own list stays");
});

test("a new owner's id takes the way to the owner's agent away from the old one", () => {
  const { patch } = setupPlan({ ownerTelegram: "5555" }, { ...OPEN_BOT, ...routes("4242", [{ agentId: "work", match: { channel: "slack" } }]) }, { oldOwner: "4242" });
  assert.deepEqual(patch.bindings.map((one: any) => one.match.peer?.id ?? one.agentId), ["work", "5555", "helper"]);
});

test("leaving the sandbox takes its stand-in bot out, so that a real one can be connected", () => {
  const sandbox = applied({}, setupPlan({ sandbox: true }, {}, { sandboxToken: newSandboxToken() }).patch);
  assert.equal(sandbox.channels.telegram.apiRoot, "http://127.0.0.1:18789/sticky/sim");
  const { patch, leavesSandbox } = setupPlan({ ownerTelegram: "4242", openTelegram: true }, sandbox, { oldOwner: "5550100" });
  const after = applied(sandbox, patch);
  assert.equal(leavesSandbox, true);
  assert.deepEqual([after.channels.telegram.apiRoot, after.channels.telegram.botToken, after.plugins.entries.sticky.config.sandbox], [undefined, undefined, false]);
  assert.deepEqual(after.bindings.map((one: any) => one.match.peer?.id), ["4242", undefined]);
  assert.deepEqual(after.commands.allowFrom.telegram, ["4242"]);
});

test("leaving the sandbox keeps a real bot that was connected before setup ran again", () => {
  const sandbox = applied({}, setupPlan({ sandbox: true }, {}, { sandboxToken: newSandboxToken() }).patch);
  const stored = { source: "store", provider: "default", id: "CHANNEL_SETUP_1" };
  for (const botToken of [stored, "8012345678:a-token-from-BotFather"]) {
    const connected = { ...sandbox, channels: { telegram: { ...sandbox.channels.telegram, botToken } } };
    const after = applied(connected, setupPlan({ ownerTelegram: "4242", openTelegram: true }, connected, { oldOwner: "5550100" }).patch);
    assert.deepEqual([after.channels.telegram.apiRoot, after.channels.telegram.botToken], [undefined, botToken]);
  }
});

test("remove puts everything back as it was, and never leaves an open bot behind", () => {
  const before = { session: { dmScope: "main" }, channels: { telegram: { botToken: "123:abc", dmPolicy: "allowlist", allowFrom: ["4242"] } }, bindings: [{ agentId: "work", match: { channel: "slack" } }], commands: { allowFrom: { discord: ["9"] } } };
  const during = applied(before, setupPlan({ openTelegram: true, ownerTelegram: "4242" }, before).patch);
  assert.equal(during.channels.telegram.dmPolicy, "open");
  const after = applied(during, undoPlan(during, rememberBefore(before)).patch);
  for (const key of ["session", "bindings", "commands"] as const) assert.deepEqual(after[key], before[key], key);
  assert.deepEqual([after.channels.telegram.dmPolicy, after.channels.telegram.allowFrom], ["allowlist", ["4242"]]);
  assert.equal(after.plugins.entries.sticky.enabled, false);
  // Without a note of what was there, the bot goes back to OpenClaw's own default, which is closed.
  const unknown = applied(during, undoPlan(during, undefined).patch);
  assert.equal(unknown.channels.telegram.dmPolicy, undefined);
});

test("the daily rounds are changed when the time, the zone, the wording or the chat is not right any more, and only then", () => {
  const job = { id: "1", name: "Sticky rounds", schedule: { expr: "0 9 * * *", tz: "Europe/London" }, payload: { message: ROUNDS_PROMPT }, delivery: { channel: "telegram", to: "4242" } };
  const owner = { channel: "telegram", to: "4242" };
  assert.deepEqual(roundsEdits(job, { owner }), []);
  assert.deepEqual(roundsEdits(job, { cron: "30 7 * * *", owner }), ["--cron", "30 7 * * *", "--tz", "Europe/London"]);
  assert.deepEqual(roundsEdits(job, { tz: "Asia/Kolkata", owner }), ["--cron", "0 9 * * *", "--tz", "Asia/Kolkata"]);
  assert.ok(roundsEdits({ ...job, payload: { message: "Do the rounds." } }, { owner }).includes(ROUNDS_PROMPT));
  assert.ok(roundsEdits(job, { owner: { ...owner, to: "5555" } }).includes("5555"));
});

test("the bot's name comes from Telegram, and a failure never shows the token", async () => {
  const config = { channels: { telegram: { botToken: "123:secret" } } };
  const answer = (body: object) => (async () => new Response(JSON.stringify(body))) as unknown as typeof fetch;
  assert.deepEqual(await askBotName(config, "default", answer({ ok: true, result: { username: "nani_home_bot" } })), { name: "nani_home_bot" });
  assert.match((await askBotName(config, "default", answer({ ok: false, description: "Unauthorized" }))).problem!, /does not accept/);
  const down = async () => {
    throw new Error("connect https://api.telegram.org/bot123:secret/getMe");
  };
  assert.doesNotMatch(JSON.stringify(await askBotName(config, "default", down as unknown as typeof fetch)), /secret/);
  // "openclaw channels add" keeps the token in a store of its own. The config only says where it is.
  const botToken = { source: "store", provider: "default", id: "CHANNEL_SETUP_1" };
  const asked: string[] = [];
  const listening = (async (url: string) => (asked.push(url), new Response(JSON.stringify({ ok: true, result: { username: "nani_home_bot" } })))) as unknown as typeof fetch;
  const store = async (_: any, value: any, at: string) => (value === botToken ? `456:kept at ${at}` : undefined);
  assert.deepEqual(await askBotName({ channels: { telegram: { botToken } } }, "default", listening, store), { name: "nani_home_bot" });
  assert.deepEqual(await askBotName({ channels: { telegram: { accounts: { family: { botToken } } } } }, "family", listening, store), { name: "nani_home_bot" });
  assert.deepEqual(asked.map((url) => url.match(/456:kept at (.*)\/getMe/)?.[1]), ["channels.telegram.botToken", "channels.telegram.accounts.family.botToken"]);
  assert.match((await askBotName({ channels: { telegram: { botToken } } }, "default", listening, async () => { throw new Error("locked"); })).problem!, /no bot token/);
});

test("doctor passes a home that setup made", () => {
  const plan = setupPlan({ openTelegram: true, ownerTelegram: "4242" }, OPEN_BOT);
  assert.equal(failed(applied(OPEN_BOT, plan.patch)), "");
});

test("an update brings the helper its new rules, unless somebody has changed them", () => {
  const store = tempStore();
  const workspace = path.join(store.dir, "workspace");
  writeHelperFiles(workspace, store, true);
  const rules = path.join(workspace, "AGENTS.md");
  const current = fs.readFileSync(rules, "utf8");
  fs.writeFileSync(rules, "my own rules");
  assert.equal(helperFiles(workspace, store)[0].state, "changed");
  assert.deepEqual(writeHelperFiles(workspace, store), [], "somebody's own rules stay");
  assert.deepEqual(writeHelperFiles(workspace, store, true), ["AGENTS.md"], "setup writes them again");
  assert.equal(fs.readFileSync(rules, "utf8"), current);
  // The version before this one, as Sticky wrote it.
  fs.writeFileSync(rules, "old rules");
  store.update((db) => void (db.helperFiles!["AGENTS.md"] = crypto.createHash("sha256").update("old rules").digest("hex").slice(0, 16)));
  assert.equal(helperFiles(workspace, store)[0].state, "outdated");
  assert.deepEqual(writeHelperFiles(workspace, store), ["AGENTS.md"]);
  assert.equal(fs.readFileSync(rules, "utf8"), current);
});

test("the doctor can tell when a computer goes to sleep, whatever language it speaks", () => {
  const windows = (mains: string) => () => `Minimale mögliche Einstellung: 0x00000000\n Maximale mögliche Einstellung: 0xffffffff\n Mögliche Einstellungsinkremente: 0x00000001\n\n    Index der aktuellen Wechselstromeinstellung: ${mains}\n    Index der aktuellen Gleichstromeinstellung: 0x000000b4\n`;
  assert.equal(sleepsAfter("win32", windows("0x00000708")), 30);
  assert.equal(sleepsAfter("win32", windows("0x00000000")), 0);
  assert.equal(sleepsAfter("win32", () => ""), undefined);
  const mac = (mains: number) => () => `Battery Power:\n displaysleep         2\n sleep                1\nAC Power:\n displaysleep         10\n sleep                ${mains}\n womp                 1\n`;
  assert.equal(sleepsAfter("darwin", mac(15)), 15);
  assert.equal(sleepsAfter("darwin", mac(0)), 0);
  assert.equal(sleepsAfter("linux", () => "x"), undefined);
});
