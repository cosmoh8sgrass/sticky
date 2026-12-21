// How long does a family member wait? Plays the same short conversations through the sandbox
// and times each reply from the moment the message is sent to the moment the answer lands.
//
// Usage: node eval/speed.mjs [--repeat 3] [--label after] [--typing 5000] [--show]
//   --typing  how long the "person" takes to type after reading a reply, in ms
import fs from "node:fs";
import { median, say, sleep, stickyState } from "./lib.mjs";

const HERE = new URL(".", import.meta.url);
const args = process.argv.slice(2);
const option = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index >= 0 ? args[index + 1] : fallback;
};
const repeat = Number(option("repeat", "3"));
const label = option("label", "run");
const typing = Number(option("typing", "5000"));
const show = args.includes("--show");

const adoption = JSON.parse(fs.readFileSync(new URL("results/adoption.json", HERE), "utf8"));
const TALKS = [
  { device: "epson-l3250-printer", turns: ["Hi, Asha here. The light with the paper picture keeps flashing and nothing prints", "i pulled a sheet out from the back but the light is still flashing", "yes!! its printing now thank you so much"] },
  { device: "lg-fhp1209-washer", turns: ["namaste main Asha. machine pe dE likha aa raha hai aur start nahi ho rahi", "haan darwaza theek se band nahi tha, dobara band kiya par abhi bhi dE hai", "ab chal gayi! shukriya"] },
  { device: "kent-grand-plus-b-purifier", turns: ["This is Asha. How often should the filters be changed?", "ok and how do i know when it is time", "thank you, thats all"] },
];
const STEPS = ["greeting after the scan", "first answer", "second answer", "closing reply"];

const phoneBase = 5556000 + (Math.floor(Date.now() / 60_000) % 90) * 20;
const rows = [];
let count = 0;
for (let round = 0; round < repeat; round++) {
  for (const talk of TALKS) {
    const id = phoneBase + count++;
    const times = [];
    let sent = [`/start ${adoption[talk.device].code}`, ...talk.turns];
    for (const [step, message] of sent.entries()) {
      if (step > 0) await sleep(typing);
      const answer = await say(id, "Family", message, { settleMs: 1500 });
      times.push(answer.ms);
      rows.push({ talk: talk.device, round, step: STEPS[step], message, seconds: answer.ms == null ? null : Math.round(answer.ms / 100) / 10, replies: answer.replies.length, reply: answer.reply, tools: answer.activity.filter((event) => event.kind === "tool" && String(event.session ?? "").endsWith(`:${id}`)).map((event) => event.title) });
      if (show) console.log(`\n> ${message}\n[${((answer.ms ?? 0) / 1000).toFixed(1)} s] ${answer.reply}`);
    }
    // The case log is written a few seconds after the last reply.
    await sleep(7000);
    const state = await stickyState();
    const log = (state.cases ?? []).filter((c) => String(c.sessionKey ?? "").endsWith(`:${id}`));
    const person = Object.values(state.people ?? {}).find((p) => String(p.key).endsWith(`:${id}`));
    rows.push({ talk: talk.device, round, step: "case log", name: person?.name ?? null, cases: log.map((c) => ({ problem: c.problem, steps: c.steps, status: c.status, resolution: c.resolution })) });
    if (show) console.log(JSON.stringify(rows.at(-1), null, 1));
    else process.stdout.write(".");
  }
}
console.log("");

const summary = {};
for (const step of STEPS) {
  const group = rows.filter((row) => row.step === step);
  const seconds = group.map((row) => row.seconds);
  summary[step] = { n: group.length, median: median(seconds), slowest: Math.max(...seconds.map((value) => value ?? Infinity)) };
}
console.log("| Step | Median | Slowest |\n|---|---|---|");
for (const [step, s] of Object.entries(summary)) console.log(`| ${step} | ${s.median} s | ${s.slowest} s |`);
const runId = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 12);
const out = new URL(`results/speed-${label}-${runId}.json`, HERE);
fs.writeFileSync(out, `${JSON.stringify({ runId, label, typing, summary, rows }, null, 2)}\n`);
console.log(`Saved ${out.pathname}`);
