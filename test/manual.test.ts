import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { fetchManual, htmlToText, isInside, keyPages, pageNumbers, passagesFor, searchManual } from "../src/manual.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const sample = path.join(here, "..", "demo", "brightjet-2100-manual.pdf");

test("the sample manual is split into searchable pages", async () => {
  const { pages } = await fetchManual({ filePath: sample });
  assert.ok(pages.length >= 2);
  assert.ok(pages.every((page) => page.text.length > 0));
});

test("an error code finds the passage that explains it", async () => {
  const { pages } = await fetchManual({ filePath: sample });
  const [best] = searchManual(pages, "E21");
  assert.ok(best, "expected a hit for E21");
  assert.match(best.text, /E21\s+Ink system needs attention/);
});

test("a plain-language symptom finds the right section", async () => {
  const { pages } = await fetchManual({ filePath: sample });
  const hits = searchManual(pages, "paper jam rear door");
  assert.match(hits.map((hit) => hit.text).join("\n"), /rear access door/);
});

test("a query with no matching words returns nothing rather than a guess", async () => {
  const { pages } = await fetchManual({ filePath: sample });
  assert.deepEqual(searchManual(pages, "zxqv helicopter"), []);
});

test("what a person types brings up matching passages, but a short yes brings up none", async () => {
  const { pages } = await fetchManual({ filePath: sample });
  assert.match(passagesFor(pages, "the paper is jammed at the rear and i cant get it out").map((hit) => hit.text).join("\n"), /rear access door/);
  assert.deepEqual(passagesFor(pages, "yes, printing now"), []);
});

test("the pages for a profile hold the codes and the upkeep, not the contents page or the small print", () => {
  const filler = "Place the appliance on a level floor and keep the packaging for transport. ".repeat(12);
  const pages = [
    { page: 1, text: "Contents\nSafety ........ 2\nTroubleshooting ........ 4\nError codes ........ 5\nCleaning ........ 6" },
    { page: 2, text: `Warning. Do not immerse. ${filler}` },
    { page: 3, text: filler },
    { page: 4, text: "Troubleshooting. Problem: no water. Possible cause: tap closed. Solution: open the tap." },
    { page: 5, text: "Error codes. E1 water inlet. E2 drain. E3 door. The light blinks red." },
    { page: 6, text: "Maintenance. Clean the filter every month. Replace the filter every year." },
  ];
  assert.deepEqual(keyPages(pages).map((page) => page.page), [4, 5, 6]);
  assert.equal(keyPages(pages, 80).length, 1, "the size limit holds");
});

test("several page ranges can be asked for at once", () => {
  assert.deepEqual(pageNumbers("27-30, 144 and 9"), [27, 28, 29, 30, 144, 9]);
  assert.equal(pageNumbers("1-500").length, 20);
});

/** A site that answers with these bytes, or with a status. */
const site = (body: BodyInit | null, status = 200) => ({ get: async () => ({ response: new Response(body, { status }), release: async () => {} }) });

test("only web addresses are fetched, and a site that refuses programs says what the owner can do", async () => {
  await assert.rejects(fetchManual({ url: "file:///etc/passwd" }), /Only http and https/);
  await assert.rejects(fetchManual({ url: "https://maker.example/a.pdf" }, site("no", 403)), /HTTP 403[^]*save the PDF and send it here/);
});

test("a download is stopped at the limit, whatever size the server announced", async () => {
  let sent = 0;
  const endless = new ReadableStream({ pull: (controller) => void (sent++, controller.enqueue(new Uint8Array(1024 * 1024))) });
  await assert.rejects(fetchManual({ url: "https://maker.example/a.pdf" }, site(endless)), /larger than 60 MB/);
  assert.ok(sent < 65, `${sent} MB were read`);
});

test("what is not a manual is refused before it can replace one: pictures, archives, empty pages", async () => {
  await assert.rejects(fetchManual({ url: "https://maker.example/a.zip" }, site(new Uint8Array([80, 75, 3, 4, 0, 0, 0, 8, 0, 200, 201]))), /not a PDF and not text/);
  await assert.rejects(fetchManual({ url: "https://maker.example/a.html" }, site("<html><body><img src=a.png></body></html>")), /No text could be read/);
});

test("a file can only be a manual, not something else on this computer", async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "sticky-files-"));
  try {
    for (const name of ["openclaw.json", ".env", "secrets.txt"]) fs.writeFileSync(path.join(home, name), "token: a secret of the house");
    fs.mkdirSync(path.join(home, "media"));
    fs.writeFileSync(path.join(home, "media", "manual.txt"), "Press the green button to start.");
    for (const name of ["openclaw.json", ".env"]) await assert.rejects(fetchManual({ filePath: path.join(home, name) }), /Only a PDF/, name);
    await assert.rejects(fetchManual({ filePath: path.join(home, "secrets.txt") }, { keepOut: home }), /belongs to OpenClaw/);
    await assert.rejects(fetchManual({ filePath: "\\\\server\\share\\manual.pdf" }), /network path/);
    assert.match((await fetchManual({ filePath: path.join(home, "media", "manual.txt") }, { keepOut: home })).pages[0].text, /green button/);
  } finally {
    fs.rmSync(home, { recursive: true });
  }
});

test("a broken web page cannot hold up everything else, and a normal one reads as before", async () => {
  const started = performance.now();
  htmlToText("<".repeat(1_000_000));
  htmlToText("<script>".repeat(100_000));
  assert.ok(performance.now() - started < 1000);
  assert.equal(
    htmlToText("<!doctype html><style>p > a { color: red }</style><!-- <p>old</p> --><h1>Error&nbsp;codes</h1><p>E1: water &lt; 5 l<br>Open the <b>tap</b>.</p><script>if (a < b) x('<p>no</p>')</script><ul><li>One</li><li>Two</li></ul>"),
    "Error codes\nE1: water < 5 l\nOpen the tap .\nOne\nTwo",
  );
});

test("pages that are only pieces of a text are not called pages", async () => {
  assert.equal((await fetchManual({ text: "The orange light means a paper jam. ".repeat(200) })).paged, false);
  assert.equal((await fetchManual({ filePath: sample })).paged, true);
});

test("a manual on another drive than OpenClaw does not count as one of OpenClaw's own files", () => {
  const home = "C:\\Users\\sam\\.openclaw";
  assert.equal(isInside(home, "D:\\manuals\\printer.pdf", path.win32), false);
  assert.equal(isInside(home, "C:\\Users\\sam\\Downloads\\printer.pdf", path.win32), false);
  assert.equal(isInside(home, "C:\\Users\\sam\\.openclaw\\secrets.txt", path.win32), true);
  assert.equal(isInside("/home/sam/.openclaw", "/home/sam/.openclaw/secrets.txt", path.posix), true);
});
