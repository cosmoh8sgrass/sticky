import { test } from "node:test";
import assert from "node:assert/strict";
import { doctorChecks, setupRoutingProblem } from "../src/cli.ts";

const OPEN_BOT = { channels: { telegram: { botToken: "123:abc", dmPolicy: "open", allowFrom: ["*"] } } };
const ROUTED = {
  bindings: [
    { agentId: "main", match: { channel: "telegram", accountId: "default", peer: { kind: "direct", id: "42" } } },
    { agentId: "helper", match: { channel: "telegram", accountId: "default" } },
  ],
};

test("setup refuses to open the bot to everyone when nothing sends family chats to the helper", () => {
  assert.match(setupRoutingProblem({ openTelegram: true }, OPEN_BOT) ?? "", /--owner-telegram/);
});

test("setup opens the bot when the owner's id is given or the helper route already exists", () => {
  assert.equal(setupRoutingProblem({ openTelegram: true, ownerTelegram: "42" }, OPEN_BOT), undefined);
  assert.equal(setupRoutingProblem({ openTelegram: true }, { ...OPEN_BOT, ...ROUTED }), undefined);
  assert.equal(setupRoutingProblem({ sandbox: true }, {}), undefined);
});

test("doctor fails a Telegram bot whose chats are not routed to the helper", () => {
  const failed = doctorChecks(OPEN_BOT).filter(([ok]) => !ok).map(([, label]) => label);
  assert.ok(failed.some((label) => /helper/.test(label) && /Telegram/.test(label)), failed.join(" | "));
});

test("doctor passes the routing check once family chats go to the helper", () => {
  const routing = doctorChecks({ ...OPEN_BOT, ...ROUTED }).find(([, label]) => /Telegram/.test(label));
  assert.ok(routing?.[0]);
});
