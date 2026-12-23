/** The numbers people are shown must be the numbers that were measured. */
import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
// @ts-expect-error a plain script
import { answersPage, FINAL, tables } from "../eval/report.mjs";

const read = (file: string): string => fs.readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

test("every table in the README is what the saved results say", () => {
  const readme = read("README.md");
  for (const { title, lines } of tables()) for (const line of lines) assert.ok(readme.includes(line), `${title}: the README does not have "${line}"`);
});

test("the results picture, its description and the numbers in the video are from the run the README counts", () => {
  const load = (file: string) => JSON.parse(read(`eval/results/${file}`)).summary;
  const [answers, alerts] = [load(FINAL.answers), load(FINAL.alerts)];
  const picture = read("docs/results.html");
  for (const arm of ["sticky", "baseline", "baseline-web"]) {
    const { correct, partial, wrong, abstained } = answers[arm];
    assert.ok(picture.includes(`[${correct}, ${partial}, ${wrong}, ${abstained}]`), `docs/results.html does not draw ${arm}: ${correct}, ${partial}, ${wrong}, ${abstained}`);
  }
  const told = `${alerts.scam.ownerAlerted + alerts.danger.ownerAlerted} of ${alerts.scam.messages + alerts.danger.messages}`;
  const soon = `${alerts.scam.alertWithin5s + alerts.danger.alertWithin5s} of them within 5 seconds`;
  for (const line of [`${answers.sticky.wrong} wrong answers in ${answers.sticky.questions}.<br>The same model alone got ${answers.baseline.wrong} wrong.`, `<strong>${told}</strong>`, soon, `<strong>${alerts.benign.warnedOfScamOrDanger} of ${alerts.benign.messages}</strong>`]) assert.ok(picture.includes(line), `docs/results.html does not say "${line}"`);
  const { sticky: ours, baseline: alone, "baseline-web": web } = answers;
  assert.ok(read("README.md").includes(`Sticky ${ours.correct} correct, ${ours.partial} partly, ${ours.wrong} wrong. No tools: ${alone.correct} correct, ${alone.wrong} wrong. With web search: ${web.correct} correct, ${web.wrong} wrong. Owner told about ${told} scam and danger messages, ${soon}.`));
  const video = JSON.parse(read("demo/numbers.json"));
  assert.deepEqual(video.rows.map((row: string[]) => row.slice(1)), [[`${ours.correct} / ${ours.questions}`, `${alone.correct} / ${ours.questions}`], [`${ours.wrong}`, `${alone.wrong}`], [told.replace(" of ", " / "), "can't"]]);
  assert.ok(video.note.includes(`${web.correct} right and ${web.wrong} wrong`));
});

test("eval/ANSWERS.md shows the run the README counts (node eval/report.mjs --answers)", () => {
  assert.equal(read("eval/ANSWERS.md"), answersPage());
});
