import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { HOME_LANGUAGE } from "./cards.ts";
import { fetchManual } from "./manual.ts";
import { newSandboxToken } from "./sim.ts";
import { addDays, nowIso, type Store } from "./store.ts";
import { HELPER_TOOLS, stickerLink, weekStats, type StickySettings } from "./tools.ts";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PLUGIN_ROOT = path.resolve(HERE, "..");

const DENY_GROUPS = ["group:runtime", "group:fs", "group:web", "group:messaging", "group:sessions", "group:automation", "group:nodes", "group:media", "group:ui"];

// The made-up Telegram user id of the owner's phone on the sandbox page.
const SANDBOX_OWNER_ID = "5550100";

const ROUNDS_PROMPT =
  "Do the Sticky rounds. Call sticky_overview. For every follow-up due call sticky_followup. For every maintenance task due call sticky_remind. " +
  "Then write me a short note in plain words: what you sent, anything that is waiting for me, and on Sundays the weekly numbers. Use people's names, not case ids, and no heading. If nothing happened, say so in one line.";

function openclaw(args: string[], input?: string): { ok: boolean; out: string } {
  const result = spawnSync(process.execPath, [process.argv[1], ...args], { encoding: "utf8", input, windowsHide: true });
  const out = `${result.stdout ?? ""}${result.stderr ?? ""}`
    .split(/\r?\n/)
    .filter((line) => line && !/SECURITY WARNING|slow database|agent database clean-close/.test(line))
    .join("\n");
  return { ok: result.status === 0, out };
}

function pause(ms: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function writeIfChanged(file: string, content: string): boolean {
  if (fs.existsSync(file) && fs.readFileSync(file, "utf8") === content) return false;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  return true;
}

function routesTelegramToHelper(config: any): boolean {
  return (config?.bindings ?? []).some((binding: any) => binding?.agentId === "helper" && binding?.match?.channel === "telegram" && !binding?.match?.peer);
}

/**
 * The helper route is written only alongside the owner's own route, because "everyone else" needs a "you" to
 * exclude. An open bot without it lets anyone who messages it miss the locked-down helper.
 */
export function setupRoutingProblem(options: { openTelegram?: boolean; ownerTelegram?: string; sandbox?: boolean }, config: any): string | undefined {
  if (!options.openTelegram || options.sandbox || options.ownerTelegram || routesTelegramToHelper(config)) return undefined;
  return "--open-telegram needs --owner-telegram <your numeric Telegram id>. Your id tells Sticky which chat is yours; every other chat goes to the locked-down helper. Without it there is no route to the helper, so nothing was changed.";
}

export function doctorChecks(config: any): [boolean, string][] {
  const helper = config?.agents?.entries?.helper;
  const allow: string[] = helper?.tools?.allow ?? [];
  const checks: [boolean, string][] = [
    [Boolean(helper), "helper agent exists"],
    [allow.length > 0 && allow.every((name) => (HELPER_TOOLS as readonly string[]).includes(name)), `helper tool allowlist is only Sticky tools (${allow.join(", ") || "not set"})`],
    [Array.isArray(helper?.skills) && helper.skills.length === 0, "helper has no skills"],
    [helper?.tools?.elevated?.enabled === false, "helper cannot use elevated exec"],
    [config?.session?.dmScope === "per-channel-peer" || config?.session?.dmScope === "per-account-channel-peer", "each person gets their own session (session.dmScope)"],
    [config?.plugins?.entries?.sticky?.hooks?.allowConversationAccess === true, "Sticky may read turns to add device context (allowConversationAccess)"],
    [!config?.plugins?.entries?.anthropic || Array.isArray(config.plugins.entries.anthropic?.config?.managedNativeTools?.agents?.helper), "Claude CLI native tools are off for the helper"],
  ];
  if (config?.channels?.telegram) checks.push([routesTelegramToHelper(config), "Telegram chats from everyone but you go to the helper (setup --owner-telegram <your id>)"]);
  return checks;
}

export function registerCli(api: any, deps: { store: Store; settings: () => StickySettings }): void {
  const { store, settings } = deps;

  api.registerCli(
    ({ program, config }: any) => {
      const sticky = program.command("sticky").description("Sticky: the family IT desk that lives on a sticker");

      sticky
        .command("setup")
        .description("Create the locked-down helper agent, routing and the daily rounds")
        .option("--owner-name <name>", "What the family calls you", "the owner")
        .option("--telegram-bot <username>", "Bot username, used for sticker links")
        .option("--owner-telegram <id>", "Your numeric Telegram user id. Your chat goes to your own agent, everyone else to the helper")
        .option("--whatsapp <number>", "WhatsApp number in international format, used for sticker links")
        .option("--open-telegram", "Let anyone message the bot. Strangers without a sticker code get one fixed line and no model call", false)
        .option("--sandbox", "No Telegram account needed: point the Telegram channel at a stand-in server inside this plugin and chat from a page in your browser", false)
        .option("--helper-model <ref>", "Model for the helper agent, e.g. anthropic/claude-sonnet-5-5")
        .option("--tz <iana>", "Timezone for the 09:00 rounds", Intl.DateTimeFormat().resolvedOptions().timeZone)
        .option("--no-rounds", "Do not create the daily rounds automation")
        .action(async (options: any) => {
          const log = (line: string) => console.log(line);
          const routingProblem = setupRoutingProblem(options, config);
          if (routingProblem) {
            log(`✗ ${routingProblem}`);
            process.exit(1);
          }
          const stateDir = path.dirname(store.dir);
          const helperWorkspace = path.join(stateDir, "workspace-helper");

          if (!config?.agents?.entries?.helper) {
            // A gateway that has only just started can refuse the first write. The agent
            // list is the truth, so check it and try again before giving up.
            const helperExists = () => {
              const listed = openclaw(["agents", "list", "--json"]);
              return listed.ok && /"id"\s*:\s*"helper"/.test(listed.out);
            };
            let created = false;
            let lastError = "";
            for (let attempt = 1; attempt <= 3 && !created; attempt++) {
              const added = openclaw(["agents", "add", "helper", "--workspace", helperWorkspace, "--non-interactive", "--json"]);
              lastError = added.out;
              created = added.ok || helperExists();
              if (!created) pause(4000);
            }
            log(created ? "✓ Created agent: helper" : `✗ Could not create the helper agent:\n${lastError}`);
            if (!created) process.exit(1);
          } else {
            log("✓ Agent helper already exists");
          }

          const workspace = config?.agents?.entries?.helper?.workspace ?? helperWorkspace;
          for (const name of ["AGENTS.md", "SOUL.md", "IDENTITY.md"]) {
            const changed = writeIfChanged(path.join(workspace, name), fs.readFileSync(path.join(PLUGIN_ROOT, "templates", "helper", name), "utf8"));
            log(`${changed ? "✓ Wrote" : "✓ Kept"} ${path.join(workspace, name)}`);
          }
          // A first-run script would invite the helper to explore and rename itself.
          for (const name of ["BOOTSTRAP.md", "USER.md", "HEARTBEAT.md", "TOOLS.md"]) fs.rmSync(path.join(workspace, name), { force: true });

          const previous = config?.plugins?.entries?.sticky?.config ?? {};
          const pluginConfig: Record<string, unknown> = { ...previous, helperAgentId: "helper" };
          if (options.ownerName !== "the owner" || !previous.ownerName) pluginConfig.ownerName = options.ownerName;
          if (options.telegramBot) pluginConfig.telegramBot = String(options.telegramBot).replace(/^@/, "");
          if (options.whatsapp) pluginConfig.whatsappNumber = String(options.whatsapp);

          const telegram = config?.channels?.telegram ?? {};
          let sandboxChannel: Record<string, unknown> | undefined;
          if (options.sandbox) {
            if (telegram.botToken && previous.sandbox !== true) {
              log("✗ A real Telegram bot is already connected. Sandbox mode would replace it, so nothing was changed.");
              process.exit(1);
            }
            const port = Number(process.env.OPENCLAW_GATEWAY_PORT ?? config?.gateway?.port ?? 18789);
            pluginConfig.sandbox = true;
            options.ownerTelegram = SANDBOX_OWNER_ID;
            options.openTelegram = true;
            sandboxChannel = {
              enabled: true,
              botToken: previous.sandbox === true && telegram.botToken ? telegram.botToken : newSandboxToken(),
              apiRoot: `http://127.0.0.1:${port}/sticky/sim`,
              // The stand-in server is on this machine, which the channel treats as a private network.
              network: { dangerouslyAllowPrivateNetwork: true },
            };
          }

          const patch: any = {
            session: { dmScope: "per-channel-peer" },
            agents: {
              entries: {
                helper: {
                  skills: [],
                  tools: { allow: [...HELPER_TOOLS], deny: DENY_GROUPS, elevated: { enabled: false } },
                  ...(options.helperModel ? { model: options.helperModel } : {}),
                },
              },
            },
            plugins: { entries: { sticky: { enabled: true, hooks: { allowConversationAccess: true }, config: pluginConfig } } },
          };
          if (!config?.agents?.defaults?.systemAgent?.agentId) patch.agents.defaults = { systemAgent: { agentId: "main" } };
          // The Claude CLI runtime keeps its own web search unless told otherwise.
          if (config?.plugins?.entries?.anthropic) patch.plugins.entries.anthropic = { config: { managedNativeTools: { agents: { helper: [] } } } };

          if (options.ownerTelegram) {
            const ownerId = String(options.ownerTelegram);
            const others = (config?.bindings ?? []).filter((binding: any) => !(binding?.match?.channel === "telegram" && (binding.agentId === "helper" || binding?.match?.peer?.id === ownerId)));
            patch.bindings = [
              ...others,
              { agentId: "main", match: { channel: "telegram", accountId: "default", peer: { kind: "direct", id: ownerId } } },
              { agentId: "helper", match: { channel: "telegram", accountId: "default" } },
            ];
            store.setOwner({ name: String(pluginConfig.ownerName ?? "the owner"), channel: "telegram", to: ownerId });
          }
          if (options.openTelegram || sandboxChannel) {
            patch.channels = {
              telegram: {
                ...sandboxChannel,
                ...(options.openTelegram ? { dmPolicy: "open", allowFrom: ["*"] } : {}),
                // One finished message per turn. Status drafts and "checking..." lines confuse the people this is for.
                streaming: { mode: "off" },
              },
            };
          }

          const applied = openclaw(["config", "patch", "--stdin"], JSON.stringify(patch));
          // A busy gateway saves the change and applies it once running work has finished.
          const deferred = !applied.ok && /saved but deferred/i.test(applied.out);
          log(applied.ok ? `✓ Config: ${applied.out.trim()}` : deferred ? "✓ Config saved. The gateway applies it when its current work finishes." : `✗ Config patch failed:\n${applied.out}`);
          if (!applied.ok && !deferred) process.exit(1);

          if (options.rounds !== false) {
            const existing = openclaw(["automations", "list", "--all", "--json"]);
            if (!existing.ok) {
              log("• Daily rounds not created: the gateway is not running. Start it and run `openclaw sticky setup` again.");
            } else if (existing.out.includes('"Sticky rounds"')) {
              // An automation made before the owner's chat was known has nowhere to send its note.
              const owner = store.getOwner();
              let job: any;
              try {
                job = JSON.parse(existing.out.slice(existing.out.indexOf("{"))).jobs?.find((entry: any) => entry.name === "Sticky rounds");
              } catch {
                job = undefined;
              }
              if (job?.id && owner?.channel && owner.to && (job.delivery?.channel !== owner.channel || String(job.delivery?.to ?? "") !== owner.to)) {
                const edited = openclaw(["automations", "edit", job.id, "--announce", "--channel", owner.channel, "--to", owner.to]);
                log(edited.ok ? `✓ Daily rounds now report to ${owner.channel}:${owner.to}` : `• Could not point the rounds at your chat:\n${edited.out}`);
              } else {
                log("✓ Daily rounds automation already exists");
              }
            } else {
              const owner = store.getOwner();
              const args = ["automations", "create", "0 9 * * *", ROUNDS_PROMPT, "--name", "Sticky rounds", "--tz", options.tz, "--session", "isolated", "--agent", "main"];
              if (owner?.channel && owner.to) args.push("--announce", "--channel", owner.channel, "--to", owner.to);
              const created = openclaw(args);
              log(created.ok ? "✓ Daily rounds automation created (09:00)" : `• Could not create the rounds automation:\n${created.out}`);
            }
          }

          log("\nNext: send your agent a photo of a device label, or run `openclaw sticky seed` for a sample device.");
          log(`Dashboard: ${settings().dashboardUrl}`);
          if (options.sandbox) log(`Sandbox:   ${settings().dashboardUrl.replace("/sticky?", "/sticky/try?")}`);
        });

      sticky
        .command("doctor")
        .description("Check that the helper agent is locked down")
        .action(() => {
          const checks = doctorChecks(config);
          for (const [ok, label] of checks) console.log(`${ok ? "✓" : "✗"} ${label}`);
          const owner = store.getOwner();
          console.log(`${owner?.to ? "✓" : "•"} owner alerts go to ${owner?.to ? `${owner.channel}:${owner.to}` : "nowhere yet (message your agent once from your chat app, or pass --owner-telegram)"}`);
          if (checks.some(([ok]) => !ok)) process.exitCode = 1;
        });

      sticky
        .command("status")
        .description("Devices, cases and this week's numbers")
        .action(() => {
          const current = settings();
          const stats = weekStats(store);
          for (const device of store.listDevices()) {
            console.log(`${device.code}  ${device.nickname}  ${[device.make, device.model].filter(Boolean).join(" ")}  manual:${device.manual?.pages ?? 0}p  codes:${device.profile?.errorCodes.length ?? 0}  ready answers:${device.cards?.[HOME_LANGUAGE]?.length ?? 0}`);
            console.log(`            ${stickerLink(device, current)}`);
          }
          console.log(`\nLast 7 days: ${JSON.stringify(stats)}`);
          console.log(`Dashboard: ${current.dashboardUrl}\nStickers:  ${current.sheetUrl}`);
        });

      sticky
        .command("seed")
        .description("Add a sample device (a made-up printer with its own manual) so you can try a chat straight away")
        .action(async () => {
          const manualPath = path.join(PLUGIN_ROOT, "demo", "brightjet-2100-manual.md");
          const profile = JSON.parse(fs.readFileSync(path.join(PLUGIN_ROOT, "demo", "brightjet-2100-profile.json"), "utf8"));
          const existing = store.listDevices().find((device) => device.model === profile.model);
          const device =
            existing ??
            store.addDevice({ nickname: profile.nickname, kind: profile.kind, make: profile.make, model: profile.model, location: profile.location, forPerson: profile.forPerson, notes: profile.notes });
          const { pages } = await fetchManual({ text: fs.readFileSync(manualPath, "utf8") });
          store.saveManual(device.id, pages);
          store.patchDevice(device.id, (d) => {
            d.manual = { title: "BrightJet 2100 user guide (sample)", pages: pages.length, chars: pages.reduce((sum, page) => sum + page.text.length, 0), fetchedAt: nowIso() };
            d.profile = { summary: profile.summary, quickFacts: profile.quickFacts, errorCodes: profile.errorCodes };
            d.cards = { [HOME_LANGUAGE]: profile.cards };
            d.maintenance = profile.maintenance.map((entry: any, index: number) => ({ id: `m${index + 1}`, task: entry.task, everyDays: entry.everyDays, page: entry.page, remind: entry.remind, nextDue: addDays(nowIso(), entry.everyDays) }));
          });
          console.log(`✓ Sample device ready: ${device.nickname} (${device.code})`);
          console.log(`\nTry it as a family member:\n  openclaw agent --agent helper --session-key demo-mum --message "Sticky ${device.code}"`);
          console.log(`  openclaw agent --agent helper --session-key demo-mum --message "the orange light is blinking fast and nothing prints"`);
          console.log(`\nStickers: ${settings().sheetUrl}`);
        });
    },
    { descriptors: [{ name: "sticky", description: "Sticky: the family IT desk that lives on a sticker", hasSubcommands: true }] },
  );
}
