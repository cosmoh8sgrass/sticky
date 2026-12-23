import fs from "node:fs";
import path from "node:path";
import { photosToPdf, readJpeg } from "./photo-pdf.ts";
import type { ManualPage } from "./types.ts";

const MAX_BYTES = 60 * 1024 * 1024;
const MAX_HTML_BYTES = 5 * 1024 * 1024;
const CHUNK_CHARS = 1400;

export type Passage = { page: number; text: string; score: number };

type Chunk = { page: number; text: string; tokens: string[] };

function cleanText(text: string): string {
  return text
    .replace(/\u00ad/g, "")
    .replace(/[ \t\u00a0]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const ENTITIES: Record<string, string> = { "&nbsp;": " ", "&amp;": "&", "&lt;": "<", "&gt;": ">", "&#39;": "'", "&apos;": "'", "&quot;": '"' };
const NO_TEXT = new Set(["script", "style", "noscript", "svg"]);
const ENDS_LINE = new Set(["p", "div", "li", "tr", "h1", "h2", "h3", "h4", "h5", "h6", "section"]);

/** One pass from left to right. With patterns that look ahead for a closing tag, a broken page of 40,000 "<" held the whole gateway for two seconds. */
export function htmlToText(html: string): string {
  const lower = html.toLowerCase();
  const neverClosed = new Set<string>();
  const out: string[] = [];
  let at = 0;
  while (at < html.length) {
    const open = html.indexOf("<", at);
    if (open < 0) {
      out.push(html.slice(at));
      break;
    }
    out.push(html.slice(at, open));
    const [, ending, name] = /^<(\/?)([a-z][a-z0-9]*|!--|[!?])/.exec(lower.slice(open, open + 24)) ?? [];
    if (!name) {
      out.push("<");
      at = open + 1;
      continue;
    }
    let from = open;
    const closer = name === "!--" ? "-->" : !ending && NO_TEXT.has(name) ? `</${name}` : undefined;
    if (closer && !neverClosed.has(name)) {
      const found = lower.indexOf(closer, open);
      if (found < 0) neverClosed.add(name);
      else from = found;
    }
    const end = html.indexOf(">", from);
    if (end < 0) break;
    out.push(name === "br" || (ending && ENDS_LINE.has(name)) ? "\n" : " ");
    at = end + 1;
  }
  return cleanText(out.join("").replace(/&(?:nbsp|amp|lt|gt|quot|apos|#39);/g, (entity) => ENTITIES[entity]));
}

function splitIntoPages(text: string, size = 2400): ManualPage[] {
  const pages: ManualPage[] = [];
  const paragraphs = text.split(/\n{2,}/);
  let current = "";
  for (const paragraph of paragraphs) {
    if (current && current.length + paragraph.length > size) {
      pages.push({ page: pages.length + 1, text: current.trim() });
      current = "";
    }
    current += `${paragraph}\n\n`;
  }
  if (current.trim()) pages.push({ page: pages.length + 1, text: current.trim() });
  return pages;
}

async function pdfToPages(bytes: Uint8Array): Promise<ManualPage[]> {
  const { extractText, getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(bytes);
  const { text } = await extractText(pdf, { mergePages: false });
  const pages = (text as string[]).map((pageText, index) => ({ page: index + 1, text: cleanText(pageText) }));
  return pages.filter((p) => p.text.length > 0);
}

/** `paged` is false when the pages are only pieces of one long text, so that nobody is sent to "page 4" of a web page. */
export type Manual = { pages: ManualPage[]; paged: boolean; pdf?: Uint8Array };

export async function bytesToPages(bytes: Uint8Array, hint: string): Promise<Manual> {
  const head = Buffer.from(bytes.subarray(0, 5)).toString("latin1");
  if (head.startsWith("%PDF")) return { pages: await pdfToPages(bytes.slice()), paged: true, pdf: bytes };
  const text = Buffer.from(bytes).toString("utf8");
  const start = text.slice(0, 4000);
  // A photo, a ZIP or a Word file read as text is noise, and would be searched like a manual.
  if (start.includes("\0") || (start.match(/\ufffd/g) ?? []).length > start.length / 50) throw new Error("That file is not a PDF and not text. If it is a Word file or a photo, save it as a PDF first.");
  if (/<html|<body|<div/i.test(start) || /\.html?($|\?)/i.test(hint)) {
    if (bytes.length > MAX_HTML_BYTES) throw new Error("That web page is larger than 5 MB. Look for the PDF.");
    return { pages: splitIntoPages(htmlToText(text)), paged: false };
  }
  return { pages: splitIntoPages(cleanText(text)), paged: false };
}

/** Stops at the limit. The size a server announces can be missing or wrong. */
async function readLimited(response: Response): Promise<Uint8Array> {
  const parts: Uint8Array[] = [];
  let size = 0;
  const reader = response.body?.getReader();
  for (let part = await reader?.read(); part && !part.done; part = await reader!.read()) {
    size += part.value.length;
    if (size > MAX_BYTES) {
      await reader!.cancel().catch(() => {});
      throw new Error("That manual is larger than 60 MB.");
    }
    parts.push(part.value);
  }
  return new Uint8Array(Buffer.concat(parts));
}

type Get = (request: { url: string; init: RequestInit; timeoutMs: number; maxRedirects: number }) => Promise<{ response: Response; release: () => Promise<void> }>;
/** OpenClaw's own guard: it looks up the name, refuses private addresses, connects to the address it checked, and does the same for every redirect. */
const guarded: Get = async (request) => {
  const { fetchWithSsrFGuard } = await import("openclaw/plugin-sdk/ssrf-runtime");
  return fetchWithSsrFGuard({ ...request, auditContext: "sticky manual" });
};

const MANUAL_FILES = new Set([".pdf", ".html", ".htm", ".txt", ".md"]);
const PHOTO_FILES = new Set([".jpg", ".jpeg"]);

/** On Windows the way to another drive is a full path ("D:\\manuals"), and not one that starts with "..". */
export const isInside = (folder: string, file: string, on: Pick<typeof path, "relative" | "isAbsolute"> = path): boolean => {
  const way = on.relative(folder, file);
  return !way.startsWith("..") && !on.isAbsolute(way);
};

function readFile(filePath: string, keepOut?: string, allowed = MANUAL_FILES): Uint8Array {
  const file = path.resolve(filePath);
  // What is indexed here can be asked for by anybody who holds a sticker.
  if (/^[\\/]{2}/.test(filePath)) throw new Error("That is a network path. Copy the manual to this computer first.");
  if (!allowed.has(path.extname(file).toLowerCase())) throw new Error(allowed === PHOTO_FILES ? "Photos of a manual have to be JPEG files, as a phone takes them." : "Only a PDF, HTML, TXT or MD file can be a manual.");
  const real = fs.realpathSync(file);
  if (keepOut && isInside(fs.realpathSync(keepOut), real) && !real.split(path.sep).includes("media")) throw new Error("That file belongs to OpenClaw itself.");
  if (fs.statSync(real).size > MAX_BYTES) throw new Error("That file is larger than 60 MB.");
  return new Uint8Array(fs.readFileSync(real));
}

/** Whoever has the booklet in their hands looks for the number that is printed on the page. */
function numbered(photos: { text: string; page?: number }[]): ManualPage[] {
  const taken = new Set(photos.map((photo) => Number(photo.page)).filter((page) => Number.isInteger(page) && page > 0));
  const given = new Set<number>();
  let next = 1;
  return photos.map((photo, at) => {
    let page = Number(photo.page);
    if (!taken.has(page) || given.has(page)) {
      while (taken.has(next) || given.has(next)) next++;
      page = next;
    }
    given.add(page);
    return { page, text: cleanText(String(photo.text ?? "")), sheet: at + 1 };
  });
}

/** `keepOut` is OpenClaw's own folder. Files that came in through a chat are in its media folder, and are fine. */
export async function fetchManual(source: { url?: string; filePath?: string; text?: string; photos?: { path: string; text: string; page?: number }[] }, { get = guarded, keepOut }: { get?: Get; keepOut?: string } = {}): Promise<Manual> {
  const read = async (): Promise<Manual> => {
    if (source.photos?.length) {
      const photos = source.photos.map((photo) => readJpeg(readFile(String(photo.path), keepOut, PHOTO_FILES)));
      if (!photos.every((photo) => photo !== undefined)) throw new Error("One of those files is not a photo.");
      return { pages: numbered(source.photos), paged: true, pdf: photosToPdf(photos) };
    }
    if (source.text) return { pages: splitIntoPages(cleanText(source.text)), paged: false };
    if (source.filePath) return bytesToPages(readFile(source.filePath, keepOut), source.filePath);
    if (!source.url) throw new Error("Give a url, a file_path or text.");
    const url = new URL(source.url);
    if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("Only http and https manual links are supported.");
    const { response, release } = await get({
      url: url.href,
      init: { headers: { "User-Agent": "Mozilla/5.0 (compatible; Sticky/0.1; +https://openclaw.ai)", Accept: "application/pdf,text/html;q=0.9,*/*;q=0.8" } },
      timeoutMs: 90_000,
      maxRedirects: 5,
    });
    try {
      if (!response.ok) throw new Error(`The manual link answered HTTP ${response.status}.${[401, 403, 429].includes(response.status) ? ASK_FOR_FILE : ""}`);
      if (Number(response.headers.get("content-length") ?? 0) > MAX_BYTES) throw new Error("That manual is larger than 60 MB.");
      return await bytesToPages(await readLimited(response), url.pathname);
    } finally {
      await release();
    }
  };
  const manual = await read();
  // Saved over a good manual, an empty one would leave the helper with nothing.
  if (!manual.pages.some((page) => /[\p{L}\p{N}]{3}/u.test(page.text))) throw new Error("No text could be read from that manual. It may be a scan, which is only pictures of pages. Look for another edition of the PDF. If there is none, ask the owner for photos of the pages with lights, error codes and cleaning, and pass them as page_photos.");
  return manual;
}
/** Some makers refuse programs, and a person's browser gets the same file at once. */
export const ASK_FOR_FILE = " The site refuses programs. Give the owner this link and ask them to open it, save the PDF and send it here.";

// Search

const STOPWORDS = new Set(
  "a an and are as at be but by do does for from has have how i if in is it its my of on or so that the then this to was what when where which who why will with you your not no can".split(" "),
);

export function tokenize(text: string): string[] {
  return (text.toLowerCase().match(/[a-z0-9]+(?:[-'][a-z0-9]+)*/g) ?? []).filter((token) => !STOPWORDS.has(token));
}

function stem(token: string): string {
  if (token.length > 4 && token.endsWith("ing")) return token.slice(0, -3);
  if (token.length > 3 && token.endsWith("ed")) return token.slice(0, -2);
  if (token.length > 3 && token.endsWith("es")) return token.slice(0, -2);
  if (token.length > 2 && token.endsWith("s") && !token.endsWith("ss")) return token.slice(0, -1);
  return token;
}

/** Short tokens with a digit, like "e21", "4c" or "f07", are almost always error codes. */
function looksLikeCode(token: string): boolean {
  return token.length <= 5 && /\d/.test(token) && /^[a-z0-9-]+$/.test(token);
}

function chunkPages(pages: ManualPage[]): Chunk[] {
  const chunks: Chunk[] = [];
  for (const page of pages) {
    const text = page.text;
    if (text.length <= CHUNK_CHARS * 1.3) {
      chunks.push({ page: page.page, text, tokens: tokenize(text).map(stem) });
      continue;
    }
    for (let start = 0; start < text.length; start += CHUNK_CHARS - 200) {
      const piece = text.slice(start, start + CHUNK_CHARS);
      chunks.push({ page: page.page, text: piece, tokens: tokenize(piece).map(stem) });
    }
  }
  return chunks;
}

type Index = { chunks: Chunk[]; documentFrequency: Map<string, number>; averageLength: number };
/** A long manual takes a twentieth of a second to split into words. That is done once for as long as its pages are in memory. */
const indexes = new WeakMap<ManualPage[], Index>();
function indexOf(pages: ManualPage[]): Index {
  const known = indexes.get(pages);
  if (known) return known;
  const chunks = chunkPages(pages);
  const documentFrequency = new Map<string, number>();
  for (const chunk of chunks) {
    for (const token of new Set(chunk.tokens)) documentFrequency.set(token, (documentFrequency.get(token) ?? 0) + 1);
  }
  const index = { chunks, documentFrequency, averageLength: chunks.reduce((sum, chunk) => sum + chunk.tokens.length, 0) / chunks.length };
  indexes.set(pages, index);
  return index;
}

export function searchManual(pages: ManualPage[], query: string, limit = 4): Passage[] {
  const { chunks, documentFrequency, averageLength } = indexOf(pages);
  if (chunks.length === 0) return [];
  const rawTerms = tokenize(query);
  const terms = [...new Set(rawTerms.map(stem))];
  if (terms.length === 0) return [];

  const k1 = 1.4;
  const b = 0.75;

  const scored = chunks.map((chunk) => {
    const counts = new Map<string, number>();
    for (const token of chunk.tokens) counts.set(token, (counts.get(token) ?? 0) + 1);
    let score = 0;
    for (const term of terms) {
      const frequency = counts.get(term) ?? 0;
      if (frequency === 0) continue;
      const df = documentFrequency.get(term) ?? 0;
      const idf = Math.log(1 + (chunks.length - df + 0.5) / (df + 0.5));
      const weight = looksLikeCode(term) ? 3 : 1;
      score += weight * idf * ((frequency * (k1 + 1)) / (frequency + k1 * (1 - b + (b * chunk.tokens.length) / averageLength)));
    }
    return { page: chunk.page, text: chunk.text, score };
  });

  const best = scored.filter((passage) => passage.score > 0).sort((x, y) => y.score - x.score);
  const seen = new Set<string>();
  const results: Passage[] = [];
  for (const passage of best) {
    const key = `${passage.page}:${passage.text.slice(0, 80)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    results.push(passage);
    if (results.length >= limit) break;
  }
  return results;
}

/**
 * Passages that match what a person typed, for showing to the helper before it asks.
 * Short replies ("yes, that worked") match a manual at random, so they get none.
 */
export function passagesFor(pages: ManualPage[], said: string, limit = 3): Passage[] {
  const terms = [...new Set(tokenize(said).map(stem))];
  if (terms.length < 3) return [];
  return searchManual(pages, said, limit).filter((passage) => {
    const tokens = new Set(tokenize(passage.text).map(stem));
    return terms.filter((term) => tokens.has(term)).length >= 2 || terms.some((term) => looksLikeCode(term) && tokens.has(term));
  });
}

/** "27-30, 144" as page numbers, at most 20 of them. */
export function pageNumbers(spec: string): number[] {
  const numbers = new Set<number>();
  for (const [, from, to] of spec.matchAll(/(\d+)(?:\s*[-–]\s*(\d+))?/g)) {
    for (let page = Number(from); page <= Number(to ?? from) && numbers.size < 20; page++) numbers.add(page);
  }
  return [...numbers];
}

const PAGE_SIGNS: [RegExp, number][] = [
  [/error (?:codes?|messages?|displays?|indicator)|fault codes?|troubleshoot\w*|before (?:you )?call\w*/gi, 6],
  [/\b(?:problem|symptom|possible cause|cause|solution|remedy|what to do|corrective action)s?\b/gi, 2],
  [/\b(?:blink|flash)(?:es|ing|ed)?\b|indicator lights?|status lights?|\bleds?\b|\bbeeps?\b|\bsolid (?:on|green|orange|red|blue)\b/gi, 2],
  [/\b(?:[A-Z]{1,2}-?\d{1,3}|\d[A-Z]|[a-z][A-Z]\d?)\b/g, 1],
  [/\bevery (?:\w+ ){0,3}(?:days?|weeks?|months?|years?|uses?|cycles?)\b|\b(?:weekly|monthly|yearly|annually|once a (?:week|month|year))\b/gi, 4],
  [/\b(?:maintenance|descal\w*|clean(?:ing)?|filters?|replace\w*|refill\w*)\b/gi, 0.7],
];

function pageScore(page: ManualPage): number {
  // A contents page names every topic and explains none.
  const pointers = (page.text.match(/\.{4,}|\s\d{1,3}(?=\n|$)/g) ?? []).length;
  if (pointers > 12 || /^\s*(?:table of )?contents\b/i.test(page.text)) return 0;
  let score = 0;
  for (const [pattern, weight] of PAGE_SIGNS) score += weight * Math.min((page.text.match(pattern) ?? []).length, 12);
  return score;
}

/**
 * The pages a device profile is written from: codes, lights, troubleshooting and upkeep,
 * in page order. Their text goes out with the attach result, so one call replaces a
 * hunt through the manual page by page.
 */
export function keyPages(pages: ManualPage[], maxChars = 32_000): ManualPage[] {
  const scores = pages.map(pageScore);
  // A troubleshooting table runs over several pages, and the later ones often lack its headings.
  const lifted = scores.map((score, index) => (score === 0 ? 0 : score + 0.5 * Math.max(scores[index - 1] ?? 0, scores[index + 1] ?? 0)));
  const picks: ManualPage[] = [];
  let used = 0;
  for (const index of lifted.map((_, i) => i).sort((x, y) => lifted[y] - lifted[x])) {
    const page = pages[index];
    if (lifted[index] < 6) break;
    if (used + page.text.length > maxChars) continue;
    picks.push(page);
    used += page.text.length;
  }
  return picks.sort((x, y) => x.page - y.page);
}
