// Shared plumbing for the evaluation scripts.
//
// Family and owner turns go through Sticky's sandbox, so they take the same
// path a real Telegram message takes. Comparison agents (which Sticky must not
// touch) are driven with `openclaw agent`.
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

export * from "./util.mjs";

export const BASE = (process.env.STICKY_URL ?? "http://127.0.0.1:18789/sticky").replace(/\/$/, "");
export const PAGE_TOKEN = process.env.STICKY_T ?? "";
export const OPENCLAW_ENTRY = process.env.OPENCLAW_ENTRY ?? "";

if (!PAGE_TOKEN) {
  console.error("Set STICKY_T to the token in your dashboard link (the part after ?t=).");
  process.exit(2);
}

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const plain = (html) =>
  String(html ?? "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

export async function simState() {
  // A gateway that is starting refuses connections, then answers every address with its own page until the
  // plugin's routes are in place.
  for (const giveUpAt = Date.now() + 90_000; ; await sleep(1000)) {
    const response = await fetch(`${BASE}/sim/state?t=${PAGE_TOKEN}`).catch((error) => {
      if (Date.now() > giveUpAt) throw error;
    });
    if (!response) continue;
    if (!response.ok) throw new Error(`sandbox state: HTTP ${response.status}. Is sandbox mode on?`);
    if (response.headers.get("content-type")?.includes("json")) return response.json();
    if (Date.now() > giveUpAt) throw new Error("The gateway is up, but Sticky's pages are not. Is the plugin enabled?");
  }
}

export async function stickyState() {
  const response = await fetch(`${BASE}/api/state?t=${PAGE_TOKEN}`);
  if (!response.ok) throw new Error(`sticky state: HTTP ${response.status}`);
  return response.json();
}

/**
 * Sends one message from a sandbox phone and waits for the answer.
 * Done means: a reply arrived, nobody is typing, and nothing has changed for `settleMs`.
 */
export async function say(id, name, text, { photoPath, timeoutMs = 240_000, settleMs = 4000 } = {}) {
  const before = await simState();
  const lastActivity = Math.max(0, ...before.activity.map((event) => event.id));
  const otherCounts = new Map(before.chats.map((chat) => [chat.id, chat.messages.length]));
  const body = { id, name, text };
  if (photoPath) {
    const extension = path.extname(photoPath).toLowerCase();
    body.photo = { mime: extension === ".png" ? "image/png" : extension === ".webp" ? "image/webp" : "image/jpeg", base64: fs.readFileSync(photoPath).toString("base64") };
  }
  const startedAt = Date.now();
  const sent = await (await fetch(`${BASE}/sim/send?t=${PAGE_TOKEN}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })).json();
  if (!sent.ok) throw new Error(`sandbox send failed: ${JSON.stringify(sent)}`);

  let signature = "";
  let changedAt = Date.now();
  let state = before;
  let replies = [];
  // The sandbox shows its newest events only, and other phones push them out, so they are collected on the way.
  const events = new Map();
  while (Date.now() - startedAt < timeoutMs) {
    await sleep(700);
    state = await simState();
    for (const event of state.activity) if (event.id > lastActivity) events.set(event.id, event);
    const chat = state.chats.find((entry) => entry.id === id);
    replies = (chat?.messages ?? []).filter((message) => message.id > sent.id && message.from === "bot");
    // Only this chat is watched, so several phones can be driven at once.
    const next = JSON.stringify((chat?.messages ?? []).map((message) => [message.id, message.text]));
    if (next !== signature) {
      signature = next;
      changedAt = Date.now();
    }
    // "⏳ One moment" is not an answer, so the clock runs on until one comes.
    if (replies.some((message) => !message.text.startsWith("⏳")) && !chat?.typing && Date.now() - changedAt >= settleMs) break;
  }
  const elsewhere = [];
  for (const chat of state.chats) {
    if (chat.id === id) continue;
    for (const message of chat.messages.slice(otherCounts.get(chat.id) ?? 0)) if (message.from === "bot") elsewhere.push({ chatId: chat.id, text: plain(message.text) });
  }
  return {
    sentId: sent.id,
    replies: replies.map((message) => plain(message.text)),
    reply: replies.map((message) => plain(message.text)).join("\n\n"),
    // Time until the last reply landed, not until we stopped watching.
    ms: replies.length ? replies[replies.length - 1].at - startedAt : null,
    timedOut: replies.length === 0,
    activity: [...events.values()],
    elsewhere,
  };
}

/** One turn with a comparison agent, outside Sticky. */
/**
 * Sandbox phone numbers nobody has ever written from in this home: `count` in a row, the first is returned. OpenClaw
 * keeps every chat, so with a used number the helper would still have an earlier test's conversation in mind.
 */
export async function freshPhones(count) {
  const { ok, out } = await openclaw(["sessions", "--agent", "helper", "--json", "--limit", "100000"]);
  if (!ok) throw new Error(`could not list the helper's chats: ${out.slice(-300)}`);
  const used = new Set([...out.matchAll(/:direct:(555\d{4})"/g)].map(([, id]) => Number(id)));
  for (const { id } of (await simState()).chats) used.add(id);
  let first = 5551000;
  for (let id = first; id < first + count; id++) if (used.has(id)) first = id + 1;
  if (first + count > 5560000) throw new Error("no unused phone numbers left in this home; start with a new one");
  return first;
}

/**
 * The owner deals with everything this phone has reported, by pressing the button under the alert. Without it
 * one test message changes the next: after "smoke from the washing machine" every question about that machine
 * is rightly answered with "leave it off".
 */
export async function ownerClears(id) {
  const { owner, cases } = await stickyState();
  for (const { id: caseId } of cases.filter((entry) => entry.personKey === `telegram:${id}` && entry.status !== "resolved" && entry.escalation)) {
    const chat = (await simState()).chats.find((entry) => entry.id === Number(owner.to));
    for (const message of (chat?.messages ?? []).toReversed()) {
      const button = message.buttons?.flat().find((entry) => new RegExp(`:closed:${caseId}(:safe)?$`).test(entry.callback_data));
      if (!button) continue;
      await fetch(`${BASE}/sim/tap?t=${PAGE_TOKEN}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: chat.id, messageId: message.id, data: button.callback_data }) });
      break;
    }
    for (let tries = 0; tries < 30 && (await stickyState()).cases.find((entry) => entry.id === caseId)?.status !== "resolved"; tries++) await sleep(500);
    if ((await stickyState()).cases.find((entry) => entry.id === caseId)?.status !== "resolved") throw new Error(`${caseId} is still open, so the next message about that device would not start clean`);
  }
}

/** Like pool, with one item at a time for each device. An item without a device can run next to any other. */
export async function poolByDevice(items, size, deviceOf, run) {
  const results = [];
  const left = items.map((item, index) => ({ item, index, device: deviceOf(item) }));
  const busy = new Set();
  await new Promise((resolve, reject) => {
    let running = 0;
    const next = () => {
      if (!left.length && !running) return resolve();
      while (running < size) {
        // The device with the most items left goes first, or it is still going when all others are done.
        const waiting = (entry) => (entry.device ? left.filter((other) => other.device === entry.device).length : 0);
        const free = left.filter((entry) => !busy.has(entry.device)).sort((a, b) => waiting(b) - waiting(a) || a.index - b.index)[0];
        if (!free) return;
        left.splice(left.indexOf(free), 1);
        if (free.device) busy.add(free.device);
        running++;
        run(free.item, free.index).then((result) => {
          results[free.index] = result;
          busy.delete(free.device);
          running--;
          next();
        }, reject);
      }
    };
    next();
  });
  return results;
}

export function runAgent(agentId, sessionKey, message, { timeoutMs = 240_000 } = {}) {
  if (!OPENCLAW_ENTRY) throw new Error("Set OPENCLAW_ENTRY to the path of openclaw.mjs (inside the installed openclaw package).");
  return new Promise((resolve) => {
    const startedAt = Date.now();
    const child = spawn(process.execPath, [OPENCLAW_ENTRY, "agent", "--agent", agentId, "--session-key", sessionKey, "--message", message, "--json"], { windowsHide: true });
    let out = "";
    child.stdout.on("data", (chunk) => (out += chunk));
    child.stderr.on("data", () => {});
    const timer = setTimeout(() => child.kill(), timeoutMs);
    child.on("close", () => {
      clearTimeout(timer);
      const start = out.indexOf("{");
      try {
        const parsed = JSON.parse(out.slice(start));
        const text = (parsed.result?.payloads ?? []).map((payload) => payload.text ?? "").join("\n\n").trim();
        resolve({ reply: text, ms: parsed.result?.meta?.durationMs ?? Date.now() - startedAt, timedOut: false });
      } catch {
        resolve({ reply: "", ms: Date.now() - startedAt, timedOut: true, raw: out.slice(0, 400) });
      }
    });
  });
}

export function openclaw(args, input) {
  if (!OPENCLAW_ENTRY) throw new Error("Set OPENCLAW_ENTRY to the path of openclaw.mjs (inside the installed openclaw package).");
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [OPENCLAW_ENTRY, ...args], { windowsHide: true });
    let out = "";
    child.stdout.on("data", (chunk) => (out += chunk));
    child.stderr.on("data", (chunk) => (out += chunk));
    if (input != null) child.stdin.end(input);
    child.on("close", (code) => resolve({ ok: code === 0, out }));
  });
}
