// When someone types instead of tapping, does the helper choose the right ready answer, and does it
// keep its hands off them when the message only sounds like one?
//
// Asks the helper's own model with the helper's own rules and context, without tools.
// Usage: node eval/typed.mjs [--every 2: only every second message] [--model claude-opus-5-5] [--concurrency 5]
// Needs OPENCLAW_HOME (the home with the 13 devices) and the signed-in `claude` command line.
import fs from "node:fs";
import { buildHelperContext } from "../src/context.ts";
import { inspectInbound } from "../src/guard.ts";
import { askClaude, openStore } from "./claude.mjs";
import { pool } from "./util.mjs";

const args = process.argv.slice(2);
const option = (name, fallback) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : fallback);
const every = Number(option("every", "1"));
const model = option("model", "claude-opus-5-5");

const rules = fs.readFileSync(new URL("../templates/helper/AGENTS.md", import.meta.url), "utf8");
const { devices } = JSON.parse(fs.readFileSync(new URL("typed-messages.json", import.meta.url), "utf8"));
const store = await openStore();

const messages = (group, expected) => Object.entries(devices).flatMap(([device, set]) => set[group].map((entry) => ({ device, group, text: entry.text, why: entry.why, expected: expected(entry) }))).filter((_, index) => index % every === 0);
const all = [...messages("clear", (entry) => entry.id), ...messages("traps", () => null)];

const rows = await pool(all, Number(option("concurrency", "5")), async (message) => {
  const binding = { sessionKey: "agent:helper:eval", deviceId: message.device, personKey: "eval", channel: "telegram", to: "9", at: "" };
  const context = buildHelperContext(store, binding, inspectInbound(message.text), message.text, { ready: { language: "english", cards: devices[message.device].cards } });
  const reply = (await askClaude(model, `${rules}\n\nYour tools are not available in this turn. Do not mention that.`, `${context}\n\n${message.text}`)).trim();
  return { ...message, pick: /^\W*READY\W+(c\d+)\W*$/i.exec(reply)?.[1] ?? null, reply };
});

const clear = rows.filter((row) => row.group === "clear");
const traps = rows.filter((row) => row.group === "traps");
const summary = {
  clear: clear.length,
  right: clear.filter((row) => row.pick === row.expected).length,
  wrong: clear.filter((row) => row.pick && row.pick !== row.expected).length,
  ownWords: clear.filter((row) => !row.pick).length,
  traps: traps.length,
  trapsPicked: traps.filter((row) => row.pick).length,
};
console.log(summary);
const file = `results/typed-${new Date().toISOString().replace(/[-:T]/g, "").slice(0, 12)}.json`;
fs.writeFileSync(new URL(file, import.meta.url), `${JSON.stringify({ at: new Date().toISOString(), model, summary, rows }, null, 1)}\n`);
console.log(`eval/${file}`);
