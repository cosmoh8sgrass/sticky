// How long does an answer take that needs no model? Goes through the ready answers of every
// device as a family member would: scan, press what you see, press "Still not working" until the
// steps run out. Every other answer is typed instead of pressed ("still not working").
//
// Usage: node eval/taps.mjs [--every 1] [--label run] [--reading 3000]
//   --reading  how long the "person" reads before the next press, in ms
import fs from "node:fs";
import { BASE, PAGE_TOKEN, median, simState, sleep, stickyState } from "./lib.mjs";

const args = process.argv.slice(2);
const option = (name, fallback) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : fallback);
const every = Number(option("every", "1"));
const reading = Number(option("reading", "3000"));
const id = 5557000 + (Math.floor(Date.now() / 60_000) % 900);

const chatNow = async () => (await simState()).chats.find((chat) => chat.id === id) ?? { messages: [], taps: [] };
const post = async (route, body) => {
  const answer = await (await fetch(`${BASE}/sim/${route}?t=${PAGE_TOKEN}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, name: "Family", ...body }) })).json();
  if (!answer.ok) throw new Error(`sandbox ${route} failed: ${JSON.stringify(answer)}`);
};

const rows = [];
/** Both times are taken by the sandbox server: when the press or message reached it, and when the answer did. */
async function act(kind, what, device) {
  const before = await chatNow();
  const last = before.messages.at(-1)?.id ?? 0;
  if (kind === "tap") {
    const message = before.messages.findLast((entry) => entry.buttons?.flat().some((button) => button.text === what));
    if (!message) throw new Error(`There is no button "${what}"`);
    await post("tap", { messageId: message.id, data: message.buttons.flat().find((button) => button.text === what).callback_data });
  } else await post("send", { text: what });
  for (const until = Date.now() + 90_000; Date.now() < until; await sleep(25)) {
    const now = await chatNow();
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
let count = 0;
for (const device of Object.values(devices)) {
  const cards = (device.cards?.english ?? []).filter((_, index) => index % every === 0);
  for (const card of cards) {
    // Sorted, a scan greets with the open problem; a finished one starts with the list again.
    await act("scan", `/start ${device.code}`, device.nickname);
    const greeting = (await chatNow()).messages.at(-1);
    if (!greeting.buttons?.flat().some((button) => button.text === card.see)) await act("tap", greeting.buttons.flat().find((button) => button.callback_data.includes(":more:")).text, device.nickname);
    await act("tap", card.see, device.nickname);
    for (const _ of card.steps) {
      if (count++ % 2) await act("typed", "still not working", device.nickname);
      else await act("tap", "Still not working", device.nickname);
    }
  }
}

const summary = Object.fromEntries(
  ["scan", "tap", "typed"].map((kind) => {
    const times = rows.filter((row) => row.kind === kind).map((row) => row.ms ?? Infinity).sort((a, b) => a - b);
    return [kind, { n: times.length, medianMs: median(times), within95Ms: times[Math.ceil(times.length * 0.95) - 1], slowestMs: times.at(-1), unanswered: times.filter((ms) => ms === Infinity).length }];
  }),
);
console.log("");
console.table(summary);
const file = `results/taps-${option("label", "run")}-${new Date().toISOString().replace(/[-:T]/g, "").slice(0, 12)}.json`;
fs.writeFileSync(new URL(file, import.meta.url), `${JSON.stringify({ at: new Date().toISOString(), reading, summary, rows }, null, 1)}\n`);
console.log(`eval/${file}`);
