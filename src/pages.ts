import qrcode from "qrcode-generator";
import { clip } from "./activity.ts";
import type { Store } from "./store.ts";
import { dueWork, stickerLink, weekStats, type StickySettings } from "./tools.ts";
import type { Case, Device } from "./types.ts";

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

// The kinds that have their own drawing in assets/icons.svg.
const DRAWN = new Set(["printer", "router", "washer", "tv", "ac", "purifier", "laptop", "phone", "oven", "vacuum", "dishwasher", "cooker"]);
const icon = (name: string, className = ""): string => `<svg class="i ${className}" aria-hidden="true"><use href="/sticky/assets/icons.svg#${name}"/></svg>`;
const drawingName = (device: Device): string => (DRAWN.has(device.kind) ? device.kind : "device");
const drawing = (device: Device): string => icon(drawingName(device));

const count = (value: number, one: string, many = `${one}s`): string => `${value} ${value === 1 ? one : many}`;
const day = (iso: string): string => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const sentence = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

function ago(iso: string): string {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.round(minutes / 60)} h ago`;
  return `${Math.round(minutes / 1440)} d ago`;
}

function head(title: string, css: string): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<link rel="icon" href="/sticky/assets/favicon.svg">
<link rel="stylesheet" href="/sticky/assets/ui.css">
<script src="/sticky/assets/ui.js"></script>
<style>${css}</style></head>`;
}

function topBar(current: "dashboard" | "sheet", settings: StickySettings, side = ""): string {
  const link = (page: string, label: string, here = false) => `<a data-page="${page}" href="#"${here ? ' aria-current="page"' : ""}>${label}</a>`;
  return `<header class="top">
  <a class="brand" data-page="/sticky" href="#" aria-label="Sticky">${icon("mark", "mark")}${icon("wordmark", "wordmark")}</a>
  <nav>${settings.sandbox ? link("/sticky/try", "Sandbox") : ""}${link("/sticky", "Dashboard", current === "dashboard")}${link("/sticky/sheet", "Stickers", current === "sheet")}</nav>
  <div class="side">${side}</div>
</header>`;
}

// ---------------------------------------------------------------- stickers

const SHEET_CSS = `
  @page { size: A4; margin: 10mm; }
  body { background: var(--bg-3); }
  .bar { width: 210mm; max-width: calc(100% - 32px); margin: 0 auto; padding: 40px 0 26px; display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; }
  .bar h1 { margin: 0; font-weight: 500; font-size: 34px; line-height: 1.1; letter-spacing: -0.035em; }
  .bar p { margin: 8px 0 0; color: var(--ink-3); }
  .paper { width: 210mm; min-height: 297mm; margin: 0 auto 60px; padding: 10mm; background: #fff; box-shadow: 0 0 0 1px var(--line-2); }
  .sheet { display: grid; grid-template-columns: repeat(3, 60mm); gap: 5mm; }
  .sticker { position: relative; width: 60mm; height: 78mm; background: #2449e8; color: #fff; border-radius: 3mm; padding: 4.4mm; display: grid; grid-template-rows: auto auto 1fr auto; break-inside: avoid; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .sticker header { display: flex; justify-content: space-between; align-items: flex-start; }
  .sticker .wordmark { width: 12.5mm; height: 4.5mm; }
  .sticker header .i:last-child { width: 7mm; height: 7mm; margin: -0.6mm -0.4mm 0 0; }
  .sticker h2 { margin: 0.9mm 0 2.9mm; font: 500 6.7mm/1.02 var(--sans); letter-spacing: -0.045em; }
  .sticker .middle { display: flex; gap: 2.4mm; align-items: stretch; height: 35mm; }
  /* The white edge is as wide as four squares of the code, which scanners need. */
  .sticker .qr { width: 35mm; height: 35mm; background: #fff; border-radius: 1.4mm; padding: 3.8mm; }
  .sticker .qr svg { width: 100%; height: 100%; display: block; }
  .sticker .code { writing-mode: vertical-rl; margin: 0; font: 500 2.9mm/1 var(--mono); letter-spacing: 0.06em; }
  .sticker .steps { writing-mode: vertical-rl; margin: 0; font: 400 2.6mm/1.45 var(--sans); white-space: nowrap; }
  .sticker .name { margin: 0; align-self: end; font: 500 3.4mm/1.18 var(--sans); letter-spacing: -0.015em; }
  .light .sticker { background: #fff; color: #0b1015; box-shadow: inset 0 0 0 0.35mm #2449e8; }
  .light .sticker h2, .light .sticker header { color: #2449e8; }
  .light .sticker .qr { padding: 0; border-radius: 0; }
  .empty { width: 210mm; max-width: calc(100% - 32px); margin: 0 auto; border: 1px solid var(--line-2); background: var(--bg); padding: 56px 24px; text-align: center; color: var(--ink-3); }
  .empty b { display: block; color: var(--ink); font-weight: 500; font-size: 20px; letter-spacing: -0.02em; margin-bottom: 6px; }
  .empty .i { width: 48px; height: 48px; margin: 0 auto 18px; color: var(--accent); }
  @media (max-width: 860px) { .paper { width: auto; min-height: 0; background: none; box-shadow: none; padding: 0 16px; } .sheet { grid-template-columns: repeat(auto-fit, 60mm); justify-content: center; } .bar { flex-direction: column; align-items: flex-start; } }
  @media print { body { background: #fff; } header.top, .bar { display: none; } .paper { width: 190mm; min-height: 0; margin: 0 auto; padding: 0; box-shadow: none; } .sheet { grid-template-columns: repeat(3, 60mm); } }
`;

export function sheetHtml(devices: Device[], settings: StickySettings): string {
  const stickers = devices
    .map(
      (device) => `<article class="sticker">
  <header>${icon("wordmark", "wordmark")}${drawing(device)}</header>
  <h2>Acting up?<br>Scan me first.</h2>
  <div class="middle"><div class="qr">${qrSvg(stickerLink(device, settings))}</div><p class="code">${esc(device.code)}</p><p class="steps">Write in any language.<br>Or send a photo.</p></div>
  <p class="name">${esc(device.nickname)}</p>
</article>`,
    )
    .join("\n");
  const page = devices.length
    ? `<div class="bar"><div><h1>${count(devices.length, "sticker")}, ready to print</h1><p>One A4 page holds nine, 60 by 78 mm each.</p></div>
<div style="display:flex;gap:12px;align-items:center"><span class="seg" id="ink"><button type="button" class="on">Colour</button><button type="button">Save ink</button></span><button class="btn solid" onclick="window.print()">Print</button></div></div>
<main class="paper"><div class="sheet" id="sheet">${stickers}</div></main>
<script>
document.getElementById("ink").addEventListener("click", function (event) {
  var buttons = [].slice.call(this.children), at = buttons.indexOf(event.target);
  if (at < 0) return;
  buttons.forEach(function (button, index) { button.className = index === at ? "on" : ""; });
  document.getElementById("sheet").classList.toggle("light", at === 1);
});
</script>`
    : `<div class="bar"><div><h1>No stickers yet</h1></div></div><div class="empty">${icon("scan")}<b>Add the first device</b>Send your agent a photo of a device label. It finds the manual and makes the sticker.</div>`;
  return `${head("Sticky stickers", SHEET_CSS)}
<body>${topBar("sheet", settings)}
${page}
</body></html>`;
}

// ---------------------------------------------------------------- dashboard

const DASH_CSS = `
  body { display: flex; flex-direction: column; min-height: 100vh; }
  main { width: 100%; max-width: 1240px; margin: 0 auto; padding: 0 32px; border: solid var(--line); border-width: 0 1px; flex: 1; }
  .hero { padding: 64px 0 44px; }
  .hero h1 { margin: 0; font-weight: 500; font-size: 52px; line-height: 1.04; letter-spacing: -0.045em; text-wrap: balance; max-width: 900px; }
  .hero h1 span { color: var(--ink-3); }
  section { margin-bottom: 52px; }
  .title { display: flex; align-items: baseline; justify-content: space-between; gap: 20px; margin-bottom: 14px; }
  .title h2 { margin: 0; font-weight: 500; font-size: 21px; line-height: 1.2; letter-spacing: -0.025em; }
  .grid { position: relative; border: 1px solid var(--line-2); background: var(--bg); }
  .grid::before, .grid::after { content: ""; position: absolute; top: -3px; width: 5px; height: 5px; background: var(--node); }
  .grid::before { left: -3px; } .grid::after { right: -3px; }

  .need { display: grid; grid-template-columns: 76px minmax(0, 1fr) 330px; border-left: 3px solid var(--crit); }
  .need + .need { border-top: 1px solid var(--line-2); }
  .need .pic { display: grid; place-items: start center; padding-top: 24px; color: var(--crit); }
  .need .pic .i { width: 32px; height: 32px; }
  .need .what { padding: 22px 30px 24px 4px; }
  .need h3 { margin: 6px 0 8px; font-weight: 500; font-size: 22px; line-height: 1.22; letter-spacing: -0.025em; }
  .need p { margin: 0; color: var(--ink-2); max-width: 620px; }
  .need .act { border-left: 1px solid var(--line); padding: 22px 24px; background: var(--bg-2); display: flex; flex-direction: column; gap: 10px; }
  .need .act q { quotes: none; display: block; align-self: flex-end; background: var(--solid); color: #fff; border-radius: 15px 15px 4px 15px; padding: 8px 13px; font-size: 14px; line-height: 1.4; }

  .week { display: grid; grid-template-columns: repeat(5, 1fr); }
  .week > div { padding: 20px 22px 20px; min-width: 0; }
  .week > div + div { border-left: 1px solid var(--line-2); }
  .week b { display: block; font-weight: 400; font-size: 46px; line-height: 1; letter-spacing: -0.045em; }
  .week .main b { color: var(--accent-text); }
  .week p { margin: 8px 0 20px; font-size: 14px; line-height: 1.35; color: var(--ink-2); }
  .days { display: grid; grid-template-columns: repeat(7, 9px); gap: 3px; }
  .days span { display: flex; flex-direction: column-reverse; gap: 3px; }
  .days i { height: 9px; background: var(--empty); }
  .days i.on { background: var(--c-55); }
  .week .main .days i.on { background: var(--accent); }

  .devices { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 1px; background: var(--line-2); }
  .device { background: var(--bg); padding: 22px; display: flex; flex-direction: column; }
  .device .row { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }
  .device .row > .i { width: 44px; height: 44px; color: var(--accent-text); }
  .device .qr { width: 66px; height: 66px; background: #fff; box-shadow: 0 0 0 1px var(--line-2); padding: 5px; }
  .device .qr svg { width: 100%; height: 100%; display: block; }
  .device h3 { margin: 0; font-weight: 500; font-size: 18px; line-height: 1.25; letter-spacing: -0.02em; }
  .device .model { margin: 3px 0 18px; color: var(--ink-3); font-size: 14px; }
  .device dl { margin: 0; font-size: 14px; }
  .device dl div { display: flex; align-items: baseline; gap: 8px; padding: 5px 0; }
  .device dl div::after { content: ""; order: 1; flex: 1; height: 3px; background: radial-gradient(circle, var(--line-3) 1px, transparent 1.2px) 0 50% / 7px 3px repeat-x; }
  .device dt { color: var(--ink-3); }
  .device dd { margin: 0; order: 2; font: 400 13px/20px var(--mono); }
  .device .next { margin: 10px 0 0; color: var(--ink-3); font-size: 13px; line-height: 1.45; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }

  .log > div { display: grid; grid-template-columns: 132px 230px minmax(0, 1fr) 92px; gap: 20px; padding: 15px 22px; }
  .log > div + div { border-top: 1px solid var(--line); }
  .log .status { align-self: start; padding-top: 3px; }
  .log b { display: block; font-weight: 500; }
  .log small { display: block; font-size: 14px; line-height: 1.45; color: var(--ink-3); }
  .log time { font: 400 12px/22px var(--mono); color: var(--ink-3); text-align: right; white-space: nowrap; }
  .log.safety > div { grid-template-columns: 260px minmax(0, 1fr) 92px; }
  .empty { padding: 34px 22px; color: var(--ink-3); }
  footer { border-top: 1px solid var(--line-2); background: var(--bg-3); padding: 9px 24px; font: 400 12px/1.4 var(--mono); color: var(--ink-3); }

  @media (max-width: 980px) {
    .need { grid-template-columns: 60px minmax(0, 1fr); }
    .need .act { grid-column: 1 / -1; border-left: 0; border-top: 1px solid var(--line); }
    .need .act q { align-self: flex-start; border-radius: 15px 15px 15px 4px; }
    .log > div, .log.safety > div { grid-template-columns: minmax(0, 1fr) auto; gap: 6px 16px; }
    .log > div > :nth-child(2), .log > div > :nth-child(3) { grid-column: 1 / -1; }
    .log > div > time { grid-row: 1; grid-column: 2; }
  }
  @media (max-width: 720px) {
    main { padding: 0 16px; border: 0; }
    .hero { padding: 36px 0 28px; }
    .hero h1 { font-size: 36px; }
    section { margin-bottom: 38px; }
    .week { grid-template-columns: 1fr 1fr; }
    .week > div { border-top: 1px solid var(--line-2); padding: 16px; }
    .week > div:nth-child(-n + 2) { border-top: 0; }
    .week > div:nth-child(odd) { border-left: 0; }
    .week > div:last-child { grid-column: 1 / -1; }
    .devices { grid-template-columns: 1fr; }
  }
`;

const REASON: Record<string, string> = { scam: "Likely scam", danger: "Danger" };

/** Seven columns, today on the right. One square is one event, up to four. */
function sevenDays(times: string[]): string {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const columns = Array.from({ length: 7 }, (_, index) => {
    const from = new Date(today);
    from.setDate(from.getDate() - 6 + index);
    const to = new Date(from);
    to.setDate(to.getDate() + 1);
    const events = times.filter((at) => at >= from.toISOString() && at < to.toISOString()).length;
    return `<span title="${day(from.toISOString())}: ${events}">${Array.from({ length: 4 }, (__, square) => `<i${square < events ? ' class="on"' : ""}></i>`).join("")}</span>`;
  });
  return `<div class="days">${columns.join("")}</div>`;
}

export function dashboardHtml(store: Store, settings: StickySettings): string {
  const db = store.read();
  const stats = weekStats(store);
  const due = dueWork(store);
  const devices = store.listDevices();
  const who = (c: Case) => db.people[c.personKey]?.name ?? "Someone";
  const where = (c: Case) => db.devices[c.deviceId]?.nickname ?? c.deviceId;

  const needs = db.cases.filter((c) => c.status === "escalated").reverse();
  const needRows = needs
    .map((c) => {
      const device = db.devices[c.deviceId];
      const reason = REASON[c.escalation?.reason ?? ""] ?? "Needs you";
      return `<article class="need"><div class="pic">${icon(REASON[c.escalation?.reason ?? ""] || !device ? "warning" : drawingName(device))}</div>
<div class="what"><span class="status crit"><i class="g crit"></i>${esc(reason)}</span><h3>${esc(who(c))}, ${ago(c.updatedAt)}</h3><p>${esc(c.escalation?.summary ?? c.problem)}</p></div>
<div class="act"><span class="dim">Answer from your own chat. Sticky passes it on.</span><q>Tell ${esc(who(c))} I'll call in 10 minutes.</q></div></article>`;
    })
    .join("\n");

  const since = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const cases = db.cases.filter((c) => c.openedAt >= since);
  const times = (kinds: string[]) => db.audit.filter((event) => event.at >= since && kinds.includes(event.kind)).map((event) => event.at);
  const refused = ["tool_blocked", "reply_replaced", "unbound_turned_away", "tripwire"];
  const tile = (value: number, label: string, at: string[], main = false) => `<div${main ? ' class="main"' : ""}><b>${value}</b><p>${label}</p>${sevenDays(at)}</div>`;
  const week = [
    tile(stats.scans, "stickers scanned", times(["scan"])),
    tile(stats.opened, "questions asked", cases.map((c) => c.openedAt)),
    tile(stats.resolvedWithoutOwner, "fixed without you", cases.filter((c) => c.status === "resolved" && !c.escalation).map((c) => c.updatedAt), true),
    tile(stats.escalated, "passed to you", cases.filter((c) => c.escalation).map((c) => c.escalation!.at)),
    tile(stats.tripwires + stats.blockedToolCalls + stats.repliesReplaced + stats.strangersTurnedAway, "flagged or refused", times(refused)),
  ].join("");

  const deviceCells = devices
    .map((device) => {
      const next = [...device.maintenance].sort((x, y) => x.nextDue.localeCompare(y.nextDue))[0];
      const made = [device.make, device.model].filter(Boolean).join(" ") || "model not recorded";
      return `<article class="device"><div class="row">${drawing(device)}<div class="qr">${qrSvg(stickerLink(device, settings))}</div></div>
<h3>${esc(device.nickname)}</h3><p class="model">${esc(made)}${device.forPerson ? `, for ${esc(device.forPerson)}` : ""}</p>
<dl><div><dt>Manual</dt><dd>${device.manual ? count(device.manual.pages, "page") : "none"}</dd></div><div><dt>Codes and lights</dt><dd>${device.profile?.errorCodes.length ?? 0} known</dd></div>${next ? `<div><dt>Next upkeep</dt><dd>${day(next.nextDue)}</dd></div>` : ""}<div><dt>Sticker</dt><dd>${esc(device.code)}</dd></div></dl>
${next ? `<p class="next">${esc(next.task)}</p>` : ""}</article>`;
    })
    .join("\n");

  const status = (c: Case) =>
    c.status === "resolved" ? `<span class="status"><i class="g"></i>Fixed</span>` : c.status === "escalated" ? `<span class="status crit"><i class="g crit"></i>With you</span>` : `<span class="status"><i class="g ring"></i>Open</span>`;
  const outcome = (c: Case) => {
    if (c.status === "escalated") return "Passed to you, see above.";
    if (c.resolution) return `What worked: ${esc(c.resolution)}`;
    return c.steps.length ? `Tried so far: ${esc(c.steps[c.steps.length - 1])}` : "";
  };
  const caseRows = [...db.cases]
    .reverse()
    .slice(0, 25)
    .map((c) => `<div>${status(c)}<span><b>${esc(who(c))}</b><small>${esc(where(c))}</small></span><span>${esc(clip(c.problem || "Not described yet", 150))}<small>${outcome(c)}</small></span><time>${ago(c.updatedAt)}</time></div>`)
    .join("\n");

  const safetyLabel: Record<string, [string, string]> = {
    tool_blocked: ["off", "Tool call blocked"],
    reply_replaced: ["off", "Risky reply held back"],
    tripwire: ["crit", "Warning sign"],
    unbound_turned_away: ["off", "Stranger turned away"],
  };
  const safetyRows = [...db.audit]
    .reverse()
    .filter((event) => safetyLabel[event.kind])
    .slice(0, 14)
    .map((event) => {
      const [shape, label] = safetyLabel[event.kind];
      return `<div><span class="status${shape === "crit" ? " crit" : ""}"><i class="g ${shape}"></i>${label}</span><span>${esc(sentence(event.detail.replace(/ \(safety check\)$/, "")))}</span><time>${ago(event.at)}</time></div>`;
    })
    .join("\n");

  const headline = needs.length ? `${count(needs.length, "thing needs", "things need")} you.` : "Nothing needs you.";
  const summary = stats.opened ? `${stats.resolvedWithoutOwner}\u00a0of\u00a0${stats.opened} question${stats.opened === 1 ? "" : "s"} this week ${stats.resolvedWithoutOwner === 1 ? "was" : "were"} fixed without you.` : devices.length ? "Nobody asked for help this week." : "Add the first device to begin.";
  const rounds = due.followUps.length + due.maintenance.length ? `Next rounds: ${count(due.followUps.length, "follow-up")}, ${count(due.maintenance.length, "upkeep reminder")}` : "";
  const section = (title: string, body: string, side = "") => `<section><div class="title"><h2>${title}</h2><span class="dim">${side}</span></div>${body}</section>`;

  return `${head("Sticky", DASH_CSS)}
<body>${topBar("dashboard", settings)}
<main>
<div class="hero"><h1>${headline} <span>${summary}</span></h1></div>
${needs.length ? `<section><div class="grid">${needRows}</div></section>` : ""}
${section("Last 7 days", `<div class="grid week">${week}</div>`, rounds)}
${section("Devices", devices.length ? `<div class="grid devices">${deviceCells}</div>` : `<div class="grid empty">No devices yet. Send your agent a photo of a device label: it finds the manual and makes the sticker.</div>`)}
${section("Cases", caseRows ? `<div class="grid log">${caseRows}</div>` : `<div class="grid empty">Nobody has needed help yet.</div>`)}
${section("Safety log", safetyRows ? `<div class="grid log safety">${safetyRows}</div>` : `<div class="grid empty">Nothing flagged or refused yet.</div>`)}
</main>
<footer>All of this stays on this machine.</footer>
<script>
// Keeps the page current without losing the reader's place.
setInterval(function () {
  fetch(location.href).then(function (response) { return response.ok ? response.text() : ""; }).then(function (html) {
    var next = html && new DOMParser().parseFromString(html, "text/html").querySelector("main"), now = document.querySelector("main");
    if (next && next.innerHTML !== now.innerHTML) now.innerHTML = next.innerHTML;
  }).catch(function () {});
}, 5000);
</script>
</body></html>`;
}
