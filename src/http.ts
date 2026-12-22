import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Activity } from "./activity.ts";
import { HOME_LANGUAGE, type Packs } from "./cards.ts";
import type { Notifier } from "./notify.ts";
import { pagePicture } from "./page-picture.ts";
import { dashboardHtml, qrSvg, sheetHtml } from "./pages.ts";
import { readBody, type TelegramSim } from "./sim.ts";
import { isSample } from "./sample.ts";
import type { Store } from "./store.ts";
import { stickerLink, weekStats, type StickySettings } from "./tools.ts";

const LOOPBACK = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);
const HERE = /^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$/i;
const FORWARDED = ["x-forwarded-for", "forwarded", "x-real-ip", "x-forwarded-host", "cf-connecting-ip", "tailscale-user-login"];
/**
 * A tunnel or a proxy on this machine also connects from 127.0.0.1, with the whole internet behind it.
 * And a web page can point a name of its own at 127.0.0.1, which only the Host line gives away.
 */
export const isLocal = (req: any): boolean => LOOPBACK.has(String(req.socket?.remoteAddress)) && HERE.test(String(req.headers?.host ?? "")) && !FORWARDED.some((name) => req.headers?.[name]);

const ASSETS = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "assets");
const ASSET_TYPES: Record<string, string> = { ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".jpg": "image/jpeg" };
const PHOTO_TYPES: Record<string, string> = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };
// Sandbox phones may only use ids from this made-up range.
const SANDBOX_IDS = { min: 5_550_000, max: 5_559_999 };

export function httpToken(store: Store): string {
  const existing = store.read().httpToken;
  if (existing) return existing;
  const token = crypto.randomBytes(12).toString("hex");
  store.update((db) => void (db.httpToken = token));
  return token;
}

export function registerHttp(api: any, deps: { store: Store; settings: () => StickySettings; sim: TelegramSim; activity: Activity; notifier: Notifier; packs: Packs }): void {
  const { store, settings, sim, activity, notifier, packs } = deps;
  api.registerHttpRoute({
    path: "/sticky",
    auth: "plugin",
    match: "prefix",
    handler: async (req: any, res: any) => {
      const url = new URL(req.url ?? "/sticky", "http://localhost");
      const send = (status: number, type: string, body: string | Buffer) => {
        res.statusCode = status;
        res.setHeader("Content-Type", type);
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.end(body);
        return true;
      };
      // These pages show family data. Local machine only, and only with the token.
      if (!isLocal(req)) return send(403, "text/plain; charset=utf-8", "Sticky pages are only served to this machine.");
      // The stand-in Bot API is called by OpenClaw's Telegram channel, which
      // proves itself with the sandbox bot token in the path, like the real API.
      if (url.pathname.startsWith("/sticky/sim/bot") || url.pathname.startsWith("/sticky/sim/file/")) {
        const { sandbox, sandboxToken } = settings();
        if (!sandbox || !sandboxToken) return send(404, "application/json", JSON.stringify({ ok: false, error_code: 404, description: "Not Found" }));
        // Not awaited on purpose. A long poll would otherwise count as plugin
        // work in progress for as long as it is held, and the gateway will not
        // apply a config change while a plugin still has work in progress.
        void sim.handleBotApi(req, res, url.pathname.slice("/sticky/sim".length), sandboxToken).catch(() => {
          if (!res.writableEnded) res.end();
        });
        return true;
      }
      // Styles, fonts and drawings hold no family data, and a style sheet cannot pass a token on to its fonts.
      const asset = /^\/sticky\/assets\/((?:fonts\/|samples\/)?[A-Za-z0-9-]+(\.[a-z0-9]+))$/.exec(url.pathname);
      if (asset) {
        const file = path.join(ASSETS, asset[1]);
        if (!ASSET_TYPES[asset[2]] || !fs.existsSync(file)) return send(404, "text/plain; charset=utf-8", "Not found.");
        res.statusCode = 200;
        res.setHeader("Content-Type", ASSET_TYPES[asset[2]]);
        res.setHeader("Cache-Control", asset[2] === ".woff2" ? "private, max-age=86400" : "no-cache");
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.end(fs.readFileSync(file));
        return true;
      }
      const token = httpToken(store);
      if (url.searchParams.get("t") !== token) return send(403, "text/plain; charset=utf-8", "Open this page from the link Sticky gives you (it carries a token).");

      const route = url.pathname.replace(/\/+$/, "");
      const current = settings();
      if (route === "/sticky/try" || route.startsWith("/sticky/sim/")) {
        if (!current.sandbox) return send(404, "text/plain; charset=utf-8", "Sandbox mode is off. Turn it on with: openclaw sticky setup --sandbox");
        if (route === "/sticky/try") return send(200, "text/html; charset=utf-8", fs.readFileSync(path.join(ASSETS, "try.html"), "utf8"));
        if (route === "/sticky/sim/state") {
          const devices = store.listDevices().map((device) => ({ code: device.code, nickname: device.nickname, kind: device.kind, forPerson: device.forPerson, sample: isSample(device) }));
          return send(200, "application/json; charset=utf-8", JSON.stringify({ ownerName: current.ownerName, devices, activity: activity.recent(80), ...sim.snapshot() }));
        }
        if (route === "/sticky/sim/send" && req.method === "POST") {
          let body: any;
          try {
            body = JSON.parse((await readBody(req)).toString("utf8"));
          } catch {
            return send(400, "application/json; charset=utf-8", JSON.stringify({ ok: false, error: "invalid JSON" }));
          }
          const id = Number(body?.id);
          if (!Number.isInteger(id) || id < SANDBOX_IDS.min || id > SANDBOX_IDS.max) return send(400, "application/json; charset=utf-8", JSON.stringify({ ok: false, error: "id outside the sandbox range" }));
          const mime = String(body?.photo?.mime ?? "");
          const photo = body?.photo?.base64 && /^image\/(png|jpeg|webp)$/.test(mime) ? { bytes: Buffer.from(String(body.photo.base64), "base64"), mime } : undefined;
          const message = sim.personSays({ id, name: String(body?.name ?? "Someone").slice(0, 40), text: String(body?.text ?? ""), photo, minutesAgo: Math.min(1440, Math.max(0, Number(body?.minutesAgo) || 0)) });
          return send(200, "application/json; charset=utf-8", JSON.stringify({ ok: true, id: message.id }));
        }
        if (route === "/sticky/sim/tap" && req.method === "POST") {
          let body: any;
          try {
            body = JSON.parse((await readBody(req)).toString("utf8"));
          } catch {
            return send(400, "application/json; charset=utf-8", JSON.stringify({ ok: false, error: "invalid JSON" }));
          }
          const ok = sim.personTaps({ id: Number(body?.id), messageId: Number(body?.messageId), data: String(body?.data ?? "") });
          return send(ok ? 200 : 409, "application/json; charset=utf-8", JSON.stringify({ ok }));
        }
        const codeMatch = /^\/sticky\/sim\/qr\/([A-Z0-9-]+)$/.exec(route);
        if (codeMatch) {
          const device = store.getDevice(codeMatch[1]);
          return device ? send(200, "image/svg+xml", qrSvg(stickerLink(device, current))) : send(404, "text/plain; charset=utf-8", "Not found.");
        }
        const photoMatch = /^\/sticky\/sim\/photo\/([A-Za-z0-9]+)$/.exec(route);
        if (photoMatch) {
          const file = sim.fileById(photoMatch[1]);
          if (!file) return send(404, "text/plain; charset=utf-8", "Not found.");
          res.statusCode = 200;
          res.setHeader("Content-Type", file.mime);
          res.setHeader("Cache-Control", "private, max-age=3600");
          res.setHeader("X-Content-Type-Options", "nosniff");
          res.end(file.bytes);
          return true;
        }
        return send(404, "text/plain; charset=utf-8", "Not found.");
      }
      if (route === "/sticky") return send(200, "text/html; charset=utf-8", dashboardHtml(store, current));
      if (route === "/sticky/sheet") return send(200, "text/html; charset=utf-8", sheetHtml(store.listDevices(), settings(), { ...Object.fromEntries(url.searchParams), wordsOf: (device) => packs.speak(device.language).words }));
      if (route === "/sticky/page") {
        const device = store.getDevice(url.searchParams.get("device") ?? undefined);
        const card = device?.cards?.[HOME_LANGUAGE]?.find((entry) => entry.id === url.searchParams.get("card"));
        const pdf = device && store.manualPdf(device.id);
        const picture = pdf && card?.page ? await pagePicture(pdf, store.manualSheet(device.id, card.page), card).catch(() => undefined) : undefined;
        return picture ? send(200, "image/png", Buffer.from(picture.png)) : send(404, "text/plain; charset=utf-8", "There is no picture of that page.");
      }
      if (route === "/sticky/photo") {
        // Only what OpenClaw itself put on a case. A path never comes from the address.
        const file = store.read().cases.find((c) => c.id === url.searchParams.get("case"))?.photos?.[Number(url.searchParams.get("at"))];
        const type = file && PHOTO_TYPES[path.extname(file).toLowerCase()];
        return type && fs.existsSync(file) ? send(200, type, fs.readFileSync(file)) : send(404, "text/plain; charset=utf-8", "This photo is gone.");
      }
      if (route === "/sticky/api/test-alert" && req.method === "POST") {
        const delivered = await notifier.send(store.getOwner(), "✅ Sticky: this is a test. Alerts about your family arrive here.");
        return send(200, "application/json; charset=utf-8", JSON.stringify({ delivered }));
      }
      if (route === "/sticky/api/state") {
        const { httpToken: _hidden, ...db } = store.read();
        return send(200, "application/json; charset=utf-8", JSON.stringify({ ...db, stats: weekStats(store) }));
      }
      return send(404, "text/plain; charset=utf-8", "Not found.");
    },
  });
}
