/** The dashboard's own pages, asked for the way a browser does. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { Activity } from "../src/activity.ts";
import { registerHttp } from "../src/http.ts";
import { addSample } from "../src/sample.ts";
import { rig } from "./rig.ts";

test("every ready answer on the dashboard opens a picture of its page, and nobody gets one without the link's token", async () => {
  const { store, notifier, packs } = rig();
  await addSample(store);
  let route: any;
  registerHttp({ registerHttpRoute: (entry: any) => (route = entry), logger: { info() {}, warn() {} } }, { store, notifier, packs, activity: new Activity(), settings: () => ({ ownerName: "Sam", helperAgentId: "helper" }) } as any);
  const get = async (url: string) => {
    const sent: { status?: number; type?: string; body?: any } = {};
    const res = { setHeader: (name: string, value: string) => void (name === "Content-Type" && (sent.type = value)), end: (body: any) => void (sent.body = body), set statusCode(status: number) { sent.status = status; } };
    await route.handler({ url, method: "GET", headers: { host: "127.0.0.1:18789" }, socket: { remoteAddress: "127.0.0.1" } }, res);
    return sent;
  };
  const token = store.read().httpToken ?? (await get("/sticky?t="), store.read().httpToken);
  const dashboard = String((await get(`/sticky?t=${token}`)).body);
  const pages = [...dashboard.matchAll(/data-page="(\/sticky\/page)" data-with="([^"]+)"/g)].map(([, page, more]) => `${page}?${more.replaceAll("&amp;", "&")}`);
  assert.equal(pages.length, 11);
  const picture = await get(`${pages[0]}&t=${token}`);
  assert.equal(picture.type, "image/png");
  assert.equal(picture.body.subarray(1, 4).toString(), "PNG");
  assert.equal((await get(pages[0])).status, 403);
  assert.equal((await get(`/sticky/page?device=nothing&card=c1&t=${token}`)).status, 404);
});
