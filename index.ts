import path from "node:path";
import { definePluginEntry } from "openclaw/plugin-sdk/plugin-entry";
import { Activity } from "./src/activity.ts";
import { createBackground } from "./src/background.ts";
import { createPacks } from "./src/cards.ts";
import { createClerk } from "./src/clerk.ts";
import { registerCli } from "./src/cli.ts";
import { writeHelperFiles } from "./src/helper-files.ts";
import { registerHooks } from "./src/hooks.ts";
import { httpToken, registerHttp } from "./src/http.ts";
import { createNotifier } from "./src/notify.ts";
import { createScreen } from "./src/screen.ts";
import { createStandIn, type Exchange } from "./src/stand-in.ts";
import { TelegramSim } from "./src/sim.ts";
import { resolveDataDir, Store } from "./src/store.ts";
import { createTaps } from "./src/taps.ts";
import { registerTools, type StickySettings } from "./src/tools.ts";
import { createVoice } from "./src/voice.ts";

export default definePluginEntry({
  id: "sticky",
  name: "Sticky",
  description: "A family IT helpdesk that lives on a QR sticker.",
  register(api: any) {
    let stateDir: string | undefined;
    try {
      stateDir = api.runtime?.state?.resolveStateDir?.(process.env);
    } catch {
      stateDir = undefined;
    }
    const store = new Store(resolveDataDir(stateDir));
    /** Troubles with the data file. The owner hears about each once. */
    const trouble = new Set<string>();

    const settings = (): StickySettings => {
      let live: any;
      try {
        live = api.runtime?.config?.current?.();
      } catch {
        live = undefined;
      }
      const config = live ?? api.config ?? {};
      const mine = config.plugins?.entries?.sticky?.config ?? api.pluginConfig ?? {};
      const port = Number(process.env.OPENCLAW_GATEWAY_PORT ?? config.gateway?.port ?? 18789);
      const base = `http://127.0.0.1:${port}/sticky`;
      const token = httpToken(store);
      const sandbox = mine.sandbox === true;
      return {
        helperAgentId: mine.helperAgentId ?? "helper",
        ownerName: mine.ownerName ?? "the owner",
        telegramBot: mine.telegramBot,
        whatsappNumber: mine.whatsappNumber,
        ownerPhone: mine.ownerPhone,
        emergencyNumber: mine.emergencyNumber,
        quietHours: mine.quietHours ?? "22:00-08:00",
        dashboardUrl: `${base}?t=${token}`,
        sheetUrl: `${base}/sheet?t=${token}`,
        sandbox,
        sandboxToken: sandbox ? config.channels?.telegram?.botToken : undefined,
        tryUrl: sandbox ? `${base}/try?t=${token}` : undefined,
      };
    };

    registerCli(api, { store, settings });
    // The CLI only needs the command tree; nothing else works without a gateway.
    if (api.registrationMode === "cli-metadata") return;

    const activity = new Activity();
    const auditKinds = { tripwire: "tripwire", scan: "scan", unbound_turned_away: "turned_away", tool_blocked: "blocked", reply_replaced: "replaced", escalation: "escalation" } as const;
    store.onAudit = (event) => {
      const kind = auditKinds[event.kind as keyof typeof auditKinds];
      if (kind) activity.add({ kind, session: event.sessionKey, title: event.detail });
    };
    const background = createBackground(api);
    const notifier = createNotifier(api, store, activity, background, { quietHours: () => settings().quietHours! });
    const warnOnce = (what: string, text: string): void => {
      if (trouble.has(what)) return;
      trouble.add(what);
      background.run(() => notifier.tellOwner(text));
    };
    store.onSaveError = (error) => {
      api.logger.warn(`[sticky] could not save: ${String(error)}`);
      warnOnce("save", "⚠️ Sticky: I cannot write to the disk. Is it full? Your family still gets answers, but what happens now is forgotten when OpenClaw restarts.");
    };
    const packs = createPacks(api, { store, activity, onFailed: (device) => void notifier.tellOwner(`Sticky: I could not write the ready answers for "${device.nickname}", because no model answered. The sticker works and the helper answers. I try again tomorrow.`) });
    const talks = new Map<string, Exchange[]>();
    const remember = (sessionKey: string, exchange: Exchange) => void talks.set(sessionKey, [...(talks.get(sessionKey) ?? []).slice(-5), exchange]);
    const taps = createTaps({ store, notifier, settings, activity, packs, background, remember, voice: createVoice(api, path.join(store.dir, "voice")) });
    registerTools(api, { store, notifier, settings, taps, packs, background, activity });
    const hooks = registerHooks(api, { store, notifier, settings, activity, taps, packs, talks, screen: createScreen(api), clerk: createClerk(api), standIn: createStandIn(api) });
    registerHttp(api, { store, settings, sim: new TelegramSim(), activity, notifier, packs });
    if (api.registrationMode !== "full") return;
    const devices = store.listDevices().length;
    if (store.recoveredFrom) warnOnce("damaged", `⚠️ Sticky: my data file was damaged, probably by a power cut. I went back to the copy from ${new Date(store.recoveredFrom).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}. The damaged file is kept next to it as db.json.damaged.`);
    taps.resume();
    hooks.resume();
    background.run(() => packs.catchUp());
    // An update of the plugin brings new rules for the helper, and nobody thinks of running setup again.
    background.run(() => {
      const workspace = api.runtime?.config?.current?.()?.agents?.entries?.[settings().helperAgentId]?.workspace;
      const files = workspace ? writeHelperFiles(workspace, store) : [];
      if (files.length) api.logger.info(`[sticky] updated the helper's rules: ${files.join(", ")}`);
    });
    api.logger.info(`[sticky] ready. data=${store.dir} devices=${devices}`);
  },
});
