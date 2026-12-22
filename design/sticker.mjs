// Draws the parts of a sticker that never change into assets/sticker.json, so that the plugin can put
// together a printable picture without a browser or an image library. Run it again after a change to
// the wording of the stickers, the drawings or the fonts:  node design/sticker.mjs
import fs from "node:fs";
import { deflateSync } from "node:zlib";
import { chromium } from "playwright-core";
import { ENGLISH } from "../src/words.ts";

const root = new URL("../", import.meta.url);
const read = (file) => fs.readFileSync(new URL(file, root));
const words = { english: ENGLISH, ...JSON.parse(read("assets/words.json")) };
/** Pixels in a millimetre at 300 dpi. */
const MM = 300 / 25.4;
const font = (file) => `url(data:font/woff2;base64,${read(`assets/fonts/${file}`).toString("base64")})`;
const icons = read("assets/icons.svg").toString("utf8");

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 1000, height: 400 } });
await page.setContent(`<style>
@font-face { font-family: Geist; src: ${font("Geist-latin-wght.woff2")}; font-weight: 100 900; }
@font-face { font-family: Mono; src: ${font("GeistMono-latin-wght.woff2")}; font-weight: 100 900; }
body { margin: 0; background: #000; color: #fff; }
#x { position: absolute; left: 0; top: 0; overflow: hidden; font-family: Geist, "Segoe UI", "Nirmala UI", "Microsoft YaHei", sans-serif; }
svg { fill: currentColor; display: block; }
</style><div style="position:absolute;left:-9999px">${icons}</div><div id="x"></div><b style="position:absolute;left:-9999px;font-family:Mono">1</b>`);
await page.evaluate(() => document.fonts.ready);

/** What is white on black there, as coverage from 0 to 15, one digit for each pixel. */
async function draw(width, height, style, html) {
  const [w, h] = [Math.round(width), Math.round(height)];
  await page.evaluate(([css, inner]) => {
    const box = document.getElementById("x");
    box.style.cssText = css;
    box.innerHTML = inner;
  }, [`width:${w}px;height:${h}px;${style}`, html]);
  const fits = await page.evaluate(() => { const box = document.getElementById("x"); return box.scrollHeight <= box.clientHeight + 6 && box.scrollWidth <= box.clientWidth; });
  const png = await page.screenshot({ clip: { x: 0, y: 0, width: w, height: h } });
  const levels = await page.evaluate(async (source) => {
    const image = await createImageBitmap(await (await fetch(source)).blob());
    const canvas = new OffscreenCanvas(image.width, image.height);
    const brush = canvas.getContext("2d");
    brush.drawImage(image, 0, 0);
    const { data } = brush.getImageData(0, 0, image.width, image.height);
    let out = "";
    for (let at = 0; at < data.length; at += 4) out += Math.round(data[at] / 17).toString(16);
    return out;
  }, `data:image/png;base64,${png.toString("base64")}`);
  return { w, h, fits, bits: deflateSync(Buffer.from(levels.length % 2 ? `${levels}0` : levels, "hex"), { level: 9 }).toString("base64") };
}

const rtl = (text) => (/[\u0590-\u08ff]/.test(text) ? `direction:rtl;padding-right:${1.6 * MM}px;box-sizing:border-box;` : "");
const parts = {};
/** The largest of these sizes at which it fits. */
async function largest(sizes, drawAt) {
  for (const size of sizes) {
    const { fits, ...one } = await drawAt(size);
    if (fits) return one;
  }
  throw new Error("one of the lines does not fit on the sticker at any size");
}
const plain = async (...what) => { const { fits, ...one } = await draw(...what); return one; };
for (const [language, one] of Object.entries(words)) {
  const [first, ...rest] = one.stickerTitle.split(/(?<=[.?!؟。？！])\s*/).filter(Boolean);
  parts[`title ${language}`] = await largest([6.6, 5.6, 5, 4.5, 4], (size) => draw(42.4 * MM, 14.5 * MM, `${rtl(one.stickerTitle)}font-weight:500;font-size:${size * MM}px;line-height:${size > 5 && !rtl(one.stickerTitle) ? 1.05 : 1.14};letter-spacing:-0.04em`, `${first}<br>${rest.join(" ")}`));
  for (const line of ["stickerSay", "stickerOffline"]) parts[`${line} ${language}`] = await largest([2.75, 2.5, 2.3], (size) => draw(51.6 * MM, 7.2 * MM, `${rtl(one[line])}font-size:${size * MM}px;line-height:1.25`, one[line]));
}
const drawings = [...icons.matchAll(/<symbol id="([\w-]+)"/g)].map(([, id]) => id).filter((id) => ["printer", "router", "washer", "tv", "ac", "purifier", "laptop", "phone", "oven", "vacuum", "dishwasher", "cooker", "device"].includes(id));
const use = (id, width, height) => `<svg width="${width}" height="${height}"><use href="#${id}"/></svg>`;
for (const id of drawings) parts[`drawing ${id}`] = await plain(8.6 * MM, 8.6 * MM, "", use(id, 8.6 * MM, 8.6 * MM));
parts.wordmark = await plain(8.6 * MM, 3.1 * MM, "", use("wordmark", 8.6 * MM, 3.1 * MM));

const letters = async (prefix, characters, height, style) => {
  for (const letter of characters) {
    const html = `<span id="g" style="white-space:pre">${letter.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</span>`;
    await page.evaluate(([css, inner]) => { const box = document.getElementById("x"); box.style.cssText = css; box.innerHTML = inner; }, [style, html]);
    const width = await page.evaluate(() => document.getElementById("g").getBoundingClientRect().width);
    parts[`${prefix}${letter}`] = await plain(Math.max(1, Math.round(width)), height, style, html);
  }
};
const latin = Array.from({ length: 95 }, (_, at) => String.fromCharCode(32 + at)).join("") + Array.from({ length: 96 }, (_, at) => String.fromCharCode(160 + at)).join("").replace("\u00ad", "") + "’–";
await letters("name ", latin, 4.6 * MM, `font-weight:500;font-size:${3.5 * MM}px;line-height:${4.6 * MM}px;letter-spacing:0`);
await letters("small ", latin, 4.6 * MM, `font-weight:500;font-size:${2.7 * MM}px;line-height:${4.6 * MM}px;letter-spacing:0`);
await letters("code ", "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-", 3.1 * MM, `font-family:Mono;font-weight:500;font-size:${3.1 * MM}px;line-height:${3.1 * MM}px;letter-spacing:0.05em`);
await browser.close();
fs.writeFileSync(new URL("assets/sticker.json", root), `${JSON.stringify(parts, null, 0).replace(/},"/g, '},\n"')}\n`);
console.log(`assets/sticker.json: ${Object.keys(parts).length} parts, ${Math.round(fs.statSync(new URL("assets/sticker.json", root)).size / 1024)} KB`);
