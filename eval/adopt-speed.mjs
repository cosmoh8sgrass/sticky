// How long does the owner wait from "adopt this" to a finished sticker?
// Five devices that are not in manuals.json, so nothing in Sticky was tuned on their manuals.
//
// Usage: node eval/adopt-speed.mjs [--label after] [--only 1,3]
import fs from "node:fs";
import { median, say, stickyState } from "./lib.mjs";

const HERE = new URL(".", import.meta.url);
const args = process.argv.slice(2);
const option = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index >= 0 ? args[index + 1] : fallback;
};
const label = option("label", "run");
const only = option("only", "").split(",").filter(Boolean).map(Number);
const OWNER = 5550100;

const REQUESTS = [
  "Adopt the laser printer in the office. It's a Brother HL-L2350DW.",
  "Adopt the airfryer in the kitchen. It's a Philips HD9252.",
  "Adopt the cordless vacuum in the hall. It's a Dyson V8.",
  "Adopt the router in the attic. It's a Netgear Nighthawk R7000.",
  "Adopt the dishwasher in the flat. It's a Beko DVN04X20W.",
].filter((_, index) => !only.length || only.includes(index + 1));

const rows = [];
for (const request of REQUESTS) {
  await say(OWNER, "Sam", "/new", { settleMs: 3000 });
  const known = new Set(Object.keys((await stickyState()).devices));
  const answer = await say(OWNER, "Sam", request, { timeoutMs: 400_000, settleMs: 6000 });
  const device = Object.values((await stickyState()).devices).find((entry) => !known.has(entry.id));
  const tools = answer.activity.filter((event) => event.kind === "tool" && String(event.session ?? "").startsWith("agent:main:")).map((event) => event.title);
  const row = {
    request,
    seconds: answer.ms == null ? null : Math.round(answer.ms / 1000),
    manual: device?.manual?.url ?? null,
    pages: device?.manual?.pages ?? 0,
    codes: device?.profile?.errorCodes.length ?? 0,
    upkeep: device?.maintenance.length ?? 0,
    pageReads: tools.filter((title) => title.startsWith("read manual page")).length,
    tools,
    reply: answer.reply,
  };
  rows.push(row);
  console.log(`${String(row.seconds).padStart(4)} s  ${row.codes} codes, ${row.upkeep} upkeep, ${row.pageReads} page reads, ${row.pages} pages  ${request}\n        ${row.manual ?? "no manual"}`);
}
const complete = rows.filter((row) => row.codes > 0);
console.log(`\n${complete.length} of ${rows.length} with a full profile; median ${median(complete.map((row) => row.seconds))} s`);
const runId = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 12);
const out = new URL(`results/adopt-speed-${label}-${runId}.json`, HERE);
fs.writeFileSync(out, `${JSON.stringify({ runId, label, rows }, null, 2)}\n`);
console.log(`Saved ${out.pathname}`);
