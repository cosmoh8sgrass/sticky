/**
 * What `openclaw sticky setup` changes, and how it is taken back. Only plans: cli.ts carries them
 * out, so everything here can be tested without an OpenClaw to change.
 */
import { isSandboxToken } from "./sim.ts";
import { HELPER_TOOLS } from "./tools.ts";

export const DENY_GROUPS = ["group:runtime", "group:fs", "group:web", "group:messaging", "group:sessions", "group:automation", "group:nodes", "group:media", "group:ui"];

/** The made-up Telegram user id of the owner's phone on the sandbox page. */
export const SANDBOX_OWNER_ID = "5550100";

export type SetupOptions = {
  ownerName?: string;
  ownerPhone?: string;
  emergency?: string;
  telegramBot?: string;
  telegramAccount?: string;
  ownerTelegram?: string;
  openTelegram?: boolean;
  whatsapp?: string;
  ownerWhatsapp?: string;
  sandbox?: boolean;
  helperId?: string;
  helperModel?: string;
  tz?: string;
  at?: string;
};

/** What was there before Sticky, so that `sticky remove` can put it back. Absent means that it was not set. */
export type Before = { dmScope?: unknown; dmPolicy?: unknown; allowFrom?: unknown; streaming?: unknown; native?: unknown; commands?: Record<string, unknown> };

const stickyConfig = (config: any): any => config?.plugins?.entries?.sticky?.config ?? {};
export const helperIdOf = (options: SetupOptions, config: any): string => options.helperId ?? stickyConfig(config).helperAgentId ?? "helper";
const accountOf = (options: SetupOptions, config: any): string => options.telegramAccount ?? stickyConfig(config).telegramAccount ?? "default";
const namedAccounts = (config: any): string[] => Object.keys(config?.channels?.telegram?.accounts ?? {});
/** Where this bot's own settings live. With several bots, the top level belongs to all of them. */
const telegramOf = (config: any, account: string): any => (namedAccounts(config).length ? config.channels.telegram.accounts[account] : config?.channels?.telegram) ?? {};
const e164 = (number: string): string => `+${number.replace(/\D/g, "")}`;

const matches = (binding: any, channel: string, account: string): boolean => binding?.match?.channel === channel && ["*", account].includes(binding.match.accountId ?? "default");
const routesToHelper = (config: any, helper: string, channel: string, account: string): boolean => (config?.bindings ?? []).some((binding: any) => binding?.agentId === helper && matches(binding, channel, account) && !binding.match.peer);

/** An agent of that name that somebody made for something else. Sticky would take its tools and overwrite its rules. */
function isForeign(config: any, helper: string): boolean {
  const agent = config?.agents?.entries?.[helper];
  if (!agent || stickyConfig(config).helperAgentId) return false;
  return !(agent.tools?.allow ?? []).some((name: string) => (HELPER_TOOLS as readonly string[]).includes(name));
}

/** The reason to change nothing, or undefined. */
export function setupProblem(options: SetupOptions, config: any): string | undefined {
  const helper = helperIdOf(options, config);
  const account = accountOf(options, config);
  const accounts = namedAccounts(config);
  if (isForeign(config, helper)) return `You already have an agent called "${helper}" that Sticky did not make. Setup would take its tools away and overwrite its rules. Pick another name for the family's helper: --helper-id sticky-helper`;
  if (options.ownerTelegram && !/^\d{4,}$/.test(options.ownerTelegram)) return `--owner-telegram needs your numeric Telegram id, not "${options.ownerTelegram}". OpenClaw shows it in its pairing message when you write to the bot.`;
  if (options.tz) {
    try {
      new Intl.DateTimeFormat("en", { timeZone: options.tz });
    } catch {
      return `"${options.tz}" is not a time zone. Write it like Europe/London.`;
    }
  }
  if (options.at && !/^(?:[01]?\d|2[0-3]):[0-5]\d$/.test(options.at)) return `--at needs a time like 09:00, not "${options.at}".`;
  for (const [flag, value] of [["--owner-phone", options.ownerPhone], ["--emergency", options.emergency]] as const) if (value && !/^\+?[\d ()-]{2,20}$/.test(value)) return `${flag} needs a phone number, not "${value}".`;
  if (options.sandbox) return config?.channels?.telegram?.botToken && !isSandboxed(config) ? "A real Telegram bot is already connected. Sandbox mode would replace it, so nothing was changed." : undefined;
  if (options.telegramAccount && accounts.length && !accounts.includes(account)) return `There is no Telegram account "${account}". Accounts: ${accounts.join(", ")}.`;
  if (options.openTelegram && accounts.length && !accounts.includes(account)) return `You have several Telegram bots (${accounts.join(", ")}). Say which one is for the family: --telegram-account <name>. The others stay as they are.`;
  // The helper route is written only alongside the owner's own route, because "everyone else" needs a "you" to
  // exclude. An open bot without it lets anyone who messages it miss the locked-down helper.
  if (options.openTelegram && !options.ownerTelegram && !routesToHelper(config, helper, "telegram", account)) return "--open-telegram needs --owner-telegram <your numeric Telegram id>. Your id tells Sticky which chat is yours; every other chat goes to the locked-down helper. Without it there is no route to the helper, so nothing was changed.";
  if (options.whatsapp && !options.ownerWhatsapp && !routesToHelper(config, helper, "whatsapp", "default")) return "--whatsapp needs --owner-whatsapp <your own number>. Without it, family members who scan a sticker would land in your own agent, which can run commands. So nothing was changed.";
  return undefined;
}

export const isSandboxed = (config: any): boolean => /\/sticky\/sim\/?$/.test(String(config?.channels?.telegram?.apiRoot ?? ""));

export function rememberBefore(config: any, account = "default"): Before {
  const telegram = telegramOf(config, account);
  return { dmScope: config?.session?.dmScope, dmPolicy: telegram.dmPolicy, allowFrom: telegram.allowFrom, streaming: telegram.streaming, native: telegram.commands?.native, commands: config?.commands?.allowFrom };
}

type Plan = { patch: any; pluginConfig: Record<string, any>; owner?: { channel: string; to: string }; leavesSandbox: boolean };

/** `null` in a patch deletes. `oldOwner` is where alerts went so far: that chat loses its way to the owner's agent. */
export function setupPlan(options: SetupOptions, config: any, { oldOwner, port = 18789, sandboxToken = "" }: { oldOwner?: string; port?: number; sandboxToken?: string } = {}): Plan {
  const previous = stickyConfig(config);
  const helper = helperIdOf(options, config);
  const account = accountOf(options, config);
  const pluginConfig: Record<string, any> = { ...previous, helperAgentId: helper };
  if ((options.ownerName && options.ownerName !== "the owner") || !previous.ownerName) pluginConfig.ownerName = options.ownerName ?? "the owner";
  if (options.telegramBot) pluginConfig.telegramBot = options.telegramBot.replace(/^@/, "");
  if (options.whatsapp) pluginConfig.whatsappNumber = options.whatsapp;
  if (options.ownerPhone) pluginConfig.ownerPhone = options.ownerPhone;
  if (options.emergency) pluginConfig.emergencyNumber = options.emergency;
  if (account !== "default") pluginConfig.telegramAccount = account;

  const ownerTelegram = options.sandbox ? SANDBOX_OWNER_ID : options.ownerTelegram;
  const leavesSandbox = !options.sandbox && isSandboxed(config) && Boolean(ownerTelegram || options.telegramBot);
  if (options.sandbox) pluginConfig.sandbox = true;
  if (leavesSandbox) pluginConfig.sandbox = false;

  const patch: any = {
    session: { dmScope: config?.session?.dmScope === "per-account-channel-peer" ? "per-account-channel-peer" : "per-channel-peer" },
    agents: {
      entries: {
        [helper]: { skills: [], tools: { allow: [...HELPER_TOOLS], deny: DENY_GROUPS, elevated: { enabled: false } }, ...(options.helperModel ? { model: options.helperModel } : {}) },
      },
    },
    plugins: { entries: { sticky: { enabled: true, hooks: { allowConversationAccess: true }, config: pluginConfig } } },
  };
  if (!config?.agents?.defaults?.systemAgent?.agentId) patch.agents.defaults = { systemAgent: { agentId: "main" } };
  // The Claude CLI runtime keeps its own web search unless told otherwise.
  if (config?.plugins?.entries?.anthropic) patch.plugins.entries.anthropic = { config: { managedNativeTools: { agents: { [helper]: [] } } } };

  let bindings: any[] = config?.bindings ?? [];
  const limits: Record<string, string[]> = {};
  const route = (channel: string, id: string, at: string): void => {
    const mine = (binding: any) => matches(binding, channel, at) && (binding.agentId === helper || [id, oldOwner, SANDBOX_OWNER_ID].includes(binding.match.peer?.id));
    bindings = [...bindings.filter((binding) => !mine(binding)), { agentId: "main", match: { channel, accountId: at, peer: { kind: "direct", id } } }, { agentId: helper, match: { channel, accountId: at } }];
    // An open chat is also open to OpenClaw's own commands, unless somebody says whose they are.
    if (!config?.commands?.allowFrom?.[channel] || config.commands.allowFrom[channel].includes(oldOwner)) limits[channel] = [id];
  };
  if (ownerTelegram) route("telegram", ownerTelegram, account);
  if (options.ownerWhatsapp) route("whatsapp", e164(options.ownerWhatsapp), "default");
  if (bindings !== config?.bindings && (ownerTelegram || options.ownerWhatsapp)) patch.bindings = bindings;
  if (Object.keys(limits).length) patch.commands = { allowFrom: limits };

  const telegram: any = {};
  if (options.openTelegram || options.sandbox) {
    // One finished message per turn. Status drafts and "checking..." lines confuse the people this is for,
    // and so does a menu of forty commands that are not for them.
    Object.assign(telegram, { dmPolicy: "open", allowFrom: ["*"], streaming: { mode: "off" }, commands: { native: false, nativeSkills: false } });
  }
  if (options.sandbox) {
    const now = config?.channels?.telegram ?? {};
    // The stand-in server is on this machine, which the channel treats as a private network.
    Object.assign(telegram, { enabled: true, botToken: isSandboxed(config) && now.botToken ? now.botToken : sandboxToken, apiRoot: `http://127.0.0.1:${port}/sticky/sim`, network: { dangerouslyAllowPrivateNetwork: true } });
  }
  // A real bot may be connected already. Only the stand-in goes.
  if (leavesSandbox) Object.assign(telegram, { apiRoot: null, network: null, ...(isSandboxToken(config.channels.telegram.botToken) ? { botToken: null } : {}) });
  if (Object.keys(telegram).length) patch.channels = { telegram: namedAccounts(config).length && !options.sandbox ? { accounts: { [account]: telegram } } : telegram };

  const owner = ownerTelegram ? { channel: "telegram", to: ownerTelegram } : options.ownerWhatsapp ? { channel: "whatsapp", to: e164(options.ownerWhatsapp) } : undefined;
  return { patch, pluginConfig, owner, leavesSandbox };
}

/** Takes back what setup changed. A bot that was opened for the family must not stay open for nobody. */
export function undoPlan(config: any, before: Before | undefined): { patch: any; helper: string } {
  const helper = helperIdOf({}, config);
  const account = accountOf({}, config);
  const was = (value: unknown) => value ?? null;
  const telegram = isSandboxed(config)
    ? null
    : { dmPolicy: was(before?.dmPolicy), allowFrom: was(before?.allowFrom), streaming: was(before?.streaming), commands: { native: was(before?.native), nativeSkills: null } };
  const channel = config?.channels?.telegram && (namedAccounts(config).length && telegram ? { accounts: { [account]: telegram } } : telegram);
  const owners = (config?.bindings ?? []).filter((binding: any) => binding?.agentId === helper && !binding.match?.peer).map((binding: any) => binding.match.channel);
  return {
    helper,
    patch: {
      bindings: (config?.bindings ?? []).filter((binding: any) => binding?.agentId !== helper && !(binding?.agentId === "main" && binding.match?.peer?.kind === "direct" && owners.includes(binding.match.channel))),
      session: { dmScope: was(before?.dmScope) },
      commands: { allowFrom: before?.commands ? { ...before.commands, telegram: was(before.commands.telegram), whatsapp: was(before.commands.whatsapp) } : null },
      ...(channel !== undefined ? { channels: { telegram: channel } } : {}),
      ...(config?.plugins?.entries?.anthropic ? { plugins: { entries: { sticky: { enabled: false }, anthropic: { config: { managedNativeTools: { agents: { [helper]: null } } } } } } } : { plugins: { entries: { sticky: { enabled: false } } } }),
    },
  };
}

/** What can be read off the config. The rest of the doctor asks the running gateway. */
export function doctorChecks(config: any): [boolean, string][] {
  const id = helperIdOf({}, config);
  const helper = config?.agents?.entries?.[id];
  const allow: string[] = helper?.tools?.allow ?? [];
  const checks: [boolean, string][] = [
    [Boolean(helper), `helper agent exists (${id})`],
    [allow.length > 0 && allow.every((name) => (HELPER_TOOLS as readonly string[]).includes(name)), `helper tool allowlist is only Sticky tools (${allow.join(", ") || "not set"})`],
    [Array.isArray(helper?.skills) && helper.skills.length === 0, "helper has no skills"],
    [helper?.tools?.elevated?.enabled === false, "helper cannot use elevated exec"],
    [config?.session?.dmScope === "per-channel-peer" || config?.session?.dmScope === "per-account-channel-peer", "each person gets their own session (session.dmScope)"],
    [config?.plugins?.entries?.sticky?.hooks?.allowConversationAccess === true, "Sticky may read turns to add device context (allowConversationAccess)"],
    [!config?.plugins?.entries?.anthropic || Array.isArray(config.plugins.entries.anthropic?.config?.managedNativeTools?.agents?.[id]), "Claude CLI native tools are off for the helper"],
  ];
  if (config?.channels?.telegram) {
    const account = accountOf({}, config);
    checks.push([routesToHelper(config, id, "telegram", account), "Telegram chats from everyone but you go to the helper (setup --owner-telegram <your id>)"]);
    const open = (one: any) => one?.dmPolicy === "open" || (one?.allowFrom ?? []).includes("*");
    const others = namedAccounts(config).filter((name) => name !== account && open(config.channels.telegram.accounts[name]) && !routesToHelper(config, id, "telegram", name));
    checks.push([!others.length && (!namedAccounts(config).length || !open(config.channels.telegram)), `no other bot of yours is open to strangers${others.length ? ` (${others.join(", ")})` : ""}`]);
    if (open(telegramOf(config, account))) checks.push([Array.isArray(config?.commands?.allowFrom?.telegram) && !config.commands.allowFrom.telegram.includes("*"), "only you can use OpenClaw's own commands in the family's bot (commands.allowFrom.telegram)"]);
  }
  if (stickyConfig(config).whatsappNumber) checks.push([routesToHelper(config, id, "whatsapp", "default"), "WhatsApp chats from everyone but you go to the helper (setup --owner-whatsapp <your number>)"]);
  return checks;
}
