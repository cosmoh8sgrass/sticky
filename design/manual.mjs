// Prints the made-up printer's guide to demo/brightjet-2100-manual.pdf. Run it again after a change here:
//   node design/manual.mjs
// The page numbers in demo/brightjet-2100-profile.json point into it.
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const root = new URL("../", import.meta.url);
const font = (file) => `url(data:font/woff2;base64,${fs.readFileSync(new URL(`assets/fonts/${file}`, root)).toString("base64")})`;

const ORANGE = "#e8730c";
const BLUE = "#1f6fd6";
/** The four controls as they look on the printer. `lit` is the colour of the light, `rays` when it blinks. */
const SYMBOL = {
  power: `<path d="M12 3.5v8"/><path d="M7.2 6.6a7 7 0 1 0 9.6 0"/>`,
  wifi: `<path d="M12 21V11"/><path d="M8.6 7.6a4.8 4.8 0 0 0 0 6.8M15.4 7.6a4.8 4.8 0 0 1 0 6.8M5.8 4.8a8.8 8.8 0 0 0 0 12.4M18.2 4.8a8.8 8.8 0 0 1 0 12.4"/>`,
  resume: `<circle cx="12" cy="12" r="8.5"/><path d="M10 8.2v7.6l6-3.8z" fill="currentColor"/>`,
  ink: `<path d="M12 3.2c3.4 4.2 5.6 7 5.6 10.2a5.6 5.6 0 0 1-11.2 0c0-3.2 2.2-6 5.6-10.2z" fill="currentColor"/>`,
};
const icon = (name, { size = 15, color = "#111" } = {}) => `<svg class="i" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="color:${color}">${SYMBOL[name]}</svg>`;
const light = (name, color, state) => `<span class="light">${icon(name, { size: 17, color: state === "off" ? "#b5b5b5" : color })}<span class="state">${{ steady: '<b style="width:20px"></b>', slow: '<b style="width:5px"></b><b style="width:5px;margin-left:5px"></b>', fast: '<b style="width:3px"></b><b style="width:3px"></b><b style="width:3px"></b>', off: '<i></i>' }[state].replaceAll("<b ", `<b data-c `).replaceAll('style="', `style="background:${color};`)}</span></span>`;

const panel = `<svg viewBox="0 0 400 190" width="100%" fill="none" stroke="#111" stroke-width="1.4" stroke-linejoin="round">
  <path d="M70 22h260l22 34v70H48V56z" fill="#fff"/><path d="M48 56h304"/><path d="M96 22l-10 34M304 22l10 34" stroke="#999"/>
  <rect x="62" y="68" width="124" height="38" rx="6" fill="#f3f3f3"/>
  <rect x="204" y="72" width="44" height="22" rx="2" fill="#111"/><text x="226" y="87.5" fill="#fff" stroke="none" font-family="Mono" font-size="12" text-anchor="middle">E05</text>
  <path d="M112 126v24h176v-24" fill="#fff"/><path d="M122 140h156" stroke="#999"/>
  ${["power", "wifi", "resume", "ink"].map((name, at) => `<g transform="translate(${69 + at * 28.5} 75) scale(1.02)" style="color:#111" stroke-width="1.7">${SYMBOL[name]}</g>`).join("")}
  <g stroke-width=".9"><path d="M81 106v62M109.5 106v52M138 106v62M166.5 106v52M226 94v64"/></g>
  <g stroke="none" fill="#111" font-family="Geist" font-size="10.5" text-anchor="middle"><text x="81" y="180">Power</text><text x="109.5" y="170">Wi-Fi</text><text x="138" y="180">Resume</text><text x="166.5" y="170">Ink light</text><text x="226" y="170">Display</text></g>
  <g stroke="none" fill="#111" font-family="Geist" font-size="10.5"><text x="298" y="146">Paper tray</text></g>
</svg>`;
const rear = `<svg viewBox="0 0 220 150" width="100%" fill="none" stroke="#111" stroke-width="1.4" stroke-linejoin="round">
  <path d="M20 18h180l8 14v80H12V32z" fill="#fff"/><path d="M12 32h196"/>
  <rect x="58" y="46" width="104" height="48" rx="3" fill="#f3f3f3"/><rect x="66" y="60" width="12" height="20" rx="2" fill="#9a9a9a"/><rect x="142" y="60" width="12" height="20" rx="2" fill="#9a9a9a"/>
  <path d="M46 70h16M174 70h-16" stroke="${ORANGE}" stroke-width="2"/><path d="M58 66l5 4-5 4M162 66l-5 4 5 4" stroke="${ORANGE}" stroke-width="2"/>
  <path d="M110 98v30" stroke="${ORANGE}" stroke-width="2.4"/><path d="M104 122l6 8 6-8" stroke="${ORANGE}" stroke-width="2.4"/>
  <text x="110" y="145" stroke="none" fill="#111" font-family="Geist" font-size="10" text-anchor="middle">Squeeze both grey tabs, then pull</text>
</svg>`;

const row = (left, right) => `<tr><td>${left}</td><td>${right}</td></tr>`;
const table = (head, rows) => `<table><tr><th>${head[0]}</th><th>${head[1]}</th></tr>${rows.map(([left, right]) => row(left, right)).join("")}</table>`;
const lightRow = (name, color, state, what, fix) => [`<div class="lamp">${light(name, color, state)}<span>${what}</span></div>`, fix];

const pages = [
  `<header class="cover"><h1>BrightJet 2100</h1><p>Wireless inkjet printer. User guide.</p></header>
   <p class="note">This printer and this guide are made up, so that anyone can try Sticky without downloading a real manual.</p>
   <h2>1. Getting to know your printer</h2>${panel}
   <p>The control panel is on the front, above the paper tray. From left to right it has the Power button (round, with a white ring), the Wi-Fi button (with an aerial symbol and a blue light), the Resume button (a triangle in a circle, with an orange light) and the Ink light (a drop symbol).</p>
   <p>The paper tray pulls out from the bottom front. It takes up to 60 sheets of plain A4 or Letter paper. Slide the green paper guide until it touches the edge of the paper. Do not push it hard against the paper.</p>
   <p>The rear access door is on the back of the printer, in the middle. Squeeze the two grey tabs and pull it towards you to open it.</p>`,
  `<h2>2. What the lights mean</h2>${table(["Light", "What it means and what to do"], [
    lightRow("power", "#777", "steady", "Power ring steady white", "The printer is on and ready."),
    lightRow("power", "#777", "slow", "Power ring pulsing white slowly", "The printer is asleep. Press any button to wake it."),
    lightRow("power", "#777", "off", "Power ring off", "The printer is off or unplugged."),
    lightRow("wifi", BLUE, "steady", "Wi-Fi light steady blue", "Connected to your wireless network."),
    lightRow("wifi", BLUE, "slow", "Wi-Fi light blinking blue slowly, once per second", "The printer is trying to connect. Wait up to two minutes."),
    lightRow("wifi", BLUE, "fast", "Wi-Fi light blinking blue fast: three blinks, pause, repeat", "The printer cannot find the network or the Wi-Fi password is wrong. See section 5."),
    lightRow("wifi", BLUE, "off", "Wi-Fi light off", "Wireless is switched off. Press and hold the Wi-Fi button for three seconds to switch it on."),
    lightRow("resume", ORANGE, "slow", "Resume light blinking orange slowly", "The paper tray is empty or the paper did not feed. Load paper and press Resume."),
    lightRow("resume", ORANGE, "fast", "Resume light blinking orange fast", "Paper jam. See section 4. Do not pull paper out from the front."),
    lightRow("resume", ORANGE, "steady", "Resume light steady orange", "The rear access door or the ink cover is open. Close it firmly until it clicks."),
    lightRow("ink", ORANGE, "steady", "Ink light steady", "One cartridge is low. You can keep printing."),
    lightRow("ink", ORANGE, "slow", "Ink light blinking", "One cartridge is empty or not seated. Open the ink cover, press the cartridge down until it clicks, and close the cover."),
    [`<div class="lamp">${light("ink", ORANGE, "slow")}<span>Ink light and Resume light blinking together</span></div>`, "A cartridge is not recognised. Remove it, check that the orange protective tape has been removed, and insert it again."],
  ])}`,
  `<h2>3. Error codes on the small display</h2>${table(["Code", "What it means and what to do"], [
    ["<code>E02</code>", "<b>Paper size mismatch.</b> The paper in the tray is not the size chosen on the computer or phone. Load the right size or change the setting, then press Resume."],
    ["<code>E05</code>", "<b>Carriage blocked.</b> Something is stopping the ink carriage from moving. Switch the printer off, open the ink cover, remove any packing tape or scraps of paper you can see without tools, close the cover and switch on again."],
    ["<code>E11</code>", "<b>Wireless connection lost.</b> The printer was connected and has lost the network. Move the printer closer to the router and see section 5."],
    ["<code>E14</code>", "<b>Wi-Fi password rejected.</b> See section 5."],
    ["<code>E21</code>", "<b>Ink system needs attention.</b> Run the cleaning cycle (section 6) once. If E21 returns, stop and contact service. Do not run the cleaning cycle more than twice in a row because it uses a lot of ink."],
    ["<code>E30</code>", "<b>Printer too hot.</b> Switch off, leave it for 30 minutes in a cool place away from direct sun, then switch on."],
    ["<code>E40</code> to <code>E49</code>", "<b>Internal hardware fault.</b> Switch off at the wall, wait one minute and switch on. If the code returns, contact service. There are no user-serviceable parts inside."],
  ])}`,
  `<h2>4. Clearing a paper jam</h2>
   <ol><li>Press the Power button to switch the printer off.</li><li>Go to the back of the printer. Squeeze the two grey tabs on the rear access door and pull it off.</li><li>Pull the jammed paper gently towards you with both hands. Pulling from the front can tear the paper and damage the rollers.</li><li>Look inside for torn pieces and remove them.</li><li>Put the rear access door back and push until both sides click.</li><li>Switch the printer on and press Resume.</li></ol>
   <figure>${rear}</figure>
   <p>If the jam keeps happening, the paper may be damp or the tray may be too full. Fan the paper, load no more than 60 sheets and try again.</p>`,
  `<h2>5. Connecting to Wi-Fi again</h2>
   <p>The BrightJet 2100 only works on 2.4 GHz wireless networks. It cannot see 5 GHz networks. If your router has two network names, choose the one without “5G” in the name.</p>
   <ol><li>Press and hold the Wi-Fi button and the Resume button together for five seconds. The Wi-Fi light starts blinking slowly. The printer is now in setup mode for 15 minutes.</li><li>On your phone, open the BrightJet Home app and choose Add printer. Follow the steps on the phone. You will be asked to type your Wi-Fi password into the app. Type it on your own phone only.</li><li>When the Wi-Fi light is steady blue, the printer is connected.</li></ol>
   <figure class="press"><span class="key">${icon("wifi", { size: 44, color: BLUE })}<em>Wi-Fi</em></span><span class="plus">+</span><span class="key">${icon("resume", { size: 44, color: ORANGE })}<em>Resume</em></span><span class="plus">5 s</span></figure>
   <p>BrightJet staff will never phone you, and will never ask you to install remote access software or to read out a password or code.</p>`,
  `<h2>6. Looking after your printer</h2>${table(["When", "What to do"], [
    ["Every two weeks", "Print one colour page. This keeps the nozzles from drying out."],
    ["Every three months, or when prints have white lines", "Run the cleaning cycle: press and hold the Resume button for eight seconds until the Power ring blinks, then wait about two minutes."],
    ["Every six months", "Wipe the paper rollers: switch off, open the rear access door, and wipe the grey rubber rollers with a lint-free cloth dampened with clean water. Let them dry for ten minutes."],
  ])}<p>Do not use alcohol, sprays or kitchen cleaner on any part of the printer.</p>
   <h2>7. Safety</h2>
   <p>Use only the power cord that came with the printer. If the cord or plug is damaged, if liquid is spilled into the printer, or if you notice smoke or a burning smell, switch off at the wall socket immediately, unplug the printer and contact service. Do not open the casing. Keep ink cartridges away from children.</p>`,
];

const html = `<!doctype html><title>BrightJet 2100 user guide (made up)</title><style>
@font-face { font-family: Geist; src: ${font("Geist-latin-wght.woff2")}; font-weight: 100 900; }
@font-face { font-family: Mono; src: ${font("GeistMono-latin-wght.woff2")}; font-weight: 100 900; }
@page { size: 148mm 210mm; margin: 0; }
* { box-sizing: border-box; }
body { margin: 0; font: 9.6pt/1.45 Geist; color: #111; }
section { width: 148mm; height: 209.8mm; padding: 11mm 12mm; position: relative; break-after: page; overflow: hidden; }
section:last-child { break-after: auto; }
section::after { content: attr(data-page); position: absolute; right: 12mm; bottom: 7mm; font: 8pt Mono; color: #666; }
h1 { font-size: 25pt; line-height: 1; letter-spacing: -.03em; margin: 0 0 1.5mm; font-weight: 600; }
h2 { font-size: 13.5pt; letter-spacing: -.015em; margin: 0 0 3.5mm; font-weight: 600; }
p { margin: 0 0 3mm; } table + p, table + h2, p + h2 { margin-top: 4.5mm; }
.cover p { margin: 0 0 4mm; color: #555; } .note { font-size: 8.6pt; color: #555; border-left: 2px solid #111; padding-left: 3mm; margin-bottom: 6mm; }
section[data-page="2"] table { font-size: 8.8pt; line-height: 1.38; } section[data-page="2"] td { padding-block: 1.05mm; }
table { width: 100%; border-collapse: collapse; } th, td { border: .8pt solid #111; padding: 1.5mm 2.2mm; text-align: left; vertical-align: top; } th { background: #ececec; font-weight: 600; }
td:first-child { width: 40%; } table:has(code) td:first-child { width: 22%; } code { font: 600 11pt Mono; }
.lamp { display: flex; gap: 2.5mm; align-items: flex-start; } .light { flex: none; width: 12mm; display: flex; flex-direction: column; align-items: center; gap: 1mm; }
.state { display: flex; gap: 2px; height: 3px; align-items: center; } .state b { height: 3px; } .state i { width: 20px; border-top: 1px dashed #b5b5b5; }
ol { margin: 0 0 4mm; padding: 0; list-style: none; counter-reset: n; } li { counter-increment: n; padding-left: 7mm; position: relative; margin-bottom: 1.6mm; } li::before { content: counter(n); position: absolute; left: 0; font-weight: 600; }
figure { margin: 3mm auto 5mm; width: 82mm; } .press { display: flex; align-items: center; justify-content: center; gap: 6mm; } .key { display: grid; justify-items: center; gap: 1mm; border: 1px solid #111; border-radius: 3mm; padding: 3mm 5mm; } .key em { font-style: normal; font-size: 8.6pt; } .plus { font-size: 15pt; font-weight: 500; }
svg.i { display: block; }
</style>${pages.map((page, at) => `<section data-page="${at + 1}">${page}</section>`).join("")}`;

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? "msedge", headless: true });
const page = await browser.newPage({ viewport: { width: 560, height: 794 } });
await page.setContent(html);
await page.evaluate(() => document.fonts.ready);
const full = await page.evaluate(() => [...document.querySelectorAll("section")].map((section, at) => (section.scrollHeight > section.clientHeight + 1 ? at + 1 : 0)).filter(Boolean));
if (full.length) throw new Error(`too much on page ${full.join(", ")}`);
await page.pdf({ path: fileURLToPath(new URL("demo/brightjet-2100-manual.pdf", root)), preferCSSPageSize: true, printBackground: true });
await browser.close();
console.log(`demo/brightjet-2100-manual.pdf: ${pages.length} pages, ${Math.round(fs.statSync(new URL("demo/brightjet-2100-manual.pdf", root)).size / 1024)} KB`);
