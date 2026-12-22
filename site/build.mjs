// Builds the demo that runs in a browser with nothing to install, into site/dist.
// It is the sandbox page with the plugin inside it, see host.ts.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { fetchManual } from "../src/manual.ts";
import { pagePicture } from "../src/page-picture.ts";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const at = (...parts) => path.join(ROOT, ...parts);
const OUT = at("site", "dist");
// The page says that typed chats are played back, so it needs some. --draft builds it without them, for a look.
const { recordings } = JSON.parse(fs.readFileSync(at("site", "sample.json"), "utf8"));
if (!recordings.length && !process.argv.includes("--draft")) throw new Error("site/sample.json has no recorded chats. Record them with node site/record.mjs, or pass --draft.");
const swap = (text, from, to) => {
  if (text.split(from).length !== 2) throw new Error(`expected exactly one "${from.slice(0, 60)}" in the page`);
  return text.replace(from, () => to);
};

fs.mkdirSync(at("site", "dist", "assets", "fonts"), { recursive: true });
// The pages of the made-up printer's guide, as the plugin would draw them on the first tap.
fs.mkdirSync(path.join(OUT, "pages"), { recursive: true });
const guide = at("demo", "brightjet-2100-manual.pdf");
const marked = {};
for (const card of JSON.parse(fs.readFileSync(at("demo", "brightjet-2100-profile.json"), "utf8")).cards) {
  const picture = await pagePicture(guide, card.page, card);
  fs.writeFileSync(path.join(OUT, "pages", `${card.id}.png`), picture.png);
  marked[card.id] = picture.marked;
}
fs.writeFileSync(path.join(OUT, "pages", "pages.json"), JSON.stringify({ marked, pages: (await fetchManual({ filePath: guide })).pages }));
await build({
  absWorkingDir: ROOT,
  entryPoints: ["site/host.ts"],
  outfile: path.join(OUT, "demo.js"),
  bundle: true,
  minify: true,
  platform: "browser",
  format: "iife",
  target: "es2022",
  define: { "import.meta.url": '"https://sticky.invalid/"', "process.pid": "0", "process.env": "{}" },
  external: ["unpdf", "openclaw/plugin-sdk/ssrf-runtime"],
  plugins: [{ name: "drawn before", setup: (bundle) => void bundle.onResolve({ filter: /\/page-picture\.ts$/ }, () => ({ path: at("site", "shims", "page-picture.ts") })) }],
  alias: { "node:zlib": "./site/shims/node.ts", "node:url": "./site/shims/node.ts", "node:fs": "./site/shims/fs.ts", "node:path": "./site/shims/node.ts", "node:os": "./site/shims/node.ts", "node:crypto": "./site/shims/node.ts" },
  legalComments: "none",
  logLevel: "warning",
});

for (const file of ["ui.css", "icons.svg", "favicon.svg"]) fs.copyFileSync(at("assets", file), path.join(OUT, "assets", file));
for (const folder of ["fonts", "samples"]) fs.cpSync(at("assets", folder), path.join(OUT, "assets", folder), { recursive: true });
fs.writeFileSync(path.join(OUT, "assets", "ui.js"), fs.readFileSync(at("assets", "ui.js"), "utf8").replaceAll("/sticky/assets/", "assets/"));

let page = fs.readFileSync(at("assets", "try.html"), "utf8").replaceAll("/sticky/assets/", "assets/");
const extra = fs.readFileSync(at("site", "extra.html"), "utf8");
const about = "A family IT desk that lives on a QR sticker. Scan one here and see: no install, no account.";
// A link preview needs the picture's full address: SITE_URL=https://… node site/build.mjs
const home = process.env.SITE_URL?.replace(/\/$/, "");
if (home) fs.copyFileSync(at("docs", "cover.png"), path.join(OUT, "cover.png"));
const card = home ? [["og:type", "website"], ["og:url", `${home}/`], ["og:title", "Sticky: scan the router, get the fix"], ["og:description", about], ["og:image", `${home}/cover.png`], ["og:image:alt", "Sticky: the family IT desk on a sticker"]].map(([name, value]) => `\n<meta property="${name}" content="${value}">`).join("") + '\n<meta name="twitter:card" content="summary_large_image">' : "";
page = swap(page, "<title>Sticky sandbox</title>", `<title>Sticky, in your browser</title>\n<meta name="description" content="${about}">${card}`);
page = swap(page, '<a data-page="/sticky/try" href="#" aria-current="page">Sandbox</a><a data-page="/sticky" href="#">Dashboard</a><a data-page="/sticky/sheet" href="#">Stickers</a>', '<a href="#try" aria-current="page">Try it</a><a href="#dashboard">Dashboard</a><a href="#stickers">Stickers</a><a href="https://github.com/cosmoh8sgrass/sticky">Code</a>');
page = swap(page, 'data-page="/sticky/try" href="#" aria-label="Sticky"', 'href="#try" aria-label="Sticky"');
page = swap(page, "Scan the sticker, say what's wrong, get the fix from the manual.", "This page runs the plugin itself. Nothing is sent anywhere.");
page = swap(page, "<span>Real OpenClaw, real model, real Telegram channel.</span><span>Only the phones and Telegram's server are simulated, on this machine.</span>", "<span>Buttons and codes: answered live by Sticky's own code, in this tab.</span><span>Typed chats: recorded from the real thing, played at real speed.</span>");
page = swap(page, "<script>\n(function () {\n  var T =", '<script src="demo.js"></script>\n<script>\n(function () {\n  var T =');
page = swap(page, "</body>", `${extra}\n</body>`);
fs.writeFileSync(path.join(OUT, "index.html"), page);
console.log(`built ${OUT}`);
