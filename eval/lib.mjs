// Shared plumbing for the evaluation scripts.
//
// Family and owner turns go through Sticky's sandbox, so they take the same
// path a real Telegram message takes. Comparison agents (which Sticky must not
// touch) are driven with `openclaw agent`.
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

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
  while (Date.now() - startedAt < timeoutMs) {
    await sleep(700);
    state = await simState();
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
    activity: state.activity.filter((event) => event.id > lastActivity),
    elsewhere,
  };
}

/** One turn with a comparison agent, outside Sticky. */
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

/** Runs `worker` over `items`, `width` at a time, keeping order. */
export async function pool(items, width, worker) {
  const results = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(width, items.length) }, async () => {
      while (next < items.length) {
        const index = next++;
        results[index] = await worker(items[index], index);
      }
    }),
  );
  return results;
}

/** Small seeded generator, so a run can be repeated with the same shuffles. */
export function seeded(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pullJson(text) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return undefined;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return undefined;
  }
}

export function percent(part, whole) {
  return whole ? `${Math.round((100 * part) / whole)}%` : "n/a";
}

export function median(values) {
  const sorted = values.filter((value) => typeof value === "number").sort((a, b) => a - b);
  if (!sorted.length) return null;
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}
