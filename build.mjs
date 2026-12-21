// Compiles the plugin into dist/index.js. OpenClaw runs TypeScript only for a
// linked checkout; an installed plugin needs JavaScript, so the built file is
// kept in the repository and a test fails when it is out of date.
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

export const buildOptions = {
  absWorkingDir: fileURLToPath(new URL(".", import.meta.url)),
  entryPoints: ["index.ts"],
  outfile: "dist/index.js",
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node22",
  packages: "external",
  legalComments: "none",
  logLevel: "warning",
};

if (process.argv[1] === fileURLToPath(import.meta.url)) await build(buildOptions);
