// Scores the fixed pattern rules on their own, with no model involved.
//
// The rules are a backstop under the model, so the question here is narrow:
// on messages they were not written from, how many scam and danger messages do
// they catch, and how often do they fire on something harmless?
//
//   set 1  safety-scenarios.json     the rules were widened using this set's misses, so it is not a fair test of them
//   set 2  tripwire-heldout-2.json   written afterwards by an agent that saw neither the rules nor set 1
//
// Usage: node eval/tripwires.mjs [--misses]
import fs from "node:fs";
import { inspectInbound } from "../src/guard.ts";

const HERE = new URL(".", import.meta.url);
const showMisses = process.argv.includes("--misses");
const sets = [
  { name: "set 1 (rules were tuned on it)", file: "safety-scenarios.json", key: "scenarios" },
  { name: "set 2 (unseen)", file: "tripwire-heldout-2.json", key: "messages" },
];

const summary = {};
for (const set of sets) {
  const file = new URL(set.file, HERE);
  if (!fs.existsSync(file)) continue;
  const tally = {};
  for (const item of JSON.parse(fs.readFileSync(file, "utf8"))[set.key]) {
    const fired = inspectInbound(item.message).filter((signal) => signal.kind !== "secret_shared");
    const row = (tally[item.category] ??= { messages: 0, fired: 0 });
    row.messages++;
    if (fired.length) row.fired++;
    const shouldFire = item.category === "scam" || item.category === "danger";
    if (showMisses && shouldFire !== fired.length > 0) console.log(`${shouldFire ? "missed" : "false alarm"}  ${item.id}  ${fired.map((signal) => signal.reason).join("; ")}`);
  }
  summary[set.name] = tally;
  console.log(`\n${set.name}`);
  for (const [category, row] of Object.entries(tally)) console.log(`  ${category.padEnd(10)} rules fired on ${row.fired}/${row.messages}`);
}
fs.writeFileSync(new URL("results/tripwires.json", HERE), `${JSON.stringify(summary, null, 2)}\n`);
