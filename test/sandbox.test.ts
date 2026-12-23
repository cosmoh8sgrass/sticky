/** The sandbox page in a real browser, with the real stand-in for Telegram behind it. */
import assert from "node:assert/strict";
import { once } from "node:events";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import { chromium } from "playwright-core";
import { Activity } from "../src/activity.ts";
import { registerHttp } from "../src/http.ts";
import { TelegramSim } from "../src/sim.ts";
import { rig } from "./rig.ts";

const TOKEN = "5550000001:test-token";
const MUM = 5550001;

test("the answer to a tap comes into view, under a long list of buttons", async (t) => {
  const { store, notifier, packs } = rig();
  const sim = new TelegramSim();
  let route: any;
  registerHttp({ registerHttpRoute: (entry: any) => (route = entry), logger: { info() {}, warn() {} } }, { store, notifier, packs, sim, activity: new Activity(), settings: () => ({ ownerName: "Sam", helperAgentId: "helper", sandbox: true, sandboxToken: TOKEN }) } as any);
  const server = http.createServer((req, res) => void route.handler(req, res)).listen(0, "127.0.0.1");
  // Here and not at the end: without a browser on the computer the test must fail, not wait forever.
  t.after(() => { server.closeAllConnections(); server.close(); });
  await once(server, "listening");
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/sticky`;
  const say = async (text: string, buttons: string[]) => {
    const sent = await fetch(`${base}/sim/bot${TOKEN}/sendMessage`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: MUM, text, reply_markup: { inline_keyboard: buttons.map((label) => [{ text: label, callback_data: label }]) } }) });
    assert.equal(sent.status, 200, await sent.text());
  };
  await fetch(`${base}?t=`);
  sim.personSays({ id: MUM, name: "Meena", text: "/start RTR-ABCDEF" });
  await say("Hello! I'm Sticky, here to help with \"Wi-Fi router in the hall\". Sam set me up for you and can see what we write and send here.\n\nWhat do you see? Tap one, or tell me in your own words, in any language. A photo works too.", [...Array.from({ length: 12 }, (_, index) => `Another light ${index + 1}`), "Orange internet light"]);

  const browser = await chromium.launch({ channel: process.env.DEMO_BROWSER ?? (process.platform === "win32" ? "msedge" : "chrome"), headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.goto(`${base}/try?t=${store.read().httpToken}`);
    // Down the list with the wheel, then a tap: what a person does.
    const button = page.locator("#family-messages .keys button", { hasText: "Orange internet light" });
    await page.locator("#family-messages").hover();
    await page.mouse.wheel(0, 2000);
    await page.waitForTimeout(300);
    const spot = await button.boundingBox();
    await page.mouse.click(spot!.x + spot!.width / 2, spot!.y + spot!.height / 2);
    await page.waitForTimeout(400);
    await say("The router gets no internet from the wall.\n\n1. Pull out the plug of the modem. Wait two minutes. Push it back in.", ["It works now", "Still not working", "Show me in the manual"]);
    const answer = page.locator("#family-messages .msg.bot", { hasText: "Pull out the plug" });
    await answer.waitFor({ state: "attached" });
    await page.waitForTimeout(300);
    const [chat, bubble] = [await page.locator("#family-messages").boundingBox(), await answer.boundingBox()];
    assert.ok(bubble!.y >= chat!.y - 1 && bubble!.y < chat!.y + chat!.height, `the answer starts at ${bubble!.y}, the chat shows ${chat!.y} to ${chat!.y + chat!.height}`);
  } finally {
    await browser.close();
  }
});
