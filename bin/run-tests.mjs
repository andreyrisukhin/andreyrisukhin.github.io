#!/usr/bin/env node
// Parallel runner for _scripts/*-test.js suites, split into unit (no _site/) and site (reads _site/) phases.
// Always runs 100% of matching test suites (no diff-based test skipping), scheduled longest-processing-time first.
import { spawn } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const scriptsDir = path.join(root, "_scripts");

let phase = "all";
let jobs = Math.max(1, os.availableParallelism());
const skips = new Set();

for (const arg of process.argv.slice(2)) {
  if (arg.startsWith("--phase=")) phase = arg.slice("--phase=".length);
  else if (arg.startsWith("--jobs=")) jobs = Math.max(1, Number(arg.slice("--jobs=".length)) || jobs);
  else if (arg.startsWith("--skip=")) skips.add(arg.slice("--skip=".length));
  else {
    console.error(`Unknown argument: ${arg}`);
    process.exit(2);
  }
}

if (!["all", "unit", "site"].includes(phase)) {
  console.error(`Invalid --phase=${phase}; expected all, unit, or site`);
  process.exit(2);
}

const allTests = readdirSync(scriptsDir)
  .filter((name) => name.endsWith("-test.js"))
  .sort()
  .map((name) => `_scripts/${name}`);

const selected = [];
for (const rel of allTests) {
  if (skips.has(rel)) {
    console.log(`  skip ${rel}`);
    continue;
  }
  const src = readFileSync(path.join(root, rel), "utf8");
  const needsSite = /\b_site\b/.test(src);
  if (phase === "unit" && needsSite) continue;
  if (phase === "site" && !needsSite) continue;
  selected.push(rel);
}

if (selected.length === 0) process.exit(0);

// Schedule heaviest suites first (LPT) so they overlap with the quick suites.
const WEIGHT = new Map([
  ["_scripts/fireplace-test.js", 100],
  ["_scripts/chess-endgames-test.js", 20],
  ["_scripts/progression-prototype-test.js", 10],
]);
selected.sort((a, b) => (WEIGHT.get(b) || 1) - (WEIGHT.get(a) || 1) || a.localeCompare(b));

const hasFireplace = selected.includes("_scripts/fireplace-test.js");
const others = selected.filter((t) => t !== "_scripts/fireplace-test.js");

function runOne(rel, extraEnv = {}) {
  return new Promise((resolve) => {
    const t0 = performance.now();
    const child = spawn(process.execPath, [path.join(root, rel)], {
      cwd: root,
      env: { ...process.env, ...extraEnv },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let output = "";
    child.stdout.on("data", (chunk) => {
      output += chunk;
    });
    child.stderr.on("data", (chunk) => {
      output += chunk;
    });
    child.on("close", (code, signal) => {
      const ms = Math.round(performance.now() - t0);
      const ok = code === 0;
      if (ok) {
        console.log(`  ok   ${rel} (${ms}ms)`);
      } else {
        console.log(`  FAIL ${rel} (${ms}ms, exit=${code ?? signal})`);
        const lines = output.trimEnd().split("\n").slice(-20);
        for (const line of lines) console.log(`       ${line}`);
      }
      resolve({ rel, ok, ms });
    });
  });
}

const failures = [];
const tasks = [];

if (hasFireplace) {
  const fpWorkers = others.length > 0 && jobs > 2 ? jobs - 1 : jobs;
  tasks.push(
    runOne("_scripts/fireplace-test.js", { TEST_WORKERS: String(fpWorkers) }).then((r) => {
      if (!r.ok) failures.push(r.rel);
    })
  );
}

const otherConcurrency = Math.max(1, hasFireplace && jobs > 2 ? Math.min(2, others.length) : Math.min(jobs, others.length));
let next = 0;
for (let w = 0; w < otherConcurrency; w++) {
  tasks.push(
    (async () => {
      while (next < others.length) {
        const rel = others[next++];
        const r = await runOne(rel);
        if (!r.ok) failures.push(r.rel);
      }
    })()
  );
}

const tStart = performance.now();
await Promise.all(tasks);
const totalSec = ((performance.now() - tStart) / 1000).toFixed(2);
if (failures.length > 0) {
  console.error(`${failures.length} test suite(s) failed in ${totalSec}s: ${failures.join(", ")}`);
  process.exit(1);
}
console.log(`All ${selected.length} ${phase} test suite(s) passed in ${totalSec}s`);
