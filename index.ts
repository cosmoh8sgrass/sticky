import { definePluginEntry } from "openclaw/plugin-sdk/plugin-entry";
import { Activity } from "./src/activity.ts";
import { createBackground } from "./src/background.ts";
import { createPacks } from "./src/cards.ts";
import { createClerk } from "./src/clerk.ts";
import { registerCli } from "./src/cli.ts";
import { registerHooks } from "./src/hooks.ts";
import { httpToken, registerHttp } from "./src/http.ts";
import { createNotifier } from "./src/notify.ts";
import { createScreen } from "./src/screen.ts";
import { createStandIn, type Exchange } from "./src/stand-in.ts";
import { TelegramSim } from "./src/sim.ts";
import { resolveDataDir, Store } from "./src/store.ts";
import { createTaps } from "./src/taps.ts";
import { registerTools, type StickySettings } from "./src/tools.ts";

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
    const notifier = createNotifier(api, store, activity);
    const background = createBackground(api);
    const packs = createPacks(api, { store, activity });
    const talks = new Map<string, Exchange[]>();
    const remember = (sessionKey: string, exchange: Exchange) => void talks.set(sessionKey, [...(talks.get(sessionKey) ?? []).slice(-5), exchange]);
    const taps = createTaps({ store, notifier, settings, activity, packs, background, remember });
    registerTools(api, { store, notifier, settings, taps, packs, background });
    registerHooks(api, { store, notifier, settings, activity, taps, packs, talks, screen: createScreen(api), clerk: createClerk(api), standIn: createStandIn(api) });
    registerHttp(api, { store, settings, sim: new TelegramSim(), activity });
    if (api.registrationMode === "full") api.logger.info(`[sticky] ready. data=${store.dir} devices=${store.listDevices().length}`);
  },
});
