#!/usr/bin/env node
// Fast batch JS minifier for _site/assets/js using esbuild (~60ms vs ~45s for jekyll-terser).
import { readdirSync, statSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { createRequire } from "node:module";

const dest = resolve(process.argv[2] || "_site");
const jsRoot = join(dest, "assets", "js");
if (!existsSync(jsRoot)) process.exit(0);

const require = createRequire(import.meta.url);
let esbuild;
try {
  esbuild = require("esbuild");
} catch {
  // Fallback when invoked from a worktree without node_modules yet
  console.log("skipped (esbuild not installed)");
  process.exit(0);
}

const SKIP_DIRS = new Set(["search", "distillpub", "vendor"]);
const files = [];

function walk(dir, depth = 0) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (depth === 0 && SKIP_DIRS.has(entry.name)) continue;
      walk(join(dir, entry.name), depth + 1);
    } else if (entry.isFile()) {
      const name = entry.name;
      if (!name.endsWith(".js")) continue;
      if (name.endsWith(".min.js") || name.endsWith("-min.js")) continue;
      const full = join(dir, name);
      if (statSync(full).size > 0) files.push(full);
    }
  }
}

walk(jsRoot);
if (files.length === 0) process.exit(0);

const t0 = performance.now();
await esbuild.build({
  entryPoints: files,
  outdir: jsRoot,
  outbase: jsRoot,
  allowOverwrite: true,
  minify: true,
  drop: ["console"],
  logLevel: "warning",
});
const ms = (performance.now() - t0).toFixed(0);
console.log(`minified ${files.length} JS files in ${ms}ms`);
