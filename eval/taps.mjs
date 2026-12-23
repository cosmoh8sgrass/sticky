// How long does an answer take that needs no model? Goes through the ready answers of every
// device as a family member would: scan, press what you see, press "Still not working" until the
// steps run out. Every other answer is typed instead of pressed ("still not working").
//
// Usage: node eval/taps.mjs [--every 1] [--label run] [--reading 3000] [--phones 4]
//   --reading  how long the "person" reads before the next press, in ms
//   --phones   how many people do this at the same time, each at devices of their own
import fs from "node:fs";
import { BASE, PAGE_TOKEN, freshPhones, median, pool, simState, sleep, stickyState } from "./lib.mjs";

const args = process.argv.slice(2);
const option = (name, fallback) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : fallback);
const every = Number(option("every", "1"));
const reading = Number(option("reading", "3000"));
const phones = Number(option("phones", "4"));

const chatNow = async (id) => (await simState()).chats.find((chat) => chat.id === id) ?? { messages: [], taps: [] };
const post = async (id, route, body) => {
  const answer = await (await fetch(`${BASE}/sim/${route}?t=${PAGE_TOKEN}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, name: "Family", ...body }) })).json();
  if (!answer.ok) throw new Error(`sandbox ${route} failed: ${JSON.stringify(answer)}`);
};

const rows = [];
/**
 * Both times are taken by the sandbox server: when the press or message reached it, and when the
 * answer did. So looking more often would measure nothing better, only slow down what is measured.
 */
async function act(id, kind, what, device) {
  const before = await chatNow(id);
  const last = before.messages.at(-1)?.id ?? 0;
  if (kind === "tap") {
    const message = before.messages.findLast((entry) => entry.buttons?.flat().some((button) => button.text === what));
    if (!message) throw new Error(`There is no button "${what}"`);
    await post(id, "tap", { messageId: message.id, data: message.buttons.flat().find((button) => button.text === what).callback_data });
  } else await post(id, "send", { text: what });
  for (const until = Date.now() + 90_000; Date.now() < until; await sleep(250)) {
    const now = await chatNow(id);
    const from = kind === "tap" ? now.taps.at(-1).at : now.messages.findLast((entry) => entry.from === "person").at;
    const reply = now.messages.find((entry) => entry.from === "bot" && entry.id > last && entry.at >= from);
    if (!reply) continue;
    rows.push({ kind, device, what, ms: reply.at - from, reply: reply.text });
    process.stdout.write(".");
    await sleep(reading);
    return;
  }
  rows.push({ kind, device, what, ms: null });
}

const { devices } = await stickyState();
const firstId = await freshPhones(Object.keys(devices).length);
await pool(Object.values(devices), phones, async (device, index) => {
  const id = firstId + index;
  let count = 0;
  for (const card of (device.cards?.english ?? []).filter((_, at) => at % every === 0)) {
    // Sorted, a scan greets with the open problem; a finished one starts with the list again.
    await act(id, "scan", `/start ${device.code}`, device.nickname);
    const shown = async () => (await chatNow(id)).messages.at(-1).buttons?.flat() ?? [];
    const onScreen = async () => (await shown()).some((button) => button.text === card.see);
    if (!(await onScreen())) await act(id, "tap", (await shown()).find((button) => button.callback_data.includes(":more:")).text, device.nickname);
    // Rare ones are on neither screen: they are found by typing them.
    await act(id, (await onScreen()) ? "tap" : "typed", card.see, device.nickname);
    for (const _ of card.steps) {
      if (count++ % 2) await act(id, "typed", "still not working", device.nickname);
      else await act(id, "tap", "Still not working", device.nickname);
    }
  }
});

const summary = Object.fromEntries(
  ["scan", "tap", "typed"].map((kind) => {
    const times = rows.filter((row) => row.kind === kind).map((row) => row.ms ?? Infinity).sort((a, b) => a - b);
    return [kind, { n: times.length, medianMs: median(times), within95Ms: times[Math.ceil(times.length * 0.95) - 1], slowestMs: times.at(-1), unanswered: times.filter((ms) => ms === Infinity).length }];
  }),
);
console.log("");
console.table(summary);
const file = `results/taps-${option("label", "run")}-${new Date().toISOString().replace(/[-:T]/g, "").slice(0, 12)}.json`;
fs.writeFileSync(new URL(file, import.meta.url), `${JSON.stringify({ at: new Date().toISOString(), phones, reading, summary, rows }, null, 1)}\n`);
console.log(`eval/${file}`);
