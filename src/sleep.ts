/** Whether this computer goes to sleep by itself. Sticky is silent while it does, and nobody would look there first. */
import { spawnSync } from "node:child_process";

/** Minutes without use on mains power until it sleeps. 0 is never. Undefined when it cannot be told. */
export function sleepsAfter(platform: string = process.platform, run = (command: string, args: string[]): string => spawnSync(command, args, { encoding: "utf8", timeout: 5000, windowsHide: true }).stdout ?? ""): number | undefined {
  if (platform === "win32") {
    // The words are in the language of Windows. The last two numbers are always mains power and battery.
    const values = run("powercfg", ["/query", "SCHEME_CURRENT", "SUB_SLEEP", "STANDBYIDLE"]).match(/0x[0-9a-f]{8}\b/gi) ?? [];
    return values.length >= 2 ? Math.round(Number(values.at(-2)) / 60) : undefined;
  }
  if (platform === "darwin") {
    const mains = /AC Power:([^]*?)(?:\n\S|$)/.exec(run("pmset", ["-g", "custom"]))?.[1];
    const found = /^\s*sleep\s+(\d+)/m.exec(mains ?? "");
    return found ? Number(found[1]) : undefined;
  }
  return undefined;
}

export const STAY_AWAKE: Record<string, string> = { win32: "powercfg /change standby-timeout-ac 0", darwin: "sudo pmset -c sleep 0" };
