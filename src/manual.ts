import fs from "node:fs";
import net from "node:net";
import type { ManualPage } from "./types.ts";

const MAX_BYTES = 60 * 1024 * 1024;
const CHUNK_CHARS = 1400;

export type Passage = { page: number; text: string; score: number };

type Chunk = { page: number; text: string; tokens: string[] };

function isPrivateHost(hostname: string): boolean {
  const host = hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) return true;
  const kind = net.isIP(host);
  if (kind === 4) {
    const [a, b] = host.split(".").map(Number);
    return a === 10 || a === 127 || a === 0 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254);
  }
  if (kind === 6) return host === "::1" || host.startsWith("fc") || host.startsWith("fd") || host.startsWith("fe80");
  return false;
}

function cleanText(text: string): string {
  return text
    .replace(/\u00ad/g, "")
    .replace(/[ \t\u00a0]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function htmlToText(html: string): string {
  return cleanText(
    html
      .replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<\/(p|div|li|tr|h[1-6]|section|br)>/gi, "\n")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&#39;|&apos;/g, "'")
      .replace(/&quot;/g, '"'),
  );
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

export async function bytesToPages(bytes: Uint8Array, hint: string): Promise<ManualPage[]> {
  const head = Buffer.from(bytes.subarray(0, 5)).toString("latin1");
  if (head.startsWith("%PDF")) return pdfToPages(bytes);
  const text = Buffer.from(bytes).toString("utf8");
  if (/<html|<body|<div/i.test(text.slice(0, 4000)) || /\.html?($|\?)/i.test(hint)) return splitIntoPages(htmlToText(text));
  return splitIntoPages(cleanText(text));
}

export async function fetchManual(source: { url?: string; filePath?: string; text?: string }): Promise<{ pages: ManualPage[]; title?: string }> {
  if (source.text) return { pages: splitIntoPages(cleanText(source.text)) };

  if (source.filePath) {
    const bytes = fs.readFileSync(source.filePath);
    if (bytes.length > MAX_BYTES) throw new Error("That file is larger than 60 MB.");
    return { pages: await bytesToPages(new Uint8Array(bytes), source.filePath) };
  }

  if (!source.url) throw new Error("Give a url, a file_path or text.");
  const url = new URL(source.url);
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("Only http and https manual links are supported.");
  if (isPrivateHost(url.hostname)) throw new Error("Refusing to fetch a manual from a private or local address.");

  const response = await fetch(url, {
    redirect: "follow",
    signal: AbortSignal.timeout(90_000),
    headers: { "User-Agent": "Mozilla/5.0 (compatible; Sticky/0.1; +https://openclaw.ai)", Accept: "application/pdf,text/html;q=0.9,*/*;q=0.8" },
  });
  if (!response.ok) throw new Error(`The manual link answered HTTP ${response.status}.`);
  const length = Number(response.headers.get("content-length") ?? 0);
  if (length > MAX_BYTES) throw new Error("That manual is larger than 60 MB.");
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.length > MAX_BYTES) throw new Error("That manual is larger than 60 MB.");
  const pages = await bytesToPages(bytes, url.pathname);
  if (pages.length === 0) throw new Error("No text could be read from that manual. It may be a scanned image.");
  return { pages };
}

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

export function searchManual(pages: ManualPage[], query: string, limit = 4): Passage[] {
  const chunks = chunkPages(pages);
  if (chunks.length === 0) return [];
  const rawTerms = tokenize(query);
  const terms = [...new Set(rawTerms.map(stem))];
  if (terms.length === 0) return [];

  const documentFrequency = new Map<string, number>();
  for (const chunk of chunks) {
    for (const token of new Set(chunk.tokens)) documentFrequency.set(token, (documentFrequency.get(token) ?? 0) + 1);
  }
  const averageLength = chunks.reduce((sum, chunk) => sum + chunk.tokens.length, 0) / chunks.length;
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
