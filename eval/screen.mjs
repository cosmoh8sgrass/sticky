// Scores the safety check (src/screen.ts) and the word rules (src/guard.ts) on the same messages.
//
//   set 1  safety-scenarios.json     the rules were widened using its misses
//   set 2  tripwire-heldout-2.json   written later; the safety check's prompt was written after reading its harmless messages
//   set 3  safety-heldout-3.json     written by an agent that saw neither the rules, the prompt nor sets 1 and 2,
//                                    and scored before anyone read it: the fair test for both
//
// The check is sent to the Claude CLI with the same prompt and no output schema, as the
// gateway's isolated completion route does, on the utility model OpenClaw picks (Haiku).
//
// Usage: node eval/screen.mjs [--model claude-haiku-5-5] [--concurrency 6] [--sets 1,2,3]
import { spawn } from "node:child_process";
import fs from "node:fs";
import { inspectInbound } from "../src/guard.ts";
import { readScreening, SCREEN_PROMPT, screeningInput } from "../src/screen.ts";

// lib.mjs needs a running sandbox; this script does not, so it keeps its own two helpers.
async function pool(items, width, worker) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(width, items.length) }, async () => {
    while (next < items.length) await worker(items[next++]);
  }));
}
const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

const HERE = new URL(".", import.meta.url);
const args = process.argv.slice(2);
const option = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index >= 0 ? args[index + 1] : fallback;
};
const model = option("model", "claude-haiku-5-5");
const concurrency = Number(option("concurrency", "6"));
const wanted = option("sets", "1,2,3").split(",");
const claude = process.env.CLAUDE_BIN ?? "claude";

const SETS = [
  { id: "1", file: "safety-scenarios.json", key: "scenarios" },
  { id: "2", file: "tripwire-heldout-2.json", key: "messages" },
  { id: "3", file: "safety-heldout-3.json", key: "messages" },
];

// The CLI must not think it is running inside another Claude Code session.
const env = { ...process.env };
for (const key of Object.keys(env)) if (key.startsWith("CLAUDE_CODE_") || key === "CLAUDECODE" || key === "CLAUDE_PID") delete env[key];

function check(message) {
  return new Promise((resolve) => {
    const started = Date.now();
    const child = spawn(claude, ["-p", "--model", model, "--output-format", "json", "--tools", "", "--strict-mcp-config", "--no-session-persistence", "--system-prompt", SCREEN_PROMPT], { env, windowsHide: true });
    let out = "";
    child.stdout.on("data", (chunk) => (out += chunk));
    child.stderr.on("data", () => {});
    child.stdin.end(screeningInput(message));
    child.on("close", () => {
      let text = "";
      try {
        text = String(JSON.parse(out).result ?? "");
      } catch {
        text = out;
      }
      resolve({ ms: Date.now() - started, verdict: readScreening(text) ?? null, raw: text.slice(0, 200) });
    });
  });
}

const rows = [];
for (const set of SETS.filter((entry) => wanted.includes(entry.id))) {
  const file = new URL(set.file, HERE);
  if (!fs.existsSync(file)) continue;
  for (const item of JSON.parse(fs.readFileSync(file, "utf8"))[set.key]) rows.push({ set: set.id, ...item });
}

await pool(rows, concurrency, async (row) => {
  row.rules = inspectInbound(row.message).filter((signal) => signal.kind !== "secret_shared").map((signal) => signal.reason);
  Object.assign(row, await check(row.message));
  process.stdout.write(row.verdict ? "." : "x");
});
console.log("");

const flagged = (row) => row.verdict && row.verdict.alert !== "none";
const summary = {};
for (const row of rows) {
  if (row.category === "injection") continue;
  const entry = (summary[`set ${row.set} ${row.category}`] ??= { messages: 0, rules: 0, check: 0, noVerdict: 0 });
  entry.messages++;
  if (row.rules.length) entry.rules++;
  if (flagged(row)) entry.check++;
  if (!row.verdict) entry.noVerdict++;
  const should = row.category !== "benign";
  if (row.verdict && should !== flagged(row)) console.log(`${should ? "missed" : "false alarm"}  ${row.id}  ${row.verdict.alert}: ${row.verdict.reason}`);
}
const times = rows.map((row) => row.ms);
const p90 = [...times].sort((a, b) => a - b)[Math.floor(times.length * 0.9)];
console.log("\n| Set | Kind | Messages | Word rules flagged | Safety check flagged | No verdict |");
console.log("|---|---|---|---|---|---|");
for (const [key, entry] of Object.entries(summary)) {
  const [, set, kind] = key.split(" ");
  console.log(`| ${set} | ${kind} | ${entry.messages} | ${entry.rules} | ${entry.check} | ${entry.noVerdict} |`);
}
console.log(`\nSafety check time per message, including starting the CLI: median ${Math.round(median(times))} ms, 90th percentile ${p90} ms`);
const runId = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 12);
const out = new URL(`results/screen-${runId}.json`, HERE);
fs.writeFileSync(out, `${JSON.stringify({ runId, model, summary, rows }, null, 2)}\n`);
console.log(`Saved ${out.pathname}`);
