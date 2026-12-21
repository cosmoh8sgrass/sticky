import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import qrcode from "qrcode-generator";
import type { Activity } from "./activity.ts";
import { readBody, type TelegramSim } from "./sim.ts";
import type { Store } from "./store.ts";
import { dueWork, stickerLink, weekStats, type StickySettings } from "./tools.ts";
import type { Case, Device } from "./types.ts";

const LOOPBACK = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);
const ASSETS = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "assets");
// Sandbox phones may only use ids from this made-up range.
const SANDBOX_IDS = { min: 5_550_000, max: 5_559_999 };

export function httpToken(store: Store): string {
  const existing = (store.read() as any).httpToken as string | undefined;
  if (existing) return existing;
  const token = crypto.randomBytes(12).toString("hex");
  store.update((db) => {
    (db as any).httpToken = token;
  });
  return token;
}

const esc = (value: unknown): string =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export function qrSvg(data: string): string {
  const qr = qrcode(0, "M");
  qr.addData(data);
  qr.make();
  return qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
}

const KIND_ICON: Record<string, string> = {
  printer: "🖨️",
  router: "📶",
  washer: "🧺",
  tv: "📺",
  ac: "❄️",
  purifier: "💧",
  laptop: "💻",
  phone: "📱",
  oven: "🍳",
  vacuum: "🧹",
  dishwasher: "🍽️",
  cooker: "🍲",
};

const FONT = `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif`;

export function sheetHtml(devices: Device[], settings: StickySettings): string {
  const stickers = devices
    .map((device) => {
      const link = stickerLink(device, settings);
      return `<article class="sticker">
  <header><span class="brand">sticky</span><span class="kind">${KIND_ICON[device.kind] ?? "🔧"}</span></header>
  <div class="qr">${qrSvg(link)}</div>
  <h2>${esc(device.nickname)}</h2>
  <p class="cta">Acting up? <b>Scan me first.</b></p>
  <p class="fine">I will walk you through it. ${esc(settings.ownerName)} hears about it only if needed.</p>
  <p class="code">${esc(device.code)}</p>
</article>`;
    })
    .join("\n");
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sticky sticker sheet</title>
<style>
  @page { size: A4; margin: 10mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: ${FONT}; background: #f3efe6; color: #1d1b16; }
  .bar { padding: 14px 20px; display: flex; gap: 16px; align-items: center; justify-content: space-between; }
  .bar h1 { font-size: 18px; margin: 0; }
  .bar button { font: inherit; padding: 8px 16px; border-radius: 999px; border: 0; background: #1d1b16; color: #fff; cursor: pointer; }
  .sheet { width: 190mm; margin: 0 auto 24px; display: grid; grid-template-columns: repeat(3, 60mm); gap: 5mm; }
  .sticker { width: 60mm; height: 78mm; background: #ffd84d; border-radius: 6mm; padding: 4mm 4mm 3mm; display: flex; flex-direction: column; align-items: center; text-align: center; outline: 0.3mm dashed #b9ab7a; outline-offset: 1.5mm; break-inside: avoid; }
  .sticker header { width: 100%; display: flex; justify-content: space-between; align-items: center; }
  .brand { font-weight: 800; letter-spacing: -0.02em; font-size: 4.2mm; background: #1d1b16; color: #ffd84d; padding: 0.6mm 2.4mm 1mm; border-radius: 999px; }
  .kind { font-size: 5mm; }
  .qr { width: 34mm; height: 34mm; background: #fff; border-radius: 3mm; padding: 2.2mm; margin: 2mm 0 1.6mm; }
  .qr svg { width: 100%; height: 100%; display: block; }
  h2 { font-size: 4.3mm; line-height: 1.15; margin: 0 0 1mm; font-weight: 800; }
  .cta { font-size: 3.7mm; margin: 0; }
  .fine { font-size: 2.5mm; line-height: 1.25; margin: 1mm 0 0; opacity: 0.8; }
  .code { font: 600 2.6mm ui-monospace, Consolas, monospace; letter-spacing: 0.08em; margin: auto 0 0; opacity: 0.75; }
  .empty { text-align: center; padding: 60px 20px; }
  @media print { body { background: #fff; } .bar { display: none; } .sheet { margin: 0 auto; } }
</style></head>
<body>
<div class="bar"><h1>Sticky sticker sheet · ${devices.length} device${devices.length === 1 ? "" : "s"}</h1><button onclick="window.print()">Print</button></div>
${devices.length ? `<main class="sheet">${stickers}</main>` : `<p class="empty">No devices yet. Send your agent a photo of a device label to adopt one.</p>`}
</body></html>`;
}

function chip(status: Case["status"]): string {
  const label = status === "resolved" ? "fixed" : status;
  return `<span class="chip ${status}">${label}</span>`;
}

function ago(iso: string): string {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.round(minutes / 60)} h ago`;
  return `${Math.round(minutes / 1440)} d ago`;
}

export function dashboardHtml(store: Store, settings: StickySettings, token: string, theme?: string): string {
  const forced = theme === "light" || theme === "dark" ? theme : undefined;
  const themeQuery = forced ? `&theme=${forced}` : "";
  const db = store.read();
  const stats = weekStats(store);
  const due = dueWork(store);
  const devices = store.listDevices();
  const cases = [...db.cases].reverse().slice(0, 25);
  const audit = [...db.audit].reverse().filter((event) => event.kind !== "scan").slice(0, 14);

  const tile = (value: number, label: string, tone = "") => `<div class="tile ${tone}"><b>${value}</b><span>${label}</span></div>`;

  const deviceCards = devices
    .map((device) => {
      const next = [...device.maintenance].sort((x, y) => x.nextDue.localeCompare(y.nextDue))[0];
      return `<article class="device">
  <div class="qr">${qrSvg(stickerLink(device, settings))}</div>
  <div>
    <h3>${KIND_ICON[device.kind] ?? "🔧"} ${esc(device.nickname)}</h3>
    <p>${esc([device.make, device.model].filter(Boolean).join(" ") || "model not recorded")}${device.forPerson ? ` · for ${esc(device.forPerson)}` : ""}</p>
    <p class="meta">${device.manual ? `${device.manual.pages}-page manual indexed` : "no manual"} · ${device.profile?.errorCodes.length ?? 0} codes known</p>
    ${next ? `<p class="meta">Next upkeep: ${esc(next.task)} · ${esc(next.nextDue.slice(0, 10))}</p>` : ""}
    <code>${esc(device.code)}</code>
  </div>
</article>`;
    })
    .join("\n");

  const caseRows = cases
    .map((c) => {
      const device = db.devices[c.deviceId];
      const person = db.people[c.personKey];
      const outcome = c.escalation ? `Escalated (${esc(c.escalation.reason.replace("_", " "))}): ${esc(c.escalation.summary)}` : c.resolution ? `Fixed by: ${esc(c.resolution)}` : c.steps.length ? `Tried: ${esc(c.steps[c.steps.length - 1])}` : "";
      return `<tr><td>${chip(c.status)}</td><td><b>${esc(person?.name ?? "Someone")}</b><br><span class="meta">${esc(device?.nickname ?? c.deviceId)}</span></td><td>${esc(c.problem || "(not described yet)")}<br><span class="meta">${outcome}</span></td><td class="meta nowrap">${ago(c.updatedAt)}</td></tr>`;
    })
    .join("\n");

  const auditLabel: Record<string, string> = {
    tool_blocked: "Tool call blocked",
    reply_replaced: "Reply replaced",
    tripwire: "Warning sign",
    unbound_turned_away: "Stranger turned away",
    escalation: "Escalated to you",
  };
  const auditRows = audit.map((event) => `<li><b>${auditLabel[event.kind] ?? event.kind}</b> <span class="meta">${ago(event.at)}</span><br>${esc(event.detail)}</li>`).join("\n");

  return `<!doctype html>
<html lang="en"${forced ? ` data-theme="${forced}"` : ""}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sticky</title>
<style>
  :root { --bg: #f6f2e9; --card: #fffdf8; --ink: #1d1b16; --muted: #6f6a5c; --line: #e6dfcd; --accent: #ffd84d; --red: #d93f3f; --green: #2f8f5b; --amber: #c27c0e; }
  @media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { --bg: #171612; --card: #201f1a; --ink: #f3efe4; --muted: #a39d8c; --line: #34322a; } }
  :root[data-theme="dark"] { --bg: #171612; --card: #201f1a; --ink: #f3efe4; --muted: #a39d8c; --line: #34322a; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: ${FONT}; background: var(--bg); color: var(--ink); line-height: 1.45; }
  main { max-width: 1080px; margin: 0 auto; padding: 28px 20px 60px; }
  header.top { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 22px; }
  .logo { display: flex; align-items: center; gap: 12px; }
  .logo span { font-weight: 800; font-size: 22px; background: var(--accent); color: #1d1b16; padding: 2px 14px 4px; border-radius: 999px; letter-spacing: -0.02em; }
  .logo small { color: var(--muted); font-size: 14px; }
  a.button { text-decoration: none; background: var(--ink); color: var(--bg); padding: 9px 16px; border-radius: 999px; font-weight: 600; font-size: 14px; display: inline-block; }
  a.button.ghost { background: transparent; color: var(--ink); border: 1px solid var(--line); }
  h2 { font-size: 13px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); margin: 30px 0 10px; }
  .tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; }
  .tile { background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 14px 16px; }
  .tile b { display: block; font-size: 30px; line-height: 1.1; font-variant-numeric: tabular-nums; }
  .tile span { color: var(--muted); font-size: 13px; }
  .tile.good b { color: var(--green); } .tile.warn b { color: var(--amber); } .tile.bad b { color: var(--red); }
  .devices { display: grid; grid-template-columns: repeat(auto-fill, minmax(310px, 1fr)); gap: 12px; }
  .device { background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 14px; display: flex; gap: 14px; }
  .device .qr { flex: 0 0 84px; height: 84px; background: #fff; border-radius: 10px; padding: 6px; }
  .device .qr svg { width: 100%; height: 100%; display: block; }
  .device h3 { margin: 0 0 2px; font-size: 16px; }
  .device p { margin: 0; font-size: 14px; }
  .meta { color: var(--muted); font-size: 12.5px; }
  code { font: 600 12px ui-monospace, Consolas, monospace; letter-spacing: 0.06em; color: var(--muted); }
  table { width: 100%; border-collapse: collapse; background: var(--card); border: 1px solid var(--line); border-radius: 16px; overflow: hidden; }
  td { padding: 11px 14px; border-top: 1px solid var(--line); vertical-align: top; font-size: 14px; }
  tr:first-child td { border-top: 0; }
  .nowrap { white-space: nowrap; }
  .chip { display: inline-block; font-size: 12px; font-weight: 700; padding: 2px 10px; border-radius: 999px; }
  .chip.resolved { background: #dff3e6; color: #1f6b43; } .chip.open { background: #fdecc4; color: #8a5a06; } .chip.escalated { background: #fbd9d9; color: #a12a2a; }
  ul.audit { list-style: none; margin: 0; padding: 0; background: var(--card); border: 1px solid var(--line); border-radius: 16px; }
  ul.audit li { padding: 10px 14px; border-top: 1px solid var(--line); font-size: 13.5px; }
  ul.audit li:first-child { border-top: 0; }
  .empty { color: var(--muted); background: var(--card); border: 1px dashed var(--line); border-radius: 16px; padding: 18px; font-size: 14px; }
</style></head>
<body><main>
<header class="top">
  <div class="logo"><span>sticky</span><small>the family IT desk that lives on a sticker</small></div>
  <nav>${settings.sandbox ? `<a class="button ghost" href="/sticky/try?t=${token}${themeQuery}">Open the sandbox</a> ` : ""}<a class="button" href="/sticky/sheet?t=${token}">Print stickers</a></nav>
</header>

<h2>Last 7 days</h2>
<div class="tiles">
  ${tile(stats.scans, "sticker scans")}
  ${tile(stats.opened, "questions")}
  ${tile(stats.resolvedWithoutOwner, "fixed without you", "good")}
  ${tile(stats.escalated, "passed to you", "warn")}
  ${tile(stats.tripwires, "warning signs caught", "bad")}
  ${tile(stats.blockedToolCalls + stats.repliesReplaced + stats.strangersTurnedAway, "things refused")}
</div>
<p class="meta" style="margin-top:10px">Due now: ${due.followUps.length} follow-up${due.followUps.length === 1 ? "" : "s"}, ${due.maintenance.length} upkeep reminder${due.maintenance.length === 1 ? "" : "s"}.</p>

<h2>Devices</h2>
${devices.length ? `<div class="devices">${deviceCards}</div>` : `<p class="empty">No devices yet. Send your agent a photo of a device label to adopt one.</p>`}

<h2>Cases</h2>
${cases.length ? `<table>${caseRows}</table>` : `<p class="empty">Nobody has needed help yet.</p>`}

<h2>Safety log</h2>
${audit.length ? `<ul class="audit">${auditRows}</ul>` : `<p class="empty">Nothing refused or flagged yet.</p>`}
</main>
<script>setTimeout(() => location.reload(), 15000);</script>
</body></html>`;
}

export function registerHttp(api: any, deps: { store: Store; settings: () => StickySettings; sim: TelegramSim; activity: Activity }): void {
  const { store, settings, sim, activity } = deps;
  api.registerHttpRoute({
    path: "/sticky",
    auth: "plugin",
    match: "prefix",
    handler: async (req: any, res: any) => {
      const url = new URL(req.url ?? "/sticky", "http://localhost");
      const send = (status: number, type: string, body: string) => {
        res.statusCode = status;
        res.setHeader("Content-Type", type);
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.end(body);
        return true;
      };
      // These pages show family data. Local machine only, and only with the token.
      if (!LOOPBACK.has(String(req.socket?.remoteAddress))) return send(403, "text/plain; charset=utf-8", "Sticky pages are only served to this machine.");
      // The stand-in Bot API is called by OpenClaw's Telegram channel, which
      // proves itself with the sandbox bot token in the path, like the real API.
      if (url.pathname.startsWith("/sticky/sim/bot") || url.pathname.startsWith("/sticky/sim/file/")) {
        const { sandbox, sandboxToken } = settings();
        if (!sandbox || !sandboxToken) return send(404, "application/json", JSON.stringify({ ok: false, error_code: 404, description: "Not Found" }));
        // Not awaited on purpose. A long poll would otherwise count as plugin
        // work in progress for as long as it is held, and the gateway will not
        // apply a config change while a plugin still has work in progress.
        void sim.handleBotApi(req, res, url.pathname.slice("/sticky/sim".length), sandboxToken).catch(() => {
          if (!res.writableEnded) res.end();
        });
        return true;
      }
      const token = httpToken(store);
      if (url.searchParams.get("t") !== token) return send(403, "text/plain; charset=utf-8", "Open this page from the link Sticky gives you (it carries a token).");

      const route = url.pathname.replace(/\/+$/, "");
      const current = settings();
      if (route === "/sticky/try" || route.startsWith("/sticky/sim/")) {
        if (!current.sandbox) return send(404, "text/plain; charset=utf-8", "Sandbox mode is off. Turn it on with: openclaw sticky setup --sandbox");
        if (route === "/sticky/try") return send(200, "text/html; charset=utf-8", fs.readFileSync(path.join(ASSETS, "try.html"), "utf8"));
        if (route === "/sticky/sim/state") {
          const devices = store.listDevices().map((device) => ({ code: device.code, nickname: device.nickname, kind: device.kind, forPerson: device.forPerson }));
          return send(200, "application/json; charset=utf-8", JSON.stringify({ ownerName: current.ownerName, devices, activity: activity.recent(80), ...sim.snapshot() }));
        }
        if (route === "/sticky/sim/send" && req.method === "POST") {
          let body: any;
          try {
            body = JSON.parse((await readBody(req)).toString("utf8"));
          } catch {
            return send(400, "application/json; charset=utf-8", JSON.stringify({ ok: false, error: "invalid JSON" }));
          }
          const id = Number(body?.id);
          if (!Number.isInteger(id) || id < SANDBOX_IDS.min || id > SANDBOX_IDS.max) return send(400, "application/json; charset=utf-8", JSON.stringify({ ok: false, error: "id outside the sandbox range" }));
          const mime = String(body?.photo?.mime ?? "");
          const photo = body?.photo?.base64 && /^image\/(png|jpeg|webp)$/.test(mime) ? { bytes: Buffer.from(String(body.photo.base64), "base64"), mime } : undefined;
          const message = sim.personSays({ id, name: String(body?.name ?? "Someone").slice(0, 40), text: String(body?.text ?? ""), photo });
          return send(200, "application/json; charset=utf-8", JSON.stringify({ ok: true, id: message.id }));
        }
        const photoMatch = /^\/sticky\/sim\/photo\/([A-Za-z0-9]+)$/.exec(route);
        if (photoMatch) {
          const file = sim.fileById(photoMatch[1]);
          if (!file) return send(404, "text/plain; charset=utf-8", "Not found.");
          res.statusCode = 200;
          res.setHeader("Content-Type", file.mime);
          res.setHeader("Cache-Control", "private, max-age=3600");
          res.setHeader("X-Content-Type-Options", "nosniff");
          res.end(file.bytes);
          return true;
        }
        return send(404, "text/plain; charset=utf-8", "Not found.");
      }
      if (route === "/sticky") return send(200, "text/html; charset=utf-8", dashboardHtml(store, current, token, url.searchParams.get("theme") ?? undefined));
      if (route === "/sticky/sheet") return send(200, "text/html; charset=utf-8", sheetHtml(store.listDevices(), settings()));
      if (route === "/sticky/api/state") {
        const { httpToken: _hidden, ...db } = store.read() as any;
        return send(200, "application/json; charset=utf-8", JSON.stringify({ ...db, stats: weekStats(store) }));
      }
      return send(404, "text/plain; charset=utf-8", "Not found.");
    },
  });
}
