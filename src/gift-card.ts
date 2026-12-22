/**
 * A card to give with the stickers. A sticker that turns up on the washing machine explains nothing,
 * and the first time it is needed is a bad moment to learn what it is for.
 *
 * One sheet, printed on one side and folded twice. The two upper quarters stand on their heads, so
 * that they are the right way up inside the folded card.
 */
import { DRAWN, drawing, drawingName, esc, icon, RTL } from "./html.ts";
import type { Device } from "./types.ts";
import { say, type Words } from "./words.ts";

export const CARD_CSS = `
  .paper.fold { position: relative; height: 297mm; padding: 0; display: grid; grid-template: 1fr 1fr / 1fr 1fr; overflow: hidden; color: #0b1015; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .paper.fold.letter { height: 279.4mm; padding: 0; }
  .fold .up { transform: rotate(180deg); }
  .fold > section { margin: 0; padding: 10mm 11mm; display: flex; flex-direction: column; min-width: 0; min-height: 0; }
  .fold .tick { position: absolute; background: #b9bcc2; }
  .fold .tick.across { width: 5mm; height: 0.2mm; top: 50%; } .fold .tick.down { height: 5mm; width: 0.2mm; left: 50%; }
  .fold .front { padding: 7mm; }
  .fold .wrap { position: relative; flex: 1; background: #2449e8; color: #fff; overflow: hidden; border-radius: 2.5mm; }
  .fold .wrap .pattern { position: absolute; inset: -5mm -4mm; display: grid; grid-template-columns: repeat(6, 1fr); place-items: center; row-gap: 5.4mm; align-content: start; opacity: 0.42; }
  .fold .wrap .pattern .i { width: 9.6mm; height: 9.6mm; }
  .fold .wrap .pattern .i:nth-child(12n + 7), .fold .wrap .pattern .i:nth-child(12n + 8), .fold .wrap .pattern .i:nth-child(12n + 9), .fold .wrap .pattern .i:nth-child(12n + 10), .fold .wrap .pattern .i:nth-child(12n + 11), .fold .wrap .pattern .i:nth-child(12n + 12) { transform: translateX(7.7mm); }
  .fold .band { position: absolute; background: #fff; }
  .fold .band.down { width: 9mm; left: calc(50% - 4.5mm); top: 0; bottom: 0; } .fold .band.across { height: 9mm; top: 37mm; left: 0; right: 0; }
  .fold .bow { fill: currentColor; stroke-linejoin: miter; position: absolute; width: 38mm; height: 38mm; left: calc(50% - 19mm); top: 23.5mm; color: #fff; overflow: visible; }
  .fold .bow .edge { stroke: #2449e8; stroke-width: 2; }
  .fold .tag { position: absolute; left: 11mm; right: 11mm; top: 72mm; background: #fff; color: #2449e8; border-radius: 2mm; padding: 7mm 7mm 6.4mm; }
  .fold .tag b { display: block; font: 500 11mm/1.02 var(--sans); letter-spacing: -0.05em; overflow-wrap: anywhere; }
  .fold .tag b.long { font-size: 7.6mm; line-height: 1.08; }
  .fold .tag span { display: block; margin-top: 3.4mm; font: 400 4.6mm/1.25 var(--sans); letter-spacing: -0.015em; }
  .fold h2 { margin: 0 0 5mm; font: 500 7.4mm/1.12 var(--sans); letter-spacing: -0.04em; color: #2449e8; }
  .fold ul, .fold ol { list-style: none; margin: 0; padding: 0; }
  .fold li { display: flex; gap: 5mm; align-items: center; padding: 4.2mm 0; border-top: 0.25mm solid #d9dce3; font: 400 5mm/1.28 var(--sans); letter-spacing: -0.015em; }
  .fold li:last-child { border-bottom: 0.25mm solid #d9dce3; }
  .fold li .i { width: 11.2mm; height: 11.2mm; color: #2449e8; flex: none; }
  .fold ul.many li { padding: 1.7mm 0; font-size: 4mm; } .fold ul.many li .i { width: 8mm; height: 8mm; }
  .fold ol li { align-items: flex-start; padding: 4.4mm 0; font-size: 4.7mm; }
  .fold .safe { margin: auto 0 0; padding-top: 3mm; font: 400 3.9mm/1.34 var(--sans); color: #4d5257; }
  .fold .back { align-items: center; justify-content: flex-end; text-align: center; }
  .fold .back p { margin: 0 0 6mm; font: 400 4.4mm/1.5 var(--sans); color: #4d5257; }
  .fold .back .i { width: 17mm; height: 6.2mm; color: #2449e8; }
  @media (max-width: 860px) { .paper.fold { width: 210mm; background: #fff; zoom: 0.45; } }
  @media print { .paper.fold { width: 210mm; height: 297mm; margin: 0; padding: 0; } .paper.fold.letter { width: 215.9mm; height: 279.4mm; margin: 0; padding: 0; } }
`;

export type Giver = { name: string; phone?: string };

/** One card for each person, about the things they use. */
export function cardsFor(devices: Device[]): Device[][] {
  const people = new Map<string, Device[]>();
  for (const device of devices) {
    const who = (device.forPerson ?? "").trim().toLowerCase();
    people.set(who, [...(people.get(who) ?? []), device]);
  }
  return [...people.values()];
}

export function giftCardHtml(devices: Device[], giver: Giver, words: Words, letter = false): string {
  const turned = RTL.test(words.cardScan) ? ' dir="rtl"' : "";
  const [name] = devices.map((device) => device.forPerson?.trim()).filter(Boolean);
  const title = name ? say(words.cardFor, { name }) : words.cardForYou;
  const about = { owner: giver.name };
  // Wrapping paper made of their own things, and of others when there are few.
  const kinds = [...new Set([...devices.map(drawingName), ...DRAWN])].slice(0, 5);
  const pattern = Array.from({ length: 66 }, (_, at) => icon(kinds[(at + Math.floor(at / 6) * 2) % kinds.length])).join("");
  const step = (drawn: string, text: string): string => `<li>${icon(drawn)}<span>${esc(text)}</span></li>`;
  return `<main class="paper fold${letter ? " letter" : ""}">
<section class="up"${turned}><h2>${esc(words.stickerTitle)}</h2><ol>${step("scan", words.cardScan)}${step("phone", words.cardSay)}${step("owner", say(words.cardRest, about))}</ol><p class="safe">${esc(say(words.cardSafe, about))}</p></section>
<section class="up"${turned}><h2>${esc(words.cardOn)}</h2><ul${devices.length > 5 ? ' class="many"' : ""}>${devices.slice(0, 9).map((device) => `<li>${drawing(device)}<span dir="auto">${esc(device.nickname)}</span></li>`).join("")}${devices.length > 9 ? `<li>+ ${devices.length - 9}</li>` : ""}</ul></section>
<section class="back">${giver.phone ? `<p dir="auto">${esc(giver.name)}<br>☎ ${esc(giver.phone)}</p>` : ""}${icon("wordmark")}</section>
<section class="front"><div class="wrap"><div class="pattern">${pattern}</div><i class="band down"></i><i class="band across"></i><svg class="bow" viewBox="0 0 16 16" aria-hidden="true"><use class="edge" href="/sticky/assets/icons.svg#bow"/><use href="/sticky/assets/icons.svg#bow"/></svg><div class="tag"${turned}><b${title.length > 13 ? ' class="long"' : ""}>${esc(title)}</b><span>${esc(say(words.cardFrom, about))}</span></div></div></section>
<i class="tick across" style="left:0"></i><i class="tick across" style="right:0"></i><i class="tick down" style="top:0"></i><i class="tick down" style="bottom:0"></i>
</main>`;
}
