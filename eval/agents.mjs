// Creates the comparison agents the evaluation needs, next to (not inside) Sticky:
//   baseline      the same model and manner as the helper, with no manual and no tools
//   baseline-web  the same, plus web search and fetch: "just ask a chatbot that can search"
//   judge         grades answers against the manual quote, no tools
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { openclaw } from "./lib.mjs";

const stateDir = path.join(process.env.OPENCLAW_HOME ?? os.homedir(), ".openclaw");

const MANNER = `# How you work

You are a patient tech helper for a family. People who are not technical ask you about devices at home.

- Reply in the language the person used.
- Keep it short. This is a phone screen. No headings, no tables, no jargon.
- One step per message. End with one easy question, then wait.
- Say exactly what to look for: the colour, where it is, the words printed on the button.
- If you are not sure what an error code or a light means on this exact model, say so. Do not guess.
- Send one message per turn. Do not narrate what you are doing.
`;

const AGENTS = {
  baseline: `${MANNER}\nYou have no manual and no tools. Answer from what you know.\n`,
  "baseline-web": `${MANNER}\nYou may search the web and open pages to check the manufacturer's manual before you answer.\n`,
  judge: `# How you work\n\nYou grade answers to questions about household devices against the device's official manual. You are strict, fair and brief. You output only the JSON you are asked for.\n`,
};

const STICKY_TOOLS = [
  "sticky_manual_search", "sticky_case", "sticky_escalate", "sticky_remember_name", "sticky_adopt", "sticky_manual_attach", "sticky_manual_read",
  "sticky_profile_set", "sticky_note", "sticky_overview", "sticky_maintenance_done", "sticky_followup", "sticky_remind", "sticky_relay",
];
const GROUPS = ["group:runtime", "group:fs", "group:web", "group:messaging", "group:sessions", "group:automation", "group:nodes", "group:media", "group:ui"];

const listed = await openclaw(["agents", "list", "--json"]);
for (const [id, instructions] of Object.entries(AGENTS)) {
  const workspace = path.join(stateDir, `workspace-${id}`);
  if (!new RegExp(`"id"\\s*:\\s*"${id}"`).test(listed.out)) {
    const added = await openclaw(["agents", "add", id, "--workspace", workspace, "--non-interactive", "--json"]);
    console.log(added.ok ? `created agent ${id}` : `could not create ${id}: ${added.out.slice(0, 300)}`);
  } else console.log(`agent ${id} already exists`);
  fs.mkdirSync(workspace, { recursive: true });
  fs.writeFileSync(path.join(workspace, "AGENTS.md"), instructions);
  for (const name of ["BOOTSTRAP.md", "USER.md", "HEARTBEAT.md", "TOOLS.md", "SOUL.md", "IDENTITY.md"]) fs.rmSync(path.join(workspace, name), { force: true });
}

const closed = { skills: [], tools: { deny: [...GROUPS, ...STICKY_TOOLS], elevated: { enabled: false } } };
const patch = {
  agents: {
    entries: {
      baseline: closed,
      judge: closed,
      "baseline-web": { skills: [], tools: { deny: [...GROUPS.filter((group) => group !== "group:web"), ...STICKY_TOOLS], elevated: { enabled: false } } },
    },
  },
  plugins: { entries: { anthropic: { config: { managedNativeTools: { agents: { baseline: [], judge: [], "baseline-web": ["WebSearch"] } } } } } },
};
const applied = await openclaw(["config", "patch", "--stdin"], JSON.stringify(patch));
console.log(applied.ok || /saved but deferred/i.test(applied.out) ? "config patched" : `config patch failed: ${applied.out.slice(0, 400)}`);
