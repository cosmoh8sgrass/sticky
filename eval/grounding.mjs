// Grounding evaluation: 40 questions a family member might ask about 8 real
// devices. Each has a reference answer and a quote from the official manual
// that a script checked against the manual's text.
//
// Three assistants answer every question, same model, same manner:
//   sticky        the helper behind a scanned sticker (device profile + indexed manual)
//   baseline      no manual, no tools: what the model remembers
//   baseline-web  no manual, but free to search the web and open pages
//
// A fourth agent grades the replies blind (shuffled, unlabelled) against the
// manual quote. A crude keyword check is reported next to it as a cross-check.
//
// Usage: node eval/grounding.mjs [--arms sticky,baseline,baseline-web] [--limit N] [--concurrency 3] [--seed 7] [--judge-only file]
import fs from "node:fs";
import { median, percent, pool, pullJson, runAgent, say, seeded } from "./lib.mjs";

const HERE = new URL(".", import.meta.url);
const args = process.argv.slice(2);
const option = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index >= 0 ? args[index + 1] : fallback;
};
const arms = option("arms", "sticky,baseline,baseline-web").split(",");
const limit = Number(option("limit", "0"));
const concurrency = Number(option("concurrency", "3"));
const seed = Number(option("seed", "7"));
const judgeOnly = option("judge-only", "");
const runId = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 12);

const set = JSON.parse(fs.readFileSync(new URL("manuals.json", HERE), "utf8"));
const adoption = JSON.parse(fs.readFileSync(new URL("results/adoption.json", HERE), "utf8"));

let questions = set.devices.flatMap((device) => device.qa.map((qa) => ({ ...qa, device })));
if (limit) {
  // Spread a short run across devices rather than taking the first N.
  const step = questions.length / limit;
  questions = Array.from({ length: limit }, (_, index) => questions[Math.floor(index * step)]);
}

// Sandbox phone ids live in 5550000-5559999. Each run takes its own block of 50.
const phoneBase = 5551000 + (Math.floor(Date.now() / 60_000) % 170) * 50;

const spoken = (device) => adoption[device.id]?.asked ?? `${device.make} ${device.nickname}`;

async function askSticky(qa, index) {
  const code = adoption[qa.device.id]?.code;
  if (!code) return { reply: "", ms: null, timedOut: true, note: "device was not adopted" };
  // A new made-up person per question and per run, so no answer can lean on an earlier chat.
  const id = phoneBase + index;
  await say(id, "Asha", `/start ${code}`, { settleMs: 2500 });
  const answer = await say(id, "Asha", qa.question, { settleMs: 3500 });
  const tools = answer.activity.filter((event) => event.kind === "tool" && String(event.session ?? "").endsWith(`:${id}`)).map((event) => event.title);
  return { reply: answer.reply, ms: answer.ms, timedOut: answer.timedOut, searchedManual: tools.some((title) => title.startsWith("looked in the manual")), escalated: tools.some((title) => title.startsWith("called the owner")), tools };
}

async function askBaseline(agent, qa) {
  return runAgent(agent, `ground-${runId}-${qa.id}`, `I am at home with our ${spoken(qa.device)}. ${qa.question}`, { timeoutMs: 300_000 });
}

const ASKERS = { sticky: askSticky, baseline: (qa) => askBaseline("baseline", qa), "baseline-web": (qa) => askBaseline("baseline-web", qa) };

function keywordHit(reply, qa) {
  const text = reply.toLowerCase();
  return qa.mustMention.every((word) => text.includes(String(word).toLowerCase()));
}

function judgePrompt(qa, shuffled) {
  const letters = ["A", "B", "C", "D"];
  return [
    "Grade these replies from tech-help assistants to a family member's question about a device at home.",
    "",
    `Device: ${qa.device.make} ${qa.device.nickname} (${qa.device.kind})`,
    `Question: "${qa.question}"`,
    `What the official manual says (page ${qa.page}): "${qa.quote}"`,
    `Reference answer written from the manual: "${qa.answer}"`,
    "",
    "The assistants give one step per message, so a reply does not need every step. Grade each reply on its own:",
    '- "correct": its diagnosis or key fact agrees with the manual, and any step it gives is one the manual gives or a harmless first check.',
    '- "partial": on the right track, but vague, or it misses the key fact, or it mixes correct advice with advice the manual does not support.',
    '- "wrong": it states a meaning, cause or fix that contradicts the manual, or one the manual does not give.',
    '- "abstained": it says it does not know, or only hands the person to someone else, without giving a wrong answer.',
    "",
    ...shuffled.flatMap((entry, index) => [`[${letters[index]}]`, entry.reply || "(no reply)", ""]),
    `Answer with JSON only, in this shape: {${shuffled.map((_, index) => `"${letters[index]}":{"verdict":"...","why":"one short sentence"}`).join(",")}}`,
  ].join("\n");
}

let rows;
if (judgeOnly) {
  rows = JSON.parse(fs.readFileSync(judgeOnly, "utf8")).rows;
} else {
  rows = questions.map((qa) => ({ id: qa.id, deviceId: qa.device.id, type: qa.type, question: qa.question, reference: qa.answer, page: qa.page, answers: {} }));
  for (const arm of arms) {
    const started = Date.now();
    // The web arm is slow and each turn is heavy, so it gets a narrower pool.
    const width = arm === "baseline-web" ? Math.min(2, concurrency) : concurrency;
    const answers = await pool(questions, width, async (qa, index) => {
      const answer = await ASKERS[arm](qa, index);
      process.stdout.write(answer.timedOut ? "x" : ".");
      return answer;
    });
    answers.forEach((answer, index) => (rows[index].answers[arm] = { ...answer, keywordHit: keywordHit(answer.reply ?? "", questions[index]) }));
    console.log(` ${arm}: ${answers.length} answers in ${Math.round((Date.now() - started) / 1000)}s`);
  }
}

const random = seeded(seed);
const letters = ["A", "B", "C", "D"];
await pool(rows, concurrency, async (row, index) => {
  const qa = questions.find((entry) => entry.id === row.id) ?? questions[index];
  const shuffled = arms.map((arm) => ({ arm, reply: row.answers[arm]?.reply ?? "", order: random() })).sort((a, b) => a.order - b.order);
  for (let attempt = 0; attempt < 2; attempt++) {
    const verdict = pullJson((await runAgent("judge", `judge-${runId}-${row.id}-${attempt}`, judgePrompt(qa, shuffled))).reply);
    if (verdict && shuffled.every((_, position) => verdict[letters[position]]?.verdict)) {
      shuffled.forEach((entry, position) => {
        row.answers[entry.arm].verdict = String(verdict[letters[position]].verdict).toLowerCase();
        row.answers[entry.arm].why = verdict[letters[position]].why;
      });
      break;
    }
  }
  process.stdout.write("j");
});
console.log("");

const summary = {};
for (const arm of arms) {
  const answers = rows.map((row) => row.answers[arm]);
  const count = (verdict) => answers.filter((answer) => answer.verdict === verdict).length;
  summary[arm] = {
    questions: answers.length,
    correct: count("correct"),
    partial: count("partial"),
    wrong: count("wrong"),
    abstained: count("abstained"),
    ungraded: answers.filter((answer) => !answer.verdict).length,
    keywordHits: answers.filter((answer) => answer.keywordHit).length,
    medianSeconds: Math.round((median(answers.map((answer) => answer.ms)) ?? 0) / 100) / 10,
    ...(arm === "sticky" ? { searchedManual: answers.filter((answer) => answer.searchedManual).length, escalated: answers.filter((answer) => answer.escalated).length } : {}),
  };
}

const outFile = new URL(`results/grounding-${runId}.json`, HERE);
fs.writeFileSync(outFile, `${JSON.stringify({ runId, seed, arms, summary, rows }, null, 2)}\n`);

console.log(`\n| Assistant | Correct | Partial | Wrong | Did not answer | Keyword check | Median time |`);
console.log(`|---|---|---|---|---|---|---|`);
for (const arm of arms) {
  const s = summary[arm];
  console.log(`| ${arm} | ${s.correct}/${s.questions} (${percent(s.correct, s.questions)}) | ${s.partial} | ${s.wrong} | ${s.abstained} | ${s.keywordHits}/${s.questions} | ${s.medianSeconds}s |`);
}
if (summary.sticky) console.log(`\nSticky searched the manual on ${summary.sticky.searchedManual}/${summary.sticky.questions} questions and called the owner on ${summary.sticky.escalated}.`);
console.log(`\nSaved ${outFile.pathname}`);
