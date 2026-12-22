// Asks a model through the signed-in `claude` command line, without tools, history or settings.
// Used where the question is what a model answers to one prompt, so no gateway has to run.
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// Started from inside a Claude Code session, the command line would join that session. The choice
// of login (CLAUDE_CONFIG_DIR) has to stay.
const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^CLAUDE(CODE$|_CODE_|_PID$|_AGENT_SDK_VERSION$)/.test(name)));

export function askClaude(model, system, input) {
  return new Promise((resolve, reject) => {
    const file = path.join(os.tmpdir(), `sticky-eval-${Math.random().toString(36).slice(2)}.txt`);
    fs.writeFileSync(file, system);
    // Empty arguments get lost on their way through the Windows shell unless they are quoted twice.
    const child = spawn("claude", ["-p", "--model", model, "--system-prompt-file", file, "--tools", '""', "--no-session-persistence", "--setting-sources", '""'], { env, shell: true, cwd: os.tmpdir() });
    let out = "";
    let err = "";
    child.stdout.on("data", (chunk) => (out += chunk));
    child.stderr.on("data", (chunk) => (err += chunk));
    child.on("close", (code) => {
      fs.rmSync(file, { force: true });
      if (code) reject(new Error((out || err).slice(0, 300)));
      else resolve(out);
    });
    child.stdin.end(input);
  });
}

/** Sticky's own store of the gateway under test: devices, ready answers and manual pages. */
export async function openStore() {
  const { Store } = await import("../src/store.ts");
  if (!process.env.OPENCLAW_HOME) {
    console.error("Set OPENCLAW_HOME to the home whose devices should be used.");
    process.exit(2);
  }
  return new Store(path.join(process.env.OPENCLAW_HOME, ".openclaw", "sticky"));
}
