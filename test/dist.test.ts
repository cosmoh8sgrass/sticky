import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { build } from "esbuild";
import { buildOptions } from "../build.mjs";

test("the compiled plugin in dist/ matches the source (run `npm run build`)", async () => {
  const fresh = await build({ ...buildOptions, write: false });
  const committed = fs.readFileSync(path.join(buildOptions.absWorkingDir, "dist", "index.js"), "utf8");
  assert.equal(committed.replace(/\r\n/g, "\n"), fresh.outputFiles[0].text.replace(/\r\n/g, "\n"));
});
