import qrcode from "qrcode-generator";
import { clip } from "./activity.ts";
import { HOME_LANGUAGE } from "./cards.ts";
import { CARD_CSS, cardsFor, giftCardHtml } from "./gift-card.ts";
import { drawing, drawingName, esc, icon, RTL } from "./html.ts";
import { isWish, type Store } from "./store.ts";
import { dueWork, ownerAnswered, stickerLink, waitingCases, weekStats, type StickySettings } from "./tools.ts";
import type { Card, Case, Device } from "./types.ts";
import { ENGLISH, type Words } from "./words.ts";

export function qrSvg(data: string): string {
  const qr = qrcode(0, "M");
  qr.addData(data);
  qr.make();
  return qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
}

const count = (value: number, one: string, many = `${one}s`): string => `${value} ${value === 1 ? one : many}`;
const day = (iso: string): string => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const sentence = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

const languageName = (key: string): string => key.replace(/(^|\s)(?!in\s)(\p{L})/gu, (_, space: string, letter: string) => space + letter.toUpperCase());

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

function topBar(current: "dashboard" | "sheet", settings: StickySettings): string {
  const link = (page: string, label: string, here = false) => `<a data-page="${page}" href="#"${here ? ' aria-current="page"' : ""}>${label}</a>`;
  return `<header class="top">
  <a class="brand" data-page="/sticky" href="#" aria-label="Sticky">${icon("mark", "mark")}${icon("wordmark", "wordmark")}</a>
  <nav>${settings.sandbox ? link("/sticky/try", "Sandbox") : ""}${link("/sticky", "Dashboard", current === "dashboard")}${link("/sticky/sheet", "Stickers", current === "sheet")}</nav>
</header>`;
}

// ---------------------------------------------------------------- stickers

const SHEET_CSS = `
  body { background: var(--bg-3); }
  .bar { width: 210mm; max-width: calc(100% - 32px); margin: 0 auto; padding: 40px 0 26px; display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; }
  .bar h1 { margin: 0; font-weight: 500; font-size: 34px; line-height: 1.1; letter-spacing: -0.035em; }
  .bar p { margin: 8px 0 0; color: var(--ink-3); }
  .bar .acts { display: flex; gap: 12px; align-items: flex-end; flex-wrap: wrap; justify-content: flex-end; }
  .pick { display: grid; gap: 5px; font-size: 13px; color: var(--ink-3); }
  .pick select { font: inherit; font-size: 15px; color: var(--ink); background: var(--bg); border: 1px solid var(--line-3); border-radius: 8px; height: 40px; padding: 0 10px; }
  .which { width: 210mm; max-width: calc(100% - 32px); margin: 0 auto 26px; display: flex; flex-wrap: wrap; gap: 8px 22px; font-size: 15px; }
  .which label { display: flex; align-items: center; gap: 8px; cursor: pointer; }
  .which input { width: 17px; height: 17px; accent-color: var(--accent); }
  .dead { box-sizing: border-box; width: 210mm; max-width: calc(100% - 32px); margin: 0 auto 26px; padding: 16px 20px; border: 1px solid var(--crit); border-left-width: 4px; background: var(--bg); }
  .bar .btn:disabled { opacity: 0.35; cursor: not-allowed; }
  .dead code { white-space: nowrap; }
  .dead b { color: var(--crit); font-weight: 500; }
  .paper { width: 210mm; min-height: 297mm; margin: 0 auto 60px; padding: 10mm; background: #fff; box-shadow: 0 0 0 1px var(--line-2); }
  .sheet { display: grid; grid-template-columns: repeat(3, 60mm); gap: 5mm; }
  .sticker { width: 60mm; height: 78mm; background: #2449e8; color: #fff; border-radius: 3mm; padding: 4.2mm 4.2mm 3.8mm; display: flex; flex-direction: column; break-inside: avoid; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .paper.letter { width: 215.9mm; min-height: 279.4mm; padding: 10mm 12.9mm; }
  .sticker header { display: flex; justify-content: space-between; align-items: flex-start; }
  .sticker header .i { width: 8.6mm; height: 8.6mm; }
  .sticker h2 { margin: -0.7mm 0 0; font: 500 6.6mm/1.03 var(--sans); letter-spacing: -0.045em; }
  .sticker h2.long { font-size: 4.5mm; line-height: 1.12; min-height: 13mm; }
  .sticker .middle { display: flex; justify-content: space-between; margin: 2.6mm 0 2.3mm; height: 39mm; }
  /* The white edge is as wide as four squares of the code, which scanners need. */
  .sticker .qr { width: 39mm; height: 39mm; background: #fff; border-radius: 1.4mm; padding: 4.2mm; }
  .sticker .qr svg { width: 100%; height: 100%; display: block; }
  .sticker .side { width: 8.6mm; display: flex; flex-direction: column; align-items: center; justify-content: space-between; }
  /* The name, not the mark: next to the code, the mark reads as one more QR corner and scanners give up. */
  .sticker .side .i { width: 8.6mm; height: 3.1mm; }
  .sticker .code { writing-mode: vertical-rl; margin: 0; font: 500 3.1mm/1 var(--mono); letter-spacing: 0.05em; }
  .sticker .name { margin: 0; font: 500 3.5mm/1.2 var(--sans); letter-spacing: -0.02em; }
  .sticker .name { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .sticker .name.long { font-size: 2.9mm; line-height: 1.45; }
  .sticker .say { margin: auto 0 0; font: 400 2.75mm/1.2 var(--sans); letter-spacing: -0.005em; }
  .slot { width: 60mm; height: 78mm; border: 1px dashed var(--line-3); border-radius: 3mm; }
  .light .sticker { background: #fff; color: #0b1015; box-shadow: inset 0 0 0 0.35mm #2449e8; }
  .light .sticker h2, .light .sticker header, .light .sticker .side .i { color: #2449e8; }
  .light .sticker .qr { padding: 2mm; margin-left: -2mm; }
  .empty { width: 210mm; max-width: calc(100% - 32px); margin: 0 auto; border: 1px solid var(--line-2); background: var(--bg); padding: 56px 24px; text-align: center; color: var(--ink-3); }
  .empty b { display: block; color: var(--ink); font-weight: 500; font-size: 20px; letter-spacing: -0.02em; margin-bottom: 6px; }
  .empty .i { width: 48px; height: 48px; margin: 0 auto 18px; color: var(--accent); }
  @media (max-width: 860px) { .slot { display: none; } .paper { width: auto; min-height: 0; background: none; box-shadow: none; padding: 0 16px; } .sheet { grid-template-columns: repeat(auto-fit, 60mm); justify-content: center; } .bar { flex-direction: column; align-items: flex-start; } }
  @media print { body { background: #fff; } header.top, .bar, .which, .dead { display: none; } .slot { border-color: transparent; } .paper, .paper.letter { width: 190mm; min-height: 0; margin: 0 auto; padding: 0; box-shadow: none; } .paper + .paper { break-before: page; } .sheet { grid-template-columns: repeat(3, 60mm); } }
`;

export type SheetOptions = {
  /** Sticker codes, with commas. Without it, all of them. */
  only?: string;
  copies?: string;
  /** Places at the start that are gone from a sheet that was used before. */
  skip?: string;
  paper?: string;
  /** Cards to give with the stickers, instead of the stickers. */
  card?: string;
  /** What a sticker says, in the language of whoever it is for. */
  wordsOf?: (device: Device) => Words;
};
const PLACES = 9;

function stickerHtml(device: Device, settings: StickySettings, words: Words): string {
  const [first, ...rest] = words.stickerTitle.split(/(?<=[.?!؟。？！])\s*/).filter(Boolean);
  // A router is scanned when there is no Wi-Fi, by a phone that still tries to use it.
  const say = device.kind === "router" ? words.stickerOffline : words.stickerSay;
  const long = words.stickerTitle.length > 27 ? " long" : "";
  return `<article class="sticker"${RTL.test(words.stickerTitle) ? ' dir="rtl"' : ""}>
  <header><h2 class="title${long}">${esc(first)}${rest.length ? `<br>${esc(rest.join(" "))}` : ""}</h2>${drawing(device)}</header>
  <div class="middle"><div class="qr">${qrSvg(stickerLink(device, settings))}</div><div class="side"><p class="code">${esc(device.code)}</p>${icon("wordmark")}</div></div>
  <p class="name${device.nickname.length > 28 ? " long" : ""}" dir="auto">${esc(device.nickname)}</p>
  <p class="say">${esc(say)}</p>
</article>`;
}

const SHEET_SCRIPT = `<script>
function go(name, value) {
  var here = new URL(location.href);
  if (value) here.searchParams.set(name, value); else here.searchParams.delete(name);
  location.href = here.href;
}
document.getElementById("what").addEventListener("click", function (event) {
  var at = [].slice.call(this.children).indexOf(event.target);
  if (at >= 0) go("card", at ? "1" : "");
});
var ink = document.getElementById("ink");
if (ink) ink.addEventListener("click", function (event) {
  var buttons = [].slice.call(this.children), at = buttons.indexOf(event.target);
  if (at < 0) return;
  buttons.forEach(function (button, index) { button.className = index === at ? "on" : ""; });
  document.getElementById("sheets").classList.toggle("light", at === 1);
});
document.querySelectorAll("[data-set]").forEach(function (list) { list.addEventListener("change", function () { go(list.dataset.set, list.value); }); });
document.querySelector(".which").addEventListener("change", function () {
  var all = [].slice.call(this.querySelectorAll("input")), on = all.filter(function (box) { return box.checked; });
  go("only", on.length === all.length ? "" : on.map(function (box) { return box.value; }).join(",") || "none");
});
</script>`;

export function sheetHtml(devices: Device[], settings: StickySettings, options: SheetOptions = {}): string {
  const number = (value: string | undefined, max: number): number => Math.min(max, Math.max(0, Math.trunc(Number(value)) || 0));
  const wanted = new Set((options.only ?? "").toUpperCase().split(",").filter(Boolean));
  const chosen = wanted.size ? devices.filter((device) => wanted.has(device.code)) : devices;
  const copies = number(options.copies, 9) || 1;
  const skip = number(options.skip, PLACES - 1);
  const letter = options.paper === "letter";
  const stickers = chosen.flatMap((device) => Array<string>(copies).fill(stickerHtml(device, settings, options.wordsOf?.(device) ?? ENGLISH)));
  const free = '<i class="slot"></i>';
  const places = [...Array<string>(skip).fill(free), ...stickers];
  while (places.length % PLACES) places.push(free);
  const sheets = Array.from({ length: places.length / PLACES }, (_, at) => `<main class="paper${letter ? " letter" : ""}"><div class="sheet">${places.slice(at * PLACES, (at + 1) * PLACES).join("\n")}</div></main>`);
  const pick = (name: string, values: [string, string][], now: string) => `<label class="pick">${name}<select data-set="${name === "Paper" ? "paper" : name === "Copies" ? "copies" : "skip"}">${values.map(([value, text]) => `<option value="${value}"${value === now ? " selected" : ""}>${text}</option>`).join("")}</select></label>`;
  const numbers = (from: number, to: number): [string, string][] => Array.from({ length: to - from + 1 }, (_, at) => [String(from + at), String(from + at)]);
  // A sticker without a link opens nothing, and nobody notices before it is on the fridge.
  const dead = !settings.telegramBot && !settings.whatsappNumber && !settings.sandbox;
  const which = `<form class="which">${devices.map((device) => `<label><input type="checkbox" value="${esc(device.code)}"${chosen.includes(device) ? " checked" : ""}>${esc(device.nickname)}</label>`).join("")}</form>`;
  const what = `<span class="seg" id="what"><button type="button"${options.card ? "" : ' class="on"'}>Stickers</button><button type="button"${options.card ? ' class="on"' : ""}>Gift card</button></span>`;
  const print = `<button class="btn solid" onclick="window.print()"${dead ? " disabled" : ""}>Print</button>`;
  const cards = options.card ? cardsFor(chosen) : [];
  const app = settings.telegramBot || settings.sandbox ? "Telegram" : "WhatsApp";
  const page = devices.length
    ? options.card
      ? `<div class="bar"><div><h1>${cards.length ? `${count(cards.length, "card")} to give with the stickers` : "Nothing chosen"}</h1><p>Print on one side, at 100 %. Fold the top half behind, then the left half behind. Their phone needs ${app}: install it, and scan one sticker together.</p></div>
<div class="acts">${what}${pick("Paper", [["a4", "A4"], ["letter", "Letter"]], letter ? "letter" : "a4")}${print}</div></div>
${which}
<style media="print">@page { size: ${letter ? "letter" : "A4"}; margin: 0; }</style>
${cards.map((theirs) => giftCardHtml(theirs, { name: settings.ownerName, phone: settings.ownerPhone }, options.wordsOf?.(theirs[0]) ?? ENGLISH, letter)).join("\n")}
${SHEET_SCRIPT}`
      : `<div class="bar"><div><h1>${chosen.length ? `${count(stickers.length, "sticker")}, ready to print` : "Nothing chosen"}</h1><p>One page holds nine, 60 by 78 mm each. Print at 100 %, not "fit to page".</p></div>
<div class="acts">${what}${pick("Paper", [["a4", "A4"], ["letter", "Letter"]], letter ? "letter" : "a4")}${pick("Copies", numbers(1, 9), String(copies))}${pick("First free place", Array.from({ length: PLACES }, (_, at): [string, string] => [String(at), String(at + 1)]), String(skip))}<span class="seg" id="ink"><button type="button" class="on">Colour</button><button type="button">Save ink</button></span>${print}</div></div>
${dead ? `<p class="dead" role="alert"><b>Do not print these yet.</b> Sticky does not know your bot, so they open nothing. Run <code>openclaw sticky setup --telegram-bot &lt;name&gt;</code>, then open this page again.</p>` : ""}
${which}
<style media="print">@page { size: ${letter ? "letter" : "A4"}; margin: 10mm; }</style>
<div id="sheets">${sheets.join("\n")}</div>
${SHEET_SCRIPT}`
    : `<div class="bar"><div><h1>No stickers yet</h1></div></div><div class="empty">${icon("scan")}<b>Add the first device</b>Send your agent a photo of a device label. It finds the manual and makes the sticker.</div>`;
  return `${head("Sticky stickers", options.card ? SHEET_CSS + CARD_CSS : SHEET_CSS)}
<body>${topBar("sheet", settings)}
${page}
</body></html>`;
}

// ---------------------------------------------------------------- dashboard

const DASH_CSS = `
  body { display: flex; flex-direction: column; min-height: 100vh; }
  main { width: 100%; max-width: 1240px; margin: 0 auto; padding: 0 32px 1px; border: solid var(--line); border-width: 0 1px; flex: 1; }
  .band { position: relative; background: var(--field); color: #fff; }
  .band h1 { position: relative; box-sizing: border-box; width: 100%; max-width: 1240px; margin: 0 auto; padding: 62px 33px 58px; font-weight: 500; font-size: 54px; line-height: 1.03; letter-spacing: -0.047em; }
  .band h1 span { display: block; text-wrap: balance; }
  main { padding-top: 44px; }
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
  .need .what.wide { grid-column: 2 / -1; }
  .need .lost { margin-top: 10px; color: var(--crit); }
  .need h3 { margin: 6px 0 8px; font-weight: 500; font-size: 22px; line-height: 1.22; letter-spacing: -0.025em; }
  .need p { margin: 0; color: var(--ink-2); max-width: 620px; }
  .need .photos { display: flex; gap: 10px; margin-top: 16px; }
  .need .photos img { display: block; height: 128px; max-width: 220px; object-fit: cover; border: 1px solid var(--line-2); }
  .need .act { border-left: 1px solid var(--line); padding: 22px 24px; background: var(--bg-2); display: flex; flex-direction: column; gap: 10px; }
  .need.answered { border-left-color: var(--accent); }
  .need.answered .pic { color: var(--accent-text); }
  .need .act q { quotes: none; display: block; align-self: flex-end; background: var(--solid); color: #fff; border-radius: 15px 15px 4px 15px; padding: 8px 13px; font-size: 14px; line-height: 1.4; }

  .week { display: grid; grid-template-columns: repeat(5, 1fr); }
  .week > div { padding: 20px 22px 20px; min-width: 0; }
  .week > div + div { border-left: 1px solid var(--line-2); }
  .week b { display: block; font-weight: 400; font-size: 46px; line-height: 1; letter-spacing: -0.045em; }
  .week .main b { color: var(--accent-text); }
  .week p { margin: 8px 0 0; font-size: 14px; line-height: 1.35; color: var(--ink-2); }
  .days { display: grid; grid-template-columns: repeat(7, 9px); gap: 3px; margin-top: 18px; }
  .days span { display: flex; flex-direction: column-reverse; gap: 3px; }
  .days i { height: 9px; background: var(--empty); }
  .days i.on { background: var(--c-55); }
  .week .main .days i.on { background: var(--accent); }

  .first { display: grid; grid-template-columns: repeat(3, 1fr); }
  .first > div { padding: 28px 26px 32px; }
  .first > div + div { border-left: 1px solid var(--line-2); }
  .first .i { width: 48px; height: 48px; color: var(--accent-text); margin-bottom: 34px; }
  .first b { display: block; font-weight: 500; font-size: 21px; line-height: 1.2; letter-spacing: -0.025em; }
  .first p { margin: 8px 0 0; color: var(--ink-2); }

  .devices { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 1px; }
  .device { box-shadow: 0 0 0 1px var(--line-2); padding: 22px; display: flex; flex-direction: column; }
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
  .device dd a, .ready .card > span:last-child a, .device .next a { color: var(--accent-text); text-underline-offset: 3px; }
  .device .next { margin: 10px 0 0; color: var(--ink-3); font-size: 13px; line-height: 1.45; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }

  .ready details + details { border-top: 1px solid var(--line-2); }
  .ready summary { display: grid; grid-template-columns: 26px minmax(0, 1fr) auto 14px; gap: 14px; align-items: center; padding: 15px 22px; cursor: pointer; list-style: none; }
  .ready summary::-webkit-details-marker { display: none; }
  .ready summary:hover { background: var(--bg-2); }
  .ready summary .i { width: 26px; height: 26px; color: var(--accent-text); }
  .ready summary b { font-weight: 500; }
  .ready summary::after { content: ""; width: 7px; height: 7px; border: solid var(--ink-3); border-width: 0 1.5px 1.5px 0; transform: rotate(45deg) translate(-2px, -2px); }
  .ready details[open] summary::after { transform: rotate(-135deg) translate(-2px, -2px); }
  .ready .cards { border-top: 1px solid var(--line); background: var(--bg-2); }
  .ready .card { display: grid; grid-template-columns: 230px minmax(0, 1fr) 92px; gap: 20px; padding: 14px 22px 15px; }
  .ready .card + .card { border-top: 1px solid var(--line); }
  .ready .key { justify-self: start; align-self: start; border: 1px solid var(--c-30); border-radius: 10px; background: var(--bg); color: var(--accent-text); font-weight: 500; font-size: 14px; line-height: 1.3; padding: 6px 12px; }
  .ready ol { margin: 6px 0 0; padding: 0 0 0 18px; color: var(--ink-2); font-size: 14px; line-height: 1.5; }
  .ready .card small { display: block; margin-top: 6px; font-size: 14px; color: var(--ink-3); }
  .ready .card > span:last-child { font: 400 12px/22px var(--mono); color: var(--ink-3); text-align: right; }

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
    .need.answered { border-left-color: var(--accent); }
  .need.answered .pic { color: var(--accent-text); }
  .need .act q { align-self: flex-start; border-radius: 15px 15px 15px 4px; }
    .ready .card { grid-template-columns: minmax(0, 1fr) auto; gap: 8px 16px; }
    .ready .card > div { grid-column: 1 / -1; grid-row: 2; }
    .log > div, .log.safety > div { grid-template-columns: minmax(0, 1fr) auto; gap: 6px 16px; }
    .log > div > :nth-child(n + 2):not(time) { grid-column: 1 / -1; }
    .log > div > time { grid-row: 1; grid-column: 2; }
  }
  @media (max-width: 720px) {
    main { padding: 0 16px; border: 0; }
    main { padding-top: 26px; }
    .band h1 { font-size: 35px; padding: 38px 16px 34px; }
    section { margin-bottom: 38px; }
    .first { grid-template-columns: 1fr; }
    .first > div + div { border-left: 0; border-top: 1px solid var(--line-2); }
    .first .i { margin-bottom: 18px; }
    .week { grid-template-columns: 1fr 1fr; }
    .week > div { border-top: 1px solid var(--line-2); padding: 16px; }
    .week > div:nth-child(-n + 2) { border-top: 0; }
    .week > div:nth-child(odd) { border-left: 0; }
    .week > div:last-child { grid-column: 1 / -1; }
    .devices { grid-template-columns: 1fr; }
  }
`;

const REASON: Record<string, string> = { scam: "Likely scam", danger: "Danger", new_device: "No sticker yet" };

const webLink = (url: string | undefined): string | undefined => (url && /^https?:\/\//i.test(url) ? url : undefined);
/** Where a ready answer comes from: a picture of the page with the right part marked, or the maker's file on the web. */
function source(store: Store, device: Device, { id, page }: Card): string {
  if (!page) return "";
  if (store.manualPdf(device.id)) return `<a data-page="/sticky/page" data-with="device=${esc(encodeURIComponent(device.id))}&amp;card=${esc(id)}" href="#" target="_blank" title="See the page this answer comes from">page ${page}</a>`;
  const { manual } = device;
  const words = manual?.paged === false ? `part ${page}` : `page ${page}`;
  const url = manual?.paged === false ? undefined : webLink(manual?.url);
  return url ? `<a href="${esc(url.replace(/#.*$/, ""))}#page=${page}" target="_blank" rel="noopener noreferrer" title="Open the manual at this page">${words}</a>` : words;
}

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

/** One that OpenClaw has cleared away meanwhile leaves no hole. */
const photosOf = (c: Case): string =>
  c.photos?.length ? `<div class="photos">${c.photos.map((_, at) => `<a data-page="/sticky/photo" data-with="case=${esc(c.id)}&amp;at=${at}" href="#" target="_blank"><img data-page="/sticky/photo" data-with="case=${esc(c.id)}&amp;at=${at}" alt="Photo ${at + 1} they sent" onerror="this.parentNode.remove()"></a>`).join("")}</div>` : "";

export function dashboardHtml(store: Store, settings: StickySettings): string {
  const db = store.read();
  const stats = weekStats(store);
  const due = dueWork(store);
  const devices = store.listDevices();
  const who = (c: Case) => store.speakerForOwner(c.personKey) ?? "Someone";
  const where = (c: Case) => db.devices[c.deviceId]?.nickname ?? c.deviceId;

  const passedOn = db.cases.filter((c) => c.status === "escalated").reverse();
  const needs = waitingCases(store).reverse();
  const needRows = [...needs, ...passedOn.filter(ownerAnswered)]
    .map((c) => {
      const device = db.devices[c.deviceId];
      const reason = REASON[c.escalation?.reason ?? ""];
      const wish = isWish(c);
      const picture = icon(wish ? "device" : reason || !device ? "warning" : drawingName(device));
      const act = ownerAnswered(c)
        ? `<span class="dim">You answered ${ago(c.ownerReply!.at)}. Tell your agent when it is dealt with.</span><q>${esc(c.ownerReply!.text)}</q>`
        : `<span class="dim">Answer from your own chat. Sticky passes it on.</span><q>Tell ${esc(store.speakerForOwner(c.personKey) ?? "them")} I'll call in 10 minutes.</q>`;
      const status = ownerAnswered(c) ? `<span class="status"><i class="g ring"></i>${esc(reason ?? "Passed to you")}, still open</span>` : `<span class="status crit"><i class="g crit"></i>${esc(reason ?? "Needs you")}</span>`;
      return `<article class="need${ownerAnswered(c) ? " answered" : ""}"><div class="pic">${picture}</div>
<div class="what">${status}<h3>${esc(who(c))}, ${ago(c.escalation?.at ?? c.updatedAt)}</h3><p>${esc(c.escalation?.summary ?? c.problem)}</p>${c.escalation?.delivered === false ? `<p class="lost">The alert did not reach your chat. ${esc(who(c))} was told to call you.</p>` : ""}${photosOf(c)}</div>
<div class="act">${act}</div></article>`;
    })
    .join("\n");

  const trouble = [
    db.undelivered?.length ? [`${count(db.undelivered.length, "alert has", "alerts have")} not reached you`, "Sticky keeps trying. Has your bot been stopped, or did you never write to it from your own chat?"] : undefined,
    (db.checksMissed ?? 0) >= 3 ? ["The safety check does not answer", "Until it does, only simple word rules look for scams and dangers. Is the model signed in, and is anything left of its plan?"] : undefined,
    !settings.telegramBot && !settings.whatsappNumber && !settings.sandbox && devices.length ? ["The stickers open nothing yet", "Sticky does not know your bot. Run: openclaw sticky setup --telegram-bot <name>"] : undefined,
  ].flatMap((one) => (one ? [`<article class="need"><div class="pic">${icon("warning")}</div><div class="what wide"><span class="status crit"><i class="g crit"></i>Sticky itself</span><h3>${esc(one[0])}</h3><p>${esc(one[1])}</p></div></article>`] : []));

  const since = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const cases = db.cases.filter((c) => c.openedAt >= since);
  const times = (kinds: string[]) => db.audit.filter((event) => event.at >= since && kinds.includes(event.kind)).map((event) => event.at);
  const refused = ["tool_blocked", "reply_replaced", "unbound_turned_away", "tripwire"];
  // Seven columns with one of them filled say nothing, so the days wait until two have something in them.
  const spread = new Set([...db.audit.map((event) => event.at), ...cases.map((c) => c.openedAt)].filter((at) => at >= since).map((at) => new Date(at).toDateString())).size > 1;
  const tile = (value: number, label: string, at: string[], main = false) => `<div${main ? ' class="main"' : ""}><b>${value}</b><p>${label}</p>${spread ? sevenDays(at) : ""}</div>`;
  const week = [
    tile(stats.scans, "stickers scanned", times(["scan"])),
    tile(stats.opened, "questions asked", cases.map((c) => c.openedAt)),
    tile(stats.resolvedWithoutOwner, "fixed without you", cases.filter((c) => c.status === "resolved" && !c.escalation).map((c) => c.updatedAt), true),
    tile(stats.escalated, "passed to you", cases.filter((c) => c.escalation).map((c) => c.escalation!.at)),
    tile(stats.tripwires + stats.blockedToolCalls + stats.repliesReplaced + stats.strangersTurnedAway, "flagged or refused", times(refused)),
  ].join("");

  const manualOf = (device: Device): string => {
    if (!device.manual) return "none";
    const length = count(device.manual.pages, device.manual.paged === false ? "part" : "page");
    const url = webLink(device.manual.url);
    return url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" title="${esc(device.manual.title ?? "Open the manual")}">${length}</a>` : length;
  };
  const retired = Object.values(db.devices).filter((device) => device.retiredAt);
  const deviceCells = devices
    .map((device) => {
      const wanted = webLink(device.manualWanted);
      const next = [...device.maintenance].sort((x, y) => x.nextDue.localeCompare(y.nextDue))[0];
      const made = [device.make, device.model].filter(Boolean).join(" ") || "model not recorded";
      return `<article class="device"><div class="row">${drawing(device)}<div class="qr">${qrSvg(stickerLink(device, settings))}</div></div>
<h3>${esc(device.nickname)}</h3><p class="model">${esc(made)}${device.forPerson ? `, for ${esc(device.forPerson)}` : ""}</p>
<dl><div><dt>Manual</dt><dd>${manualOf(device)}</dd></div><div><dt>Codes and lights explained</dt><dd>${device.profile?.errorCodes.length ?? 0}</dd></div><div><dt>Ready answers</dt><dd>${device.cards?.[HOME_LANGUAGE]?.length ?? 0}</dd></div>${next ? `<div><dt>Next upkeep</dt><dd>${day(next.nextDue)}</dd></div>` : ""}${device.warrantyUntil ? `<div><dt>Warranty</dt><dd>${device.warrantyUntil >= new Date().toISOString().slice(0, 10) ? "until" : "ended"} ${new Date(device.warrantyUntil).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</dd></div>` : ""}<div><dt>Sticker</dt><dd>${esc(device.code)}</dd></div></dl>
${next ? `<p class="next">${esc(next.task)}</p>` : ""}${wanted ? `<p class="next">The maker's site only lets people in. Save the manual <a href="${esc(wanted)}" target="_blank" rel="noopener noreferrer">from here</a> and send it to your agent.</p>` : ""}</article>`;
    })
    .join("\n");

  // The owner can read every answer their family may get without a model having a say in it.
  const prepared = devices.filter((device) => device.cards?.[HOME_LANGUAGE]?.length);
  const readyRows = prepared
    .map((device) => {
      const cards = device.cards![HOME_LANGUAGE];
      const others = Object.keys(device.cards!).filter((language) => language !== HOME_LANGUAGE).map(languageName);
      const rows = cards.map((card) => `<div class="card"><span class="key">${esc(card.see)}</span><div>${esc(card.means)}${card.steps.length ? `<ol>${card.steps.map((step) => `<li>${esc(step)}</li>`).join("")}</ol>` : `<small>Not one to fix at home, so you are called.</small>`}</div><span>${source(store, device, card)}</span></div>`);
      const hidden = device.hidden?.length ? `<div class="card"><small>You took out ${count(device.hidden.length, "answer")}: ${esc(device.hidden.join(", "))}. The helper answers those from the manual.</small></div>` : "";
      return `<details id="ready-${esc(device.code)}"><summary>${drawing(device)}<b>${esc(device.nickname)}</b><span class="dim">${count(cards.length, "answer")}${others.length ? `, also in ${esc(others.join(", "))}` : ""}</span></summary><div class="cards">${rows.join("")}${hidden}</div></details>`;
    })
    .join("\n");

  const status = (c: Case) =>
    c.status === "resolved" ? `<span class="status"><i class="g"></i>Fixed</span>` : ownerAnswered(c) ? `<span class="status"><i class="g ring"></i>Answered</span>` : c.status === "escalated" ? `<span class="status crit"><i class="g crit"></i>With you</span>` : `<span class="status"><i class="g ring"></i>Open</span>`;
  const outcome = (c: Case) => {
    if (c.status === "escalated") return ownerAnswered(c) ? "You answered, see above." : "Passed to you, see above.";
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

  const phones = Object.values(db.people)
    .filter((person) => person.devices?.length || person.blocked)
    .sort((x, y) => y.lastSeen.localeCompare(x.lastSeen))
    .slice(0, 30)
    .map((person) => {
      const uses = (person.devices ?? []).flatMap((id) => db.devices[id]?.nickname ?? []).join(", ");
      const role = person.blocked ? "Shut out" : db.owner?.backup === person.key ? "Stands in for you" : "Family";
      return `<div><span class="status${person.blocked ? " crit" : ""}"><i class="g ${person.blocked ? "crit" : db.owner?.backup === person.key ? "ring" : ""}"></i>${role}</span><span><b>${esc(person.name ?? "No name yet")}</b><small>${person.nameFromApp ? "the name on their chat account" : person.language ? `writes ${esc(languageName(person.language))}` : ""}</small></span><span>${esc(uses)}</span><time>${ago(person.lastSeen)}</time></div>`;
    })
    .join("\n");

  const isNew = !devices.length && !db.cases.length;
  const headline = isNew ? "Add the first device." : trouble.length && !needs.length ? "Sticky needs a look." : needs.length ? `${count(needs.length, "thing needs", "things need")} you.` : passedOn.length ? "You have answered everyone." : "Nothing needs you.";
  const summary = stats.opened ? `${stats.resolvedWithoutOwner}\u00a0of\u00a0${stats.opened} question${stats.opened === 1 ? "" : "s"} fixed without you.` : isNew ? "One photo of its label is enough." : "Nobody asked for help this week.";
  const rounds = due.followUps.length + due.maintenance.length ? `Next rounds: ${count(due.followUps.length, "follow-up")}, ${count(due.maintenance.length, "upkeep reminder")}` : "";
  const section = (title: string, body: string, side = "") => `<section><div class="title"><h2>${title}</h2><span class="dim">${side}</span></div>${body}</section>`;

  const firstSteps = [
    ["photo", "Send a photo of the label", "To your own agent, in your own chat. A make and model in words works too."],
    ["scan", "Print the sticker", "The agent finds the maker's manual, indexes every page and makes the sticker."],
    ["phone", "Family scans it", "They say what is wrong, in any language. You hear about it only when it matters."],
  ].map(([name, title, words]) => `<div>${icon(name)}<b>${title}</b><p>${words}</p></div>`);
  const body = isNew
    ? `<section><div class="grid first">${firstSteps.join("")}</div></section>`
    : `${trouble.length || needRows ? `<section><div class="grid">${trouble.join("\n")}${needRows}</div></section>` : ""}
${section("Last 7 days", `<div class="grid week">${week}</div>`, rounds)}
${section("Devices", devices.length ? `<div class="grid devices">${deviceCells}</div>` : `<div class="grid empty">No devices. Send your agent a photo of a device label to add one.</div>`, retired.length ? `Out of service: ${esc(retired.map((device) => device.nickname).join(", "))}` : "")}
${readyRows ? section("Ready answers", `<div class="grid ready">${readyRows}</div>`, "Written from the manual and checked against it. Something wrong? Tell your agent to take it out, and it is gone at once.") : ""}
${section("Cases", caseRows ? `<div class="grid log">${caseRows}</div>` : `<div class="grid empty">Nobody has needed help yet.</div>`)}
${phones ? section("People", `<div class="grid log">${phones}</div>`, "Every phone that has scanned a sticker. Not one of yours? Tell your agent to shut it out.") : ""}
${section("Safety log", safetyRows ? `<div class="grid log safety">${safetyRows}</div>` : `<div class="grid empty">Nothing flagged or refused yet.</div>`)}`;

  return `${head("Sticky", DASH_CSS)}
<body>${topBar("dashboard", settings)}
<div class="band"><canvas class="field" data-cell="5" data-seed="23" data-rise="0.5" aria-hidden="true"></canvas><h1 data-live>${headline} <span>${summary}</span></h1></div>
<main data-live>
${body}
</main>
<footer>All of this stays on this machine.</footer>
<script>
// Keeps the page current without losing the reader's place.
var shown = [];
setInterval(function () {
  fetch(location.href).then(function (response) { return response.ok ? response.text() : ""; }).then(function (html) {
    var next = html && new DOMParser().parseFromString(html, "text/html").querySelectorAll("[data-live]");
    if (next) document.querySelectorAll("[data-live]").forEach(function (part, index) {
      var fresh = next[index] && next[index].innerHTML;
      if (!fresh || fresh === (shown[index] || part.innerHTML)) return;
      shown[index] = fresh;
      var open = [].map.call(part.querySelectorAll("details[open]"), function (entry) { return entry.id; });
      part.innerHTML = fresh;
      open.forEach(function (id) { var entry = document.getElementById(id); if (entry) entry.open = true; });
    });
  }).catch(function () {});
}, 5000);
</script>
</body></html>`;
}
