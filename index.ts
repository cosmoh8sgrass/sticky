import { definePluginEntry } from "openclaw/plugin-sdk/plugin-entry";
import { registerCli } from "./src/cli.ts";
import { registerHooks } from "./src/hooks.ts";
import { httpToken, registerHttp } from "./src/http.ts";
import { createNotifier } from "./src/notify.ts";
import { resolveDataDir, Store } from "./src/store.ts";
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
      return {
        helperAgentId: mine.helperAgentId ?? "helper",
        ownerName: mine.ownerName ?? "the owner",
        telegramBot: mine.telegramBot,
        whatsappNumber: mine.whatsappNumber,
        dashboardUrl: `${base}?t=${token}`,
        sheetUrl: `${base}/sheet?t=${token}`,
      };
    };

    registerCli(api, { store, settings });
    // The CLI only needs the command tree; nothing else works without a gateway.
    if (api.registrationMode === "cli-metadata") return;

    const notifier = createNotifier(api, store);
    registerTools(api, { store, notifier, settings });
    registerHooks(api, { store, notifier, settings });
    registerHttp(api, { store, settings });
    if (api.registrationMode === "full") api.logger.info(`[sticky] ready. data=${store.dir} devices=${store.listDevices().length}`);
  },
});
