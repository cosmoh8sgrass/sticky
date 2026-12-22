import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Store } from "../src/store.ts";

const root = fs.mkdtempSync(path.join(os.tmpdir(), "sticky-test-"));
process.on("exit", () => fs.rmSync(root, { recursive: true, force: true }));

export const tempStore = () => new Store(fs.mkdtempSync(path.join(root, "store-")));
