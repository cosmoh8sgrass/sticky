import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Store } from "./store.ts";

export const PLUGIN_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FILES = ["AGENTS.md", "SOUL.md", "IDENTITY.md"];
/** A first-run script would invite the helper to explore and rename itself. */
const NOT_FOR_THE_HELPER = ["BOOTSTRAP.md", "USER.md", "HEARTBEAT.md", "TOOLS.md"];

const hash = (text: string): string => crypto.createHash("sha256").update(text.replace(/\r\n/g, "\n")).digest("hex").slice(0, 16);
const shipped = (name: string): string => fs.readFileSync(path.join(PLUGIN_ROOT, "templates", "helper", name), "utf8");
const written = (workspace: string, name: string): string | undefined => {
  try {
    return fs.readFileSync(path.join(workspace, name), "utf8");
  } catch {
    return undefined;
  }
};

/** The rules the helper lives by: current, an older version that Sticky wrote itself, or changed by somebody. */
export function helperFiles(workspace: string, store: Store): { name: string; state: "current" | "outdated" | "changed" | "missing" }[] {
  const mine = store.read().helperFiles ?? {};
  return FILES.map((name) => {
    const now = written(workspace, name);
    if (now === undefined) return { name, state: "missing" as const };
    if (hash(now) === hash(shipped(name))) return { name, state: "current" as const };
    return { name, state: hash(now) === mine[name] ? ("outdated" as const) : ("changed" as const) };
  });
}

/**
 * After an update of the plugin the helper would go on with the old rules, some of which name tools
 * that are gone. Files that somebody has edited stay as they are, unless `all`, which setup asks for.
 */
export function writeHelperFiles(workspace: string, store: Store, all = false): string[] {
  const done = helperFiles(workspace, store).filter(({ state }) => state === "outdated" || (all && state !== "current")).map(({ name }) => name);
  if (done.length) fs.mkdirSync(workspace, { recursive: true });
  for (const name of done) fs.writeFileSync(path.join(workspace, name), shipped(name));
  if (all) for (const name of NOT_FOR_THE_HELPER) fs.rmSync(path.join(workspace, name), { force: true });
  const marks = Object.fromEntries(helperFiles(workspace, store).filter(({ state }) => state === "current").map(({ name }) => [name, hash(shipped(name))]));
  if (JSON.stringify({ ...store.read().helperFiles, ...marks }) !== JSON.stringify(store.read().helperFiles)) store.update((db) => void (db.helperFiles = { ...db.helperFiles, ...marks }));
  return done;
}
