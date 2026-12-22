/** The dashboard's own pages, asked for the way a browser does. */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { Activity } from "../src/activity.ts";
import { registerHttp } from "../src/http.ts";
import { addSample } from "../src/sample.ts";
import { rig, scanned } from "./rig.ts";

/** Asks for a page the way a browser on this machine does. */
async function browser({ store, notifier, packs }: ReturnType<typeof rig>) {
  let route: any;
  registerHttp({ registerHttpRoute: (entry: any) => (route = entry), logger: { info() {}, warn() {} } }, { store, notifier, packs, activity: new Activity(), settings: () => ({ ownerName: "Sam", helperAgentId: "helper" }) } as any);
  const get = async (url: string) => {
    const sent: { status?: number; type?: string; body?: any } = {};
    const res = { setHeader: (name: string, value: string) => void (name === "Content-Type" && (sent.type = value)), end: (body: any) => void (sent.body = body), set statusCode(status: number) { sent.status = status; } };
    await route.handler({ url, method: "GET", headers: { host: "127.0.0.1:18789" }, socket: { remoteAddress: "127.0.0.1" } }, res);
    return sent;
  };
  const token = store.read().httpToken ?? (await get("/sticky?t="), store.read().httpToken);
  /** Where the dashboard links to, for one kind of page. */
  const links = async (page: string) => [...String((await get(`/sticky?t=${token}`)).body).matchAll(/<a data-page="([^"]+)" data-with="([^"]+)"/g)].filter(([, to]) => to === page).map(([, to, more]) => `${to}?${more.replaceAll("&amp;", "&")}`);
  return { get, token, links };
}

test("every ready answer on the dashboard opens a picture of its page, and nobody gets one without the link's token", async () => {
  const gateway = rig();
  await addSample(gateway.store);
  const { get, token, links } = await browser(gateway);
  const pages = await links("/sticky/page");
  assert.equal(pages.length, 11);
  const picture = await get(`${pages[0]}&t=${token}`);
  assert.equal(picture.type, "image/png");
  assert.equal(picture.body.subarray(1, 4).toString(), "PNG");
  assert.equal((await get(pages[0])).status, 403);
  assert.equal((await get(`/sticky/page?device=nothing&card=c1&t=${token}`)).status, 404);
});

test("the dashboard shows the photo behind a call for help, and no other file of this computer", async () => {
  const home = await scanned();
  const photo = path.join(home.store.dir, "display.jpg");
  fs.writeFileSync(photo, "a photo of the display");
  await home.type("7", "look at this", [{ path: photo, kind: "image", contentType: "image/jpeg" }]);
  await home.see("c3");
  const { get, token, links } = await browser(home as any);
  const [link] = await links("/sticky/photo");
  const shown = await get(`${link}&t=${token}`);
  assert.deepEqual([shown.type, String(shown.body)], ["image/jpeg", "a photo of the display"]);
  assert.equal((await get(link)).status, 403);
  for (const at of ["1", "-1", "length", "../../db.json"]) assert.equal((await get(`/sticky/photo?case=case-1&at=${at}&t=${token}`)).status, 404, at);
  home.store.patchCase("case-1", (c) => void (c.photos = [path.join(home.store.dir, "db.json")]));
  assert.equal((await get(`${link}&t=${token}`)).status, 404);
});
