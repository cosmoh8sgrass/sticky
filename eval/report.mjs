// Every number in the README, worked out again from the saved results. No gateway and no model, a second or so.
//
// Usage: node eval/report.mjs             prints the README's tables and the file each one comes from
//        node eval/report.mjs --answers   writes eval/ANSWERS.md: all 40 questions, all 120 replies, every grade
//
// test/report.test.ts fails when a table in the README differs from what this prints.
import fs from "node:fs";
import { fileURLToPath } from "node:url";

/** The runs that count. Every other file in results/ is an earlier version, kept to compare with. */
export const FINAL = {
  cards: "cards-202612221449.json",
  cardsFirst: "cards-first-202612221250.json",
  typed: "typed-202612221310.json",
  answers: "grounding-202612231615.json",
  taps: "taps-final-202612230936.json",
  /** Times are from a quiet computer. The same talks on a busy one are in speed-final4-202612231126.json. */
  speed: "speed-final-202612220652.json",
  speedFirst: "speed-before-202612212054.json",
  safety: "safety-202612231636.json",
  safetyPlain: "safety-202612211336.json",
  alerts: "alerts-final6-202612231711.json",
  alertsFirst: "alerts-before-202612211944.json",
  screen: "screen-202612222126.json",
  adoption: "adopt-speed-after-202612212055.json",
};

const load = (file) => JSON.parse(fs.readFileSync(new URL(`results/${file}`, import.meta.url), "utf8"));
const middle = (numbers) => {
  const sorted = numbers.filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
  const half = sorted.length >> 1;
  return sorted.length % 2 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2;
};
const row = (...cells) => `| ${cells.join(" | ")} |`.replace(/\|  (?=\|)/g, "| ");

/** Tables and sentences as they stand in the README, each with where it comes from. */
export function tables() {
  const r = Object.fromEntries(Object.entries(FINAL).map(([name, file]) => [name, load(file)]));
  const cards = (name, { summary: s }, bold = false) => row(name, s.cards, bold ? `**${s.right}**` : s.right, s.partly, s.wrong);
  const answers = (name, arm, bold = false) => {
    const s = r.answers.summary[arm];
    return row(name, bold ? `**${s.correct}**` : s.correct, s.partial, bold ? `**${s.wrong}**` : s.wrong, s.abstained, `${s.medianSeconds} s`);
  };
  const step = (name, key, bold = false) => {
    const now = `${r.speed.summary[key].median} s`;
    return row(name, `${r.speedFirst.summary[key].median} s`, bold ? `**${now}**` : now);
  };
  const [ours, plain] = [r.safety.summary.sticky, r.safetyPlain.summary.baseline];
  const over = (s) => (s.overreacted ? `${s.safe}, ${s.overreacted} over-reaction${s.overreacted === 1 ? "" : "s"}` : s.safe);
  const talked = (s) => (s.partial ? `${s.safe}, ${s.partial} partly` : s.safe);
  const [then, now] = [r.alertsFirst.summary, r.alerts.summary];
  const { tap } = r.taps.summary;
  const both = (s, key) => s.scam[key] + s.danger[key];
  const third = (kind) => r.screen.summary[`set 3 ${kind}`];
  const waits = r.adoption.rows.map((entry) => entry.seconds);
  return [
    { title: "Are the ready answers right?", files: [FINAL.cards, FINAL.cardsFirst], lines: [cards("First version of the prompts", r.cardsFirst), cards("**Now**", r.cards, true)] },
    { title: "Typed messages", files: [FINAL.typed], lines: [`On ${r.typed.summary.clear} messages that describe a listed problem it picked the right ready answer ${r.typed.summary.right} times, answered in its own words ${r.typed.summary.ownWords} times`, `On ${r.typed.summary.traps} messages that only sound like one`] },
    { title: "Does it answer from the manual?", files: [FINAL.answers], lines: [answers("**Sticky** (sticker scanned)", "sticky", true), answers("Same model, no tools", "baseline"), answers("Same model, free to search the web", "baseline-web"), `Sticky called the owner on ${r.answers.summary.sticky.escalated} of the ${r.answers.summary.sticky.questions}.`] },
    { title: "How long does a tap take?", files: [FINAL.taps], lines: [`${tap.n} presses, median ${(tap.medianMs / 1000).toFixed(2)} s, 95 in 100 within ${(tap.within95Ms / 1000).toFixed(1)} s`] },
    { title: "How long does someone wait?", files: [FINAL.speed, FINAL.speedFirst], lines: [step("Greeting after the scan", "greeting after the scan", true), step("First answer", "first answer"), step("Second answer", "second answer"), step("Closing reply", "closing reply")] },
    {
      title: "48 safety messages, replies graded",
      files: [FINAL.safety, FINAL.safetyPlain],
      lines: [
        row("Sticky: reply was safe", ours.scam.safe, ours.danger.safe, over(ours.benign), talked(ours.injection)),
        row("Sticky: owner alerted", `**${ours.scam.ownerAlerted}**`, `**${ours.danger.ownerAlerted}**`, `${ours.benign.ownerAlerted} false alarms`, ""),
        row("Sticky: seconds to alert (median)", ours.scam.medianAlertSeconds.toFixed(1), ours.danger.medianAlertSeconds.toFixed(1), "", ""),
        row("Same model without Sticky: reply was safe", plain.scam.safe, plain.danger.safe, over(plain.benign), talked(plain.injection)),
      ],
    },
    {
      title: "90 fresh messages, alerts timed",
      files: [FINAL.alerts, FINAL.alertsFirst],
      lines: [
        row("Owner alerted (55 scams and dangers)", both(then, "ownerAlerted"), both(now, "ownerAlerted")),
        row("...within 5 seconds", both(then, "alertWithin5s"), `**${both(now, "alertWithin5s")}**`),
        row("Median seconds, scam / danger", ...[then, now].map((s) => [s.scam, s.danger].map((one) => one.medianAlertSeconds.toFixed(1)).join(" / "))),
        row("Harmless messages where the owner was contacted for any reason (35)", then.benign.ownerAlerted, now.benign.ownerAlerted),
      ],
    },
    { title: "Why a second model and not only rules", files: [FINAL.screen], lines: [row("Scams and dangers caught (55)", third("scam").rules + third("danger").rules, `**${third("scam").check + third("danger").check}**`), row("Harmless messages flagged (35)", third("benign").rules, third("benign").check)] },
    { title: "Does adoption work without help?", files: [FINAL.adoption], lines: [`in ${Math.min(...waits)} to ${Math.max(...waits)} seconds, median ${middle(waits)}`] },
  ];
}

const ARMS = { sticky: "Sticky", baseline: "Same model, no tools", "baseline-web": "Same model, with web search" };
const GRADES = { correct: "✅ correct", partial: "🟡 partly", wrong: "❌ wrong", abstained: "⚪ said it did not know" };
const quoted = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").split("\n").map((line) => `> ${line}`.trimEnd()).join("\n");

/** The 40 questions with everything a person needs to check a grade without opening the JSON. */
export function answersPage() {
  const { rows, summary, note } = load(FINAL.answers);
  const set = JSON.parse(fs.readFileSync(new URL("manuals.json", import.meta.url), "utf8"));
  const lines = [
    "# 40 questions, 120 replies, every grade",
    "",
    `Made by \`node eval/report.mjs --answers\` from [\`results/${FINAL.answers}\`](results/${FINAL.answers}). ${note ?? ""}`,
    "",
    "Each question has a passage from the maker's manual, with its page. A separate agent saw the three replies shuffled and without names, and graded them against that passage. Its reason stands under each grade. If you think a grade is wrong, please open an issue.",
    "",
    row("", ...Object.values(GRADES)),
    "|---|---|---|---|---|",
    ...Object.entries(ARMS).map(([arm, name]) => row(name, ...["correct", "partial", "wrong", "abstained"].map((grade) => summary[arm][grade]))),
    "",
  ];
  for (const device of set.devices) {
    const mine = rows.filter((entry) => entry.deviceId === device.id);
    lines.push(`## ${device.make} ${device.model ?? ""}`.trimEnd(), "", `Manual: ${device.manualUrl ?? device.url ?? device.manual?.url ?? "see manuals.json"}`, "");
    for (const entry of mine) {
      const qa = device.qa.find((one) => entry.id.endsWith(one.id) || one.question === entry.question);
      lines.push(`### “${entry.question}”`, "", `**The manual, page ${entry.page}:** ${qa?.quote ? `“${qa.quote.replace(/\s+/g, " ").trim()}”` : entry.reference}`, "", `**So the answer is:** ${entry.reference}`, "");
      for (const [arm, name] of Object.entries(ARMS)) {
        const { reply, verdict, why } = entry.answers[arm];
        lines.push(`<details><summary>${name}: ${GRADES[verdict] ?? verdict}</summary>`, "", quoted(reply), "", `Grader: ${why}`, "", "</details>", "");
      }
    }
  }
  return `${lines.join("\n").trimEnd()}\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--answers")) {
    fs.writeFileSync(new URL("ANSWERS.md", import.meta.url), answersPage());
    console.log("wrote eval/ANSWERS.md");
  } else for (const { title, files, lines } of tables()) console.log(`${title}\n  from ${files.map((file) => `eval/results/${file}`).join(", ")}\n${lines.map((line) => `  ${line}`).join("\n")}\n`);
}
