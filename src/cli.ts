import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { HOME_LANGUAGE } from "./cards.ts";
import { helperFiles, writeHelperFiles } from "./helper-files.ts";
import { addSample, isSample } from "./sample.ts";
import { doctorChecks, helperIdOf, isSandboxed, rememberBefore, setupPlan, setupProblem, undoPlan, type SetupOptions } from "./setup.ts";
import { isSandboxToken, newSandboxToken } from "./sim.ts";
import type { Store } from "./store.ts";
import { sleepsAfter, STAY_AWAKE } from "./sleep.ts";
import { stickerLink, weekStats, type StickySettings } from "./tools.ts";

export const ROUNDS_PROMPT =
  "Do the Sticky rounds. Call sticky_overview. For every follow-up due call sticky_followup. For every maintenance task due call sticky_remind. " +
  "Then write me a short note in plain words: what you sent, anything that is waiting for me, and on Sundays the weekly numbers. Use people's names, not case ids, and no heading. " +
  "If nothing was sent, nothing is waiting for me and it is not Sunday, reply with NO_REPLY and nothing else.";
const ROUNDS = "Sticky rounds";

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

type Job = { id: string; name: string; enabled?: boolean; schedule?: { expr?: string; tz?: string }; payload?: { message?: string }; delivery?: { channel?: string; to?: string } };
/** The daily job. `undefined` when there is none, "offline" when nobody can be asked. */
function findRounds(): Job | undefined | "offline" {
  const listed = openclaw(["automations", "list", "--all", "--json"]);
  if (!listed.ok) return "offline";
  try {
    return JSON.parse(listed.out.slice(listed.out.indexOf("{"))).jobs?.find((entry: Job) => entry.name === ROUNDS);
  } catch {
    return "offline";
  }
}

/** What has to change on the daily job, as arguments for `automations edit`. */
export function roundsEdits(job: Job, wanted: { cron?: string; tz?: string; owner?: { channel?: string; to?: string } }): string[] {
  const edits: string[] = [];
  if ((wanted.cron && job.schedule?.expr !== wanted.cron) || (wanted.tz && job.schedule?.tz !== wanted.tz)) edits.push("--cron", wanted.cron ?? job.schedule?.expr ?? "0 9 * * *", "--tz", wanted.tz ?? job.schedule?.tz ?? "UTC");
  if (job.payload?.message !== ROUNDS_PROMPT) edits.push("--message", ROUNDS_PROMPT);
  const { owner } = wanted;
  // A job made before the owner's chat was known has nowhere to send its note.
  if (owner?.channel && owner.to && (job.delivery?.channel !== owner.channel || String(job.delivery?.to ?? "") !== owner.to)) edits.push("--announce", "--channel", owner.channel, "--to", owner.to);
  return edits;
}

/** `openclaw channels add` keeps the token in a store of its own. The config only says where it is. */
async function storedToken(config: any, value: unknown, path: string): Promise<string | undefined> {
  const { resolveConfiguredSecretInputString } = await import("openclaw/plugin-sdk/secret-input-runtime");
  return (await resolveConfiguredSecretInputString({ config, env: process.env, value, path })).value;
}

/** Asks Telegram what the bot is called, so nobody prints stickers for a bot that does not exist. */
export async function askBotName(config: any, account = "default", fetcher: typeof fetch = fetch, unlock = storedToken): Promise<{ name?: string; problem?: string }> {
  const telegram = config?.channels?.telegram ?? {};
  const own = telegram.accounts?.[account]?.botToken;
  const kept = own ?? telegram.botToken ?? (account === "default" ? process.env.TELEGRAM_BOT_TOKEN : undefined);
  const token = kept && typeof kept === "object" ? await unlock(config, kept, own ? `channels.telegram.accounts.${account}.botToken` : "channels.telegram.botToken").catch(() => undefined) : kept;
  if (typeof token !== "string" || !token) return { problem: "no bot token to ask with" };
  try {
    const answer: any = await (await fetcher(`${String(telegram.apiRoot ?? "https://api.telegram.org").replace(/\/$/, "")}/bot${token}/getMe`, { signal: AbortSignal.timeout(8000) })).json();
    return answer?.ok ? { name: String(answer.result.username) } : { problem: `Telegram does not accept the bot token: ${answer?.description ?? "no reason given"}` };
  } catch {
    // The error text holds the address, and with it the token.
    return { problem: "Telegram could not be reached" };
  }
}

export function registerCli(api: any, deps: { store: Store; settings: () => StickySettings }): void {
  const { store, settings } = deps;

  api.registerCli(
    ({ program, config }: any) => {
      const sticky = program.command("sticky").description("Sticky: the family IT desk that lives on a sticker");
      const log = (line: string) => console.log(line);
      const give = (line: string): never => {
        log(`✗ ${line}`);
        process.exit(1);
      };
      const patchConfig = (patch: any): void => {
        const applied = openclaw(["config", "patch", "--stdin"], JSON.stringify(patch));
        // A busy gateway saves the change and applies it once running work has finished.
        const deferred = !applied.ok && /saved but deferred/i.test(applied.out);
        if (!applied.ok && !deferred) give(`Config patch failed:\n${applied.out}`);
        log(applied.ok ? `✓ Config: ${applied.out.trim()}` : "✓ Config saved. The gateway applies it when its current work finishes.");
      };
      const helperWorkspace = (): string => config?.agents?.entries?.[helperIdOf({}, config)]?.workspace ?? path.join(path.dirname(store.dir), "workspace-helper");
      const page = async (route: string, method = "GET"): Promise<any> => {
        const [base, query] = settings().dashboardUrl.split("?");
        try {
          const response = await fetch(`${base}${route}?${query}`, { method, signal: AbortSignal.timeout(15_000) });
          return response.headers.get("content-type")?.includes("json") ? await response.json() : undefined;
        } catch {
          return undefined;
        }
      };

      sticky
        .command("setup")
        .description("Create the locked-down helper agent, routing and the daily rounds. Run it again to change something")
        .option("--owner-name <name>", "What the family calls you", "the owner")
        .option("--owner-telegram <id>", "Your numeric Telegram user id. Your chat goes to your own agent, everyone else to the helper")
        .option("--open-telegram", "Let anyone message the bot. Strangers without a sticker code get one fixed line and no model call", false)
        .option("--telegram-bot <username>", "Bot username for the sticker links. Asked from Telegram when you leave it out")
        .option("--telegram-account <name>", "Which of your Telegram bots is the family's, if you have several")
        .option("--owner-phone <number>", "Your phone number, shown to the family where they are told to call you")
        .option("--emergency <number>", "The emergency number where they live, such as 112, shown with the danger answers")
        .option("--whatsapp <number>", "WhatsApp number in international format, used for sticker links")
        .option("--owner-whatsapp <number>", "Your own WhatsApp number. Your chat goes to your own agent, everyone else to the helper")
        .option("--sandbox", "No Telegram account needed: point the Telegram channel at a stand-in server inside this plugin and chat from a page in your browser", false)
        .option("--helper-id <name>", "Name of the family's agent, if you already have one called helper")
        .option("--helper-model <ref>", "Model for the helper agent, e.g. anthropic/claude-sonnet-5-5")
        .option("--at <time>", "When the daily rounds run (default 09:00)")
        .option("--tz <iana>", `Time zone of the rounds (default ${Intl.DateTimeFormat().resolvedOptions().timeZone})`)
        .option("--no-rounds", "Do not create the daily rounds automation")
        .action(async (options: SetupOptions & { rounds?: boolean }) => {
          const problem = setupProblem(options, config);
          if (problem) give(`${problem}`);
          const helper = helperIdOf(options, config);
          const account = options.telegramAccount ?? config?.plugins?.entries?.sticky?.config?.telegramAccount ?? "default";
          const workspace = config?.agents?.entries?.[helper]?.workspace ?? path.join(path.dirname(store.dir), `workspace-${helper}`);
          const firstTime = !config?.plugins?.entries?.sticky?.config?.helperAgentId;
          if (firstTime) store.update((db) => void (db.before ??= rememberBefore(config, account)));

          if (!config?.agents?.entries?.[helper]) {
            // A gateway that has only just started can refuse the first write. The agent
            // list is the truth, so check it and try again before giving up.
            const helperExists = () => {
              const listed = openclaw(["agents", "list", "--json"]);
              return listed.ok && new RegExp(`"id"\\s*:\\s*"${helper}"`).test(listed.out);
            };
            let created = false;
            let lastError = "";
            for (let attempt = 1; attempt <= 3 && !created; attempt++) {
              const added = openclaw(["agents", "add", helper, "--workspace", workspace, "--non-interactive", "--json"]);
              lastError = added.out;
              created = added.ok || helperExists();
              if (!created) pause(4000);
            }
            if (!created) give(`Could not create the agent "${helper}":\n${lastError}`);
            log(`✓ Created agent: ${helper}`);
          } else log(`✓ Agent ${helper} already exists`);

          const files = writeHelperFiles(workspace, store, true);
          log(`✓ Helper rules in ${workspace}${files.length ? `: wrote ${files.join(", ")}` : " are current"}`);

          // Somebody who tried the sandbox first may have connected the real bot already.
          const telegram = config?.channels?.telegram;
          const ownBot = Boolean(telegram) && !(isSandboxed(config) && (!telegram.botToken || isSandboxToken(telegram.botToken)));
          if (!options.sandbox && !options.telegramBot && ownBot) {
            const { name, problem: why } = await askBotName(isSandboxed(config) ? { ...config, channels: { ...config.channels, telegram: { ...telegram, apiRoot: undefined } } } : config, account);
            if (name) options.telegramBot = name;
            log(name ? `✓ Your bot is @${name}. The stickers open it.` : `• I could not ask Telegram for the bot's name (${why}). Pass --telegram-bot, or the stickers have no link.`);
          }
          const port = Number(process.env.OPENCLAW_GATEWAY_PORT ?? config?.gateway?.port ?? 18789);
          const plan = setupPlan(options, config, { oldOwner: store.getOwner()?.to, port, sandboxToken: newSandboxToken() });
          if (plan.leavesSandbox) {
            // The people of the sandbox were made up. Their cases would sit on the dashboard for ever.
            const made = Object.keys(store.read().people).filter((key) => /^telegram:555\d{4}$/.test(key));
            for (const key of made) store.forget(key);
            store.update((db) => { for (const device of Object.values(db.devices).filter(isSample)) delete db.devices[device.id]; });
            log(`✓ Left the sandbox${made.length ? ` and removed ${made.length} made-up ${made.length === 1 ? "person" : "people"}` : ""}. Your devices stay.`);
          }
          if (plan.owner) store.setOwner({ name: String(plan.pluginConfig.ownerName), ...plan.owner, ...(store.getOwner()?.to === plan.owner.to ? {} : { sessionKey: undefined, accountId: undefined }) });
          patchConfig(plan.patch);

          if (options.rounds !== false) {
            const [hour, minute] = (options.at ?? "09:00").split(":").map(Number);
            const cron = `${minute} ${hour} * * *`;
            const owner = store.getOwner();
            const job = findRounds();
            if (job === "offline") log("• Daily rounds not checked: the gateway is not running. Start it and run `openclaw sticky setup` again.");
            else if (job) {
              const edits = roundsEdits(job, { cron: options.at && cron, tz: options.tz, owner });
              const edited = edits.length ? openclaw(["automations", "edit", job.id, ...edits]) : undefined;
              log(!edited ? "✓ Daily rounds are as they should be" : edited.ok ? "✓ Daily rounds updated" : `• Could not change the daily rounds:\n${edited.out}`);
            } else {
              const args = ["automations", "create", cron, ROUNDS_PROMPT, "--name", ROUNDS, "--tz", options.tz ?? Intl.DateTimeFormat().resolvedOptions().timeZone, "--session", "isolated", "--agent", "main"];
              if (owner?.channel && owner.to) args.push("--announce", "--channel", owner.channel, "--to", owner.to);
              const created = openclaw(args);
              log(created.ok ? `✓ Daily rounds created (${options.at ?? "09:00"})` : `• Could not create the rounds automation:\n${created.out}`);
            }
          }

          if (options.sandbox && !store.listDevices().length) log(`✓ Added a made-up printer to try: "${(await addSample(store)).nickname}"`);
          if (plan.leavesSandbox && !ownBot) log("\nNow connect your own bot, then run this setup once more so the stickers get its name:\n  openclaw channels add --channel telegram --token <the token from @BotFather>");
          log(options.sandbox ? "\nNext: open the sandbox link and click a sticker. On your own phone there, send a photo of a device label." : "\nNext: send your agent a photo of a device label.");
          log("Check everything: openclaw sticky doctor --test-alert      Take it all back: openclaw sticky remove");
          log(`Dashboard: ${settings().dashboardUrl}`);
          if (options.sandbox) log(`Sandbox:   ${settings().dashboardUrl.replace("/sticky?", "/sticky/try?")}`);
        });

      sticky
        .command("doctor")
        .description("Check that the helper is locked down and that alerts reach you")
        .option("--test-alert", "Send a test alert to your own chat")
        .action(async (options: { testAlert?: boolean }) => {
          let bad = false;
          const check = (ok: boolean | undefined, label: string, fix = "") => {
            bad ||= ok === false;
            log(`${ok ? "✓" : ok === undefined ? "•" : "✗"} ${label}${ok || !fix ? "" : `\n    ${fix}`}`);
          };
          for (const [ok, label] of doctorChecks(config)) check(ok, label);

          const files = helperFiles(helperWorkspace(), store).filter(({ state }) => state !== "current");
          check(!files.some(({ state }) => state === "missing") && (files.length ? undefined : true), files.length ? `helper rules: ${files.map(({ name, state }) => `${name} is ${state}`).join(", ")}` : "helper rules are the ones of this version", "`openclaw sticky setup` writes them again. Your own changes to them would be lost.");

          const sandbox = isSandboxed(config);
          if (config?.channels?.telegram && !sandbox) {
            const { telegramBot } = settings();
            const { name, problem } = await askBotName(config, config?.plugins?.entries?.sticky?.config?.telegramAccount);
            check(name ? name.toLowerCase() === telegramBot?.replace(/^@/, "").toLowerCase() : undefined, name ? `stickers open @${telegramBot ?? "nothing"}, and the bot is called @${name}` : `the bot's name could not be checked: ${problem}`, name ? `openclaw sticky setup --telegram-bot ${name}   then print the stickers again` : "");
          }
          if (sandbox) check(undefined, "sandbox mode is on: only the page in your browser can reach the helper", "To use a real bot: openclaw sticky setup --owner-telegram <your id> --open-telegram");

          const state = await page("/api/state");
          check(Boolean(state), "the gateway is running with Sticky in it", "Start it with: openclaw gateway run");
          const job = state ? findRounds() : "offline";
          if (job !== "offline") {
            check(Boolean(job), `daily rounds${job ? ` run at ${job.schedule?.expr} ${job.schedule?.tz ?? ""}` : " are missing"}`, "openclaw sticky setup");
            if (job && roundsEdits(job, { owner: store.getOwner() }).length) check(undefined, "daily rounds are from an older version, or report to another chat", "openclaw sticky setup");
          }
          const owner = store.getOwner();
          check(owner?.to ? true : undefined, `owner alerts go to ${owner?.to ? `${owner.channel}:${owner.to}` : "nowhere yet"}`, "Message your agent once from your chat app, or pass --owner-telegram to setup.");
          const { undelivered = [], checksMissed = 0 } = store.read();
          if (undelivered.length) check(false, `${undelivered.length} ${undelivered.length === 1 ? "alert has" : "alerts have"} not reached you yet`);
          if (checksMissed >= 3) check(false, "the safety check is not answering, so only simple word rules look for scams", "Is the model signed in, and is there anything left of its plan?");
          const minutes = sleepsAfter();
          if (minutes !== undefined) check(minutes === 0 ? true : undefined, minutes ? `this computer goes to sleep after ${minutes} minutes without use, and Sticky answers nobody while it sleeps` : "this computer stays awake on mains power", `Keep it awake: ${STAY_AWAKE[process.platform]}`);
          if (options.testAlert) {
            const sent = await page("/api/test-alert", "POST");
            check(sent?.delivered === true, sent?.delivered ? "a test alert is in your chat now" : "the test alert did NOT reach you", "Write to your bot once from your own chat. A bot cannot write first.");
          } else log("• add --test-alert to see an alert arrive");
          if (bad) process.exitCode = 1;
        });

      sticky
        .command("status")
        .description("Devices, cases and this week's numbers")
        .action(() => {
          const current = settings();
          const stats = weekStats(store);
          for (const device of store.listDevices()) {
            log(`${device.code}  ${device.nickname}  ${[device.make, device.model].filter(Boolean).join(" ")}  manual:${device.manual?.pages ?? 0}p  codes:${device.profile?.errorCodes.length ?? 0}  ready answers:${device.cards?.[HOME_LANGUAGE]?.length ?? 0}`);
            log(`            ${stickerLink(device, current)}`);
          }
          log(`\nLast 7 days: ${JSON.stringify(stats)}`);
          log(`Dashboard: ${current.dashboardUrl}\nStickers:  ${current.sheetUrl}`);
        });

      sticky
        .command("seed")
        .description("Add a made-up printer with its own manual, so that there is something to scan. A new sandbox has it already")
        .action(async () => {
          const device = await addSample(store);
          log(`✓ Sample device ready: ${device.nickname} (${device.code})`);
          const { tryUrl } = settings();
          if (tryUrl) log(`\nOpen the sandbox and scan it: ${tryUrl}`);
          log(`\nTry it as a family member:\n  openclaw agent --agent ${settings().helperAgentId} --session-key demo-mum --message "Sticky ${device.code}"`);
          log(`  openclaw agent --agent ${settings().helperAgentId} --session-key demo-mum --message "the orange light is blinking fast and nothing prints"`);
          log(`\nStickers: ${settings().sheetUrl}`);
        });

      sticky
        .command("link")
        .description("The links to the dashboard and the sticker sheet")
        .option("--new", "Make new ones, so that old links stop working")
        .action((options: { new?: boolean }) => {
          if (options.new) store.update((db) => void delete db.httpToken);
          log(`Dashboard: ${settings().dashboardUrl}\nStickers:  ${settings().sheetUrl}`);
        });

      sticky
        .command("forget <person>")
        .description("Delete somebody and everything they wrote to Sticky")
        .option("--yes", "Really do it. It cannot be undone")
        .action((said: string, options: { yes?: boolean }) => {
          const people = Object.values(store.read().people);
          const person = people.find((one) => one.key === said) ?? people.find((one) => one.name?.toLowerCase() === said.toLowerCase());
          if (!person) return give(`Nobody by that name. People: ${people.map((one) => one.name ?? one.key).join(", ") || "none yet"}.`);
          const cases = store.read().cases.filter((c) => c.personKey === person.key).length;
          if (!options.yes) return log(`This deletes ${person.name ?? person.key}, ${cases} ${cases === 1 ? "case" : "cases"} and the link to that phone, for good. To do it, add --yes.`);
          store.forget(person.key);
          log(`✓ Deleted. OpenClaw keeps its own record of the chat: see \`openclaw sessions\`.`);
        });

      sticky
        .command("remove")
        .description("Take back everything setup changed, before you uninstall the plugin")
        .option("--yes", "Really do it")
        .option("--delete-data", "Also delete devices, cases and manuals. This cannot be undone")
        .action((options: { yes?: boolean; deleteData?: boolean }) => {
          const { patch, helper } = undoPlan(config, store.read().before);
          if (!options.yes) {
            log("This will:");
            log(`- delete the agent "${helper}" with its chats, and the "${ROUNDS}" automation`);
            if (config?.channels?.telegram) log(isSandboxed(config) ? "- remove the stand-in Telegram bot of the sandbox" : `- put the Telegram bot back: who may write to it is "${patch.channels?.telegram?.dmPolicy ?? "pairing"}" again, not everybody`);
            log("- remove Sticky's routes and command limits, and switch the plugin off");
            log(options.deleteData ? `- DELETE all devices, cases and manuals in ${store.dir}` : `- keep your devices, cases and manuals in ${store.dir}`);
            return log("\nTo do it, add --yes.");
          }
          const job = findRounds();
          if (job === "offline") log(`• The gateway is not running, so the "${ROUNDS}" automation is still there. Remove it with: openclaw automations list`);
          else if (job) log(openclaw(["automations", "remove", job.id]).ok ? "✓ Daily rounds removed" : "• Could not remove the daily rounds");
          patchConfig(patch);
          const gone = openclaw(["agents", "delete", helper, "--force"]);
          log(gone.ok ? `✓ Agent ${helper} deleted` : `• Could not delete the agent ${helper}:\n${gone.out}`);
          if (options.deleteData) {
            fs.rmSync(store.dir, { recursive: true, force: true });
            log(`✓ Deleted ${store.dir}`);
          }
          log("\nTo remove the plugin itself: openclaw plugins uninstall sticky");
        });
    },
    { descriptors: [{ name: "sticky", description: "Sticky: the family IT desk that lives on a sticker", hasSubcommands: true }] },
  );
}
