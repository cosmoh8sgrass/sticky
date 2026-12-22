/**
 * The manual's own page as a picture, with the part that matters marked.
 *
 * "The paper light" means nothing to somebody who sees four unlabelled symbols. The page shows the
 * symbol, and the display code the way the display writes it.
 */
import fs from "node:fs";
import { plainKey } from "./cards.ts";
import type { Card } from "./types.ts";

/** Telegram makes a photo smaller than this anyway. */
const LONGEST_SIDE = 1600;
const MARGIN = 24;
/** Half a page in yellow points at nothing. */
const TOO_TALL = 0.45;
/** Words that stand on every page of a manual. */
const COMMON = new Set("the a an is are on in of to it its and or not for with no from your this that be when if at by".split(" "));

type Line = { top: number; bottom: number; left: number; right: number; text: string };
type Picture = { width: number; height: number; rgba: Uint8Array };
type Band = { left: number; right: number; top: number; bottom: number };

/** Dark enough to be print, not paper. */
const isInk = ({ rgba }: Picture, at: number): boolean => rgba[at] + rgba[at + 1] + rgba[at + 2] < 690;

/** The part of the page that has something on it. */
function printed(picture: Picture): Band {
  const { width, height } = picture;
  let [left, right, top, bottom] = [width, -1, height, -1];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if (isInk(picture, (y * width + x) * 4)) {
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        bottom = y;
      }
  return right < 0 ? { left: 0, right: width - 1, top: 0, bottom: height - 1 } : { left: Math.max(0, left - MARGIN), right: Math.min(width - 1, right + MARGIN), top: Math.max(0, top - MARGIN), bottom: Math.min(height - 1, bottom + MARGIN) };
}

type Ruler = { y: number; left: number; right: number };
/** Lines of a table that go all the way across. One that only goes part of the way splits the answers to one problem, and those belong together. */
function rulers(picture: Picture, left: number, right: number): Ruler[] {
  const found: Ruler[] = [];
  for (let y = 0; y < picture.height; y++) {
    let [from, best] = [left, { y, left: 0, right: 0 }];
    for (let x = left; x <= right + 1; x++) {
      if (x <= right && isInk(picture, (y * picture.width + x) * 4)) continue;
      if (x - from > best.right - best.left) best = { y, left: from, right: x };
      from = x + 1;
    }
    if (best.right - best.left > (right - left) * 0.8) found.push(best);
  }
  return found;
}

/** "Blinks" on the button is "is flashing" in the manual. */
const stem = (word: string): string => word.replace(/^flash/, "blink").replace(/(?:ing|ed|es|s)$/, "").replace(/^(?:not|wont|cannot|cant|doesnt|does)$/, "");
const wordsOf = (text: string): string[] => plainKey(text).split(" ").filter((word) => word.length > 1 && !COMMON.has(word)).map(stem).filter(Boolean);

/** A row of a table or a paragraph: what the manual says about one thing. */
export type Part = Band & { text: string };
type Problem = Pick<Card, "see" | "means" | "code" | "steps">;

/** The part that is about this problem, or one for each code on the button. Empty when no part is clearly the one: a wrong mark is worse than none. */
export function partsFor(card: Problem, parts: Part[]): Part[] {
  // "E-12 / E-13" is two codes on one button.
  const codes = (card.code ?? "").split(/[/,]/).map(plainKey).filter(Boolean);
  const exact = parts.filter((part) => codes.some((code) => ` ${plainKey(part.text)} `.includes(` ${code} `)));
  if (exact.length && exact.length <= codes.length) return exact;
  const words = parts.map((part) => new Set(wordsOf(part.text)));
  // A word that is in many parts of this page says little about any of them.
  const weight = (word: string): number => 1 / words.filter((here) => here.has(word)).length;
  const asked = new Set([card.see, card.means, ...card.steps].flatMap(wordsOf));
  const seen = new Set(wordsOf(card.see));
  const scored = parts
    .map((part, at) => {
      const found = [...asked].filter((word) => words[at].has(word));
      // A long paragraph has a little of everything in it.
      const clear = found.length >= asked.size * 0.27 || found.filter((word) => seen.has(word)).length >= seen.size * 0.6;
      return { part, clear: clear && found.length >= 3, score: found.reduce((sum, word) => sum + weight(word) * (seen.has(word) ? 2 : 1), 0) / Math.sqrt(8 + words[at].size) };
    })
    .sort((a, b) => b.score - a.score);
  const [best, second] = scored;
  return best?.clear && best.score > (second?.score ?? 0) * 1.3 ? [best.part] : [];
}

const STARTS = /^\s*(?:[•●▪■◆*–-]|\d{1,2}[.)]?\s|note\b)/i;

/** Table rows where the page has a table, and paragraphs everywhere else. */
function partsOf(lines: Line[], picture: Picture, area: Band): Part[] {
  const across = rulers(picture, area.left, area.right);
  const rows = new Map<number, Part>();
  const paragraphs: (Part & { last: Line })[] = [];
  for (const line of [...lines].sort((a, b) => a.top - b.top || a.left - b.left)) {
    const middle = (line.top + line.bottom) / 2;
    const above = across.findLast(({ y }) => y < middle);
    const below = across.find(({ y }) => y > middle);
    if (above && below && below.y - above.y < picture.height * TOO_TALL) {
      const row = rows.get(above.y) ?? { left: above.left, right: above.right, top: above.y + 1, bottom: below.y - 1, text: "" };
      rows.set(above.y, Object.assign(row, { text: `${row.text} ${line.text}` }));
      continue;
    }
    const tall = line.bottom - line.top;
    // Right under the line before it, and in the same column.
    const goesOn = STARTS.test(line.text) ? undefined : paragraphs.findLast(({ last }) => line.top - last.bottom < tall * 0.5 && Math.min(line.right, last.right) - Math.max(line.left, last.left) > Math.min(line.right - line.left, last.right - last.left) * 0.5);
    if (goesOn) Object.assign(goesOn, { left: Math.min(goesOn.left, line.left - 8), right: Math.max(goesOn.right, line.right + 8), bottom: Math.max(goesOn.bottom, line.bottom + 5), text: `${goesOn.text} ${line.text}`, last: line });
    else paragraphs.push({ left: line.left - 8, right: line.right + 8, top: line.top - 5, bottom: line.bottom + 5, text: line.text, last: line });
  }
  return [...rows.values(), ...withSteps(paragraphs)];
}

/** Steps 1, 2 and 3 are one answer. */
function withSteps(paragraphs: Part[]): Part[] {
  const parts: (Part & { step?: number })[] = [];
  for (const part of paragraphs) {
    const step = Number(/^\s*(\d{1,2})[.)]?\s/.exec(part.text)?.[1]) || undefined;
    const before = step && parts.findLast((entry) => entry.step === step - 1 && Math.abs(entry.left - part.left) < 8);
    if (before) Object.assign(before, { right: Math.max(before.right, part.right), bottom: part.bottom, text: `${before.text} ${part.text}`, step });
    else parts.push({ ...part, step });
  }
  return parts;
}

/** A highlighter pen: white paper turns yellow, print stays print. */
function mark(picture: Picture, { left, right, top, bottom }: Band): void {
  for (let y = Math.max(0, Math.round(top)); y <= Math.min(bottom, picture.height - 1); y++)
    for (let x = Math.max(0, Math.round(left)); x <= Math.min(right, picture.width - 1); x++) {
      const at = (y * picture.width + x) * 4;
      picture.rgba[at + 1] = Math.round(picture.rgba[at + 1] * 0.93);
      picture.rgba[at + 2] = Math.round(picture.rgba[at + 2] * 0.45);
    }
}

function cut(picture: Picture, { left, right, top, bottom }: Band): Picture {
  const [width, height] = [right - left + 1, bottom - top + 1];
  const rgba = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const from = ((top + y) * picture.width + left) * 4;
    rgba.set(picture.rgba.subarray(from, from + width * 4), y * width * 4);
  }
  return { width, height, rgba };
}

/**
 * What a phone shows of a tall page is too small to read. A piece about as tall as it is wide fills
 * the chat, with the marked part in the middle and no row or paragraph cut in two.
 */
function around(marked: Part[], parts: Part[], area: Band): Band {
  const [first, last] = [Math.min(...marked.map((part) => part.top)), Math.max(...marked.map((part) => part.bottom))];
  const room = Math.max(0, (area.right - area.left) * 0.9 - (last - first)) / 2;
  let [top, bottom] = [first - room, last + room];
  // What does not fit on one side goes to the other.
  if (top < area.top) bottom += area.top - top;
  if (bottom > area.bottom) top -= bottom - area.bottom;
  for (const part of parts) {
    if (part.top < top && part.bottom > top) top = part.top - 2;
    if (part.top < bottom && part.bottom > bottom) bottom = part.bottom + 2;
  }
  // Leaving out one last line is not worth it.
  if (top - area.top < 90) top = area.top;
  if (area.bottom - bottom < 90) bottom = area.bottom;
  return { ...area, top: Math.max(area.top, Math.floor(top)), bottom: Math.min(area.bottom, Math.ceil(bottom)) };
}

/** The words of a page and where they stand, in the picture's own pixels. */
async function linesOf(bytes: Uint8Array, page: number, picture: Picture): Promise<Line[]> {
  const { getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(bytes);
  try {
    const sheet = await pdf.getPage(page);
    const size = sheet.getViewport({ scale: 1 });
    const view = sheet.getViewport({ scale: picture.width / size.width });
    const { items } = await sheet.getTextContent();
    const pieces = (items as { str?: string; transform: number[]; width: number; height: number }[]).filter((item) => item.str?.trim()).map((item): Line => {
      const tall = item.height || Math.hypot(item.transform[2], item.transform[3]);
      const [x1, y1] = view.convertToViewportPoint(item.transform[4], item.transform[5] - tall * 0.2);
      const [x2, y2] = view.convertToViewportPoint(item.transform[4] + item.width, item.transform[5] + tall * 0.9);
      return { left: Math.min(x1, x2), right: Math.max(x1, x2), top: Math.min(y1, y2), bottom: Math.max(y1, y2), text: item.str! };
    });
    // A file may hold the words in any order. Here it is the order they are read in.
    const heights: Line[][] = [];
    for (const piece of pieces.sort((a, b) => a.bottom - b.bottom)) {
      const same = heights.at(-1);
      if (same && piece.bottom - same[0].bottom < 6) same.push(piece);
      else heights.push([piece]);
    }
    const lines: Line[] = [];
    for (const same of heights) {
      let before: Line | undefined;
      for (const piece of same.sort((a, b) => a.left - b.left)) {
        // One printed line comes in pieces, and the gap to the next column is wider than a space. The one after a step's number is wide too.
        const gap = (piece.bottom - piece.top) * (/^\W*\d{0,2}\W*$/.test(before?.text ?? "") ? 4 : 2);
        if (before && piece.left - before.right < gap) Object.assign(before, { right: Math.max(before.right, piece.right), top: Math.min(before.top, piece.top), bottom: Math.max(before.bottom, piece.bottom), text: `${before.text} ${piece.text}` });
        else lines.push((before = piece));
      }
    }
    return lines;
  } finally {
    await pdf.destroy();
  }
}

export async function pagePicture(file: string, page: number, card: Problem): Promise<{ png: Uint8Array; marked: boolean }> {
  const { openPdf, encodePng } = await import("clawpdf");
  const bytes = new Uint8Array(fs.readFileSync(file));
  const pdf = await openPdf(bytes.slice());
  let picture: Picture;
  try {
    const sheet = pdf.page(page);
    picture = sheet.render({ dpi: (72 * LONGEST_SIDE) / Math.max(sheet.width, sheet.height) });
  } finally {
    pdf.destroy();
  }
  // Without the mark it is still the right page.
  const lines = await linesOf(bytes, page, picture).catch(() => [] as Line[]);
  // A page number far below the last line would keep all the empty paper above it.
  const footer = lines.filter((line) => line.top > picture.height * 0.85 && /^\W*\d+\W*$/.test(line.text));
  for (const { left, right, top, bottom } of footer) for (let y = Math.max(0, Math.floor(top)); y <= Math.min(bottom + 1, picture.height - 1); y++) picture.rgba.fill(255, (y * picture.width + Math.max(0, Math.floor(left))) * 4, (y * picture.width + Math.min(picture.width, Math.ceil(right) + 1)) * 4);
  const area = printed(picture);
  const parts = partsOf(lines, picture, area);
  const found = partsFor(card, parts).filter((part) => part.bottom - part.top < picture.height * TOO_TALL);
  for (const part of found) mark(picture, part);
  const { width, height, rgba } = cut(picture, found.length ? around(found, parts, area) : area);
  return { png: await encodePng(rgba, { width, height }), marked: found.length > 0 };
}
