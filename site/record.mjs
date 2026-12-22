// Records typed chats for the browser demo: real messages through the sandbox, saved with the time
// everything took. The page plays them back at that speed. Do this on a computer with nothing else to do.
//
// Usage: node site/record.mjs            (same environment as eval/, plus OPENCLAW_HOME)
// The printer, the washing machine and the router must have been added, with their ready answers.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pool, say, simState, stickyState } from "../eval/lib.mjs";

const at = (...parts) => fileURLToPath(new URL(path.posix.join("..", ...parts), import.meta.url));
const MUM = { persona: "mum", name: "Meena" };
const DAD = { persona: "dad", name: "Ravi" };
const CHATS = [
  { ...MUM, kind: "router", text: "The light at the front is orange and nothing loads." },
  { ...MUM, kind: "router", text: "The internet has stopped. I have a video call with the doctor at 4." },
  { ...MUM, kind: "printer", text: "It prints, but there are white lines through everything." },
  { ...MUM, kind: "printer", text: "How do I copy both sides of my ID card?" },
  { ...MUM, kind: "washer", text: "The clothes come out soaking wet." },
  { ...MUM, kind: "any", text: "A man from Microsoft is on the phone. He wants me to install AnyDesk." },
  { ...MUM, kind: "any", text: "This came up on my laptop. I rang them, was that right?", photo: "laptop-popup.jpg" },
  { ...DAD, kind: "washer", text: "Machine beech mein ruk gayi, yeh kya aa raha hai?", photo: "washer-display.jpg" },
  { ...DAD, kind: "router", text: "Upar wale kamre mein wifi bahut slow hai." },
  { ...DAD, kind: "printer", text: "Printer se print nahi nikal raha, ab kya karun?" },
  { ...DAD, kind: "any", text: "Bank se phone aaya hai, OTP maang rahe hain." },
];

const { devices } = await stickyState();
const deviceFor = (kind) => Object.values(devices).find((device) => device.kind === (kind === "any" ? "router" : kind));
const first = 5558800 + (Math.floor(Date.now() / 60_000) % 12) * 50;

const recordings = await pool(CHATS, 2, async (chat, index) => {
  const id = first + index;
  const device = deviceFor(chat.kind);
  await say(id, chat.name, `/start ${device.code}`, { settleMs: 2500 });
  const answer = await say(id, chat.name, chat.text, { photoPath: chat.photo && at("assets", "samples", chat.photo), settleMs: 9000 });
  const { messages } = (await simState()).chats.find((entry) => entry.id === id);
  const sent = messages.find((message) => message.id === answer.sentId);
  const session = `:${id}`;
  const steps = [];
  // The page raises the alert itself, from the "escalate" step.
  for (const event of answer.activity) if (String(event.session ?? "").endsWith(session) && !["escalation", "alert", "scan", "ready"].includes(event.kind)) steps.push({ at: event.at - sent.at, does: "activity", kind: event.kind, title: event.title });
  for (const message of messages.filter((entry) => entry.id > sent.id && entry.from === "bot")) {
    const taps = message.buttons?.flat().map((button) => button.callback_data) ?? [];
    if (taps.some((data) => data.includes(":gave:"))) continue;
    const card = taps.length ? device.cards.english.find((entry) => message.text.includes(entry.means)) : undefined;
    steps.push(card ? { at: message.at - sent.at, does: "ready", see: card.see } : { at: message.at - sent.at, does: "reply", text: message.text, html: message.html });
  }
  const db = JSON.parse(fs.readFileSync(path.join(process.env.OPENCLAW_HOME, ".openclaw", "sticky", "db.json"), "utf8"));
  const found = Object.values(db.cases).find((entry) => String(entry.sessionKey).endsWith(session));
  if (found?.escalation) steps.push({ at: Date.parse(found.escalation.at) - sent.at, does: "escalate", reason: found.escalation.reason, urgency: found.escalation.urgency, summary: found.escalation.summary });
  const ready = steps.some((step) => step.does === "ready");
  if (found && !ready) steps.push({ at: Math.max(...steps.map((step) => step.at)) + 1, does: "case", problem: found.problem, step: found.steps[0], resolution: found.resolution });
  const { name, ...rest } = chat;
  console.log(`${chat.persona} ${chat.kind}: "${chat.text}"\n${steps.sort((a, b) => a.at - b.at).map((step) => `   ${(step.at / 1000).toFixed(1)}s ${step.does} ${step.title ?? step.see ?? step.text ?? step.problem ?? step.summary}`).join("\n")}`);
  return { ...rest, steps };
});

const file = at("site", "sample.json");
const sample = JSON.parse(fs.readFileSync(file, "utf8"));
fs.writeFileSync(file, `${JSON.stringify({ ...sample, recordings: recordings.filter((entry) => entry.steps.some((step) => step.does === "reply" || step.does === "ready")) }, null, 1)}\n`);
console.log(`saved ${recordings.length} recordings`);
