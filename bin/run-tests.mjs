#!/usr/bin/env node
// Parallel runner for _scripts/*-test.js suites, split into unit (no _site/) and site (reads _site/) phases.
import { execFileSync, spawn } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const scriptsDir = path.join(root, "_scripts");

let phase = "all";
let jobs = Math.max(1, os.availableParallelism());
let changedFrom = null;
const skips = new Set();

for (const arg of process.argv.slice(2)) {
  if (arg.startsWith("--phase=")) phase = arg.slice("--phase=".length);
  else if (arg.startsWith("--jobs=")) jobs = Math.max(1, Number(arg.slice("--jobs=".length)) || jobs);
  else if (arg.startsWith("--skip=")) skips.add(arg.slice("--skip=".length));
  else if (arg.startsWith("--changed-from=")) changedFrom = arg.slice("--changed-from=".length);
  else {
    console.error(`Unknown argument: ${arg}`);
    process.exit(2);
  }
}

if (!["all", "unit", "site"].includes(phase)) {
  console.error(`Invalid --phase=${phase}; expected all, unit, or site`);
  process.exit(2);
}

// Run the full ~25s fireplace physics soak when fireplace/ditherer/runner files changed (or when forced/unknown);
// otherwise run the ~2s fireplace smoke subset while still running every other test suite in full.
const FIREPLACE_TRIGGER = /^(assets\/js\/(fireplace|ditherer)\/|_scripts\/fireplace-test\.js|bin\/run-tests\.mjs|.*fireplace.*)/;
function shouldSmokeFireplace() {
  if (process.env.RUN_ALL_TESTS === "1" || !changedFrom) return false;
  if (/^0+$/.test(changedFrom)) return false;
  try {
    const out = execFileSync("git", ["diff", "--name-only", `${changedFrom}..HEAD`], {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    const changed = out
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
    if (changed.length === 0) return false;
    return !changed.some((file) => FIREPLACE_TRIGGER.test(file));
  } catch {
    return false;
  }
}

const fireplaceSmoke = shouldSmokeFireplace();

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

// Schedule heaviest suites first so they overlap with the quick suites.
const WEIGHT = new Map([
  ["_scripts/fireplace-test.js", fireplaceSmoke ? 10 : 100],
  ["_scripts/chess-endgames-test.js", 20],
  ["_scripts/progression-prototype-test.js", 10],
]);
selected.sort((a, b) => (WEIGHT.get(b) || 1) - (WEIGHT.get(a) || 1) || a.localeCompare(b));

const hasFireplace = selected.includes("_scripts/fireplace-test.js");
const others = selected.filter((t) => t !== "_scripts/fireplace-test.js");

function runOne(rel, extraEnv = {}, extraArgs = []) {
  return new Promise((resolve) => {
    const t0 = performance.now();
    const child = spawn(process.execPath, [path.join(root, rel), ...extraArgs], {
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
      const label = extraArgs.length > 0 ? `${rel} ${extraArgs.join(" ")}` : rel;
      if (ok) {
        console.log(`  ok   ${label} (${ms}ms)`);
      } else {
        console.log(`  FAIL ${label} (${ms}ms, exit=${code ?? signal})`);
        const lines = output.trimEnd().split("\n").slice(-20);
        for (const line of lines) console.log(`       ${line}`);
      }
      resolve({ rel: label, ok, ms });
    });
  });
}

const failures = [];
const tasks = [];

if (hasFireplace) {
  if (fireplaceSmoke) {
    tasks.push(
      runOne("_scripts/fireplace-test.js", {}, ["--smoke"]).then((r) => {
        if (!r.ok) failures.push(r.rel);
      })
    );
  } else {
    // Leave a core or two for the quick tests so everything finishes while fireplace-test runs.
    const fpWorkers = others.length > 0 && jobs > 2 ? jobs - 1 : jobs;
    tasks.push(
      runOne("_scripts/fireplace-test.js", { TEST_WORKERS: String(fpWorkers) }).then((r) => {
        if (!r.ok) failures.push(r.rel);
      })
    );
  }
}

const otherConcurrency = Math.max(1, hasFireplace && !fireplaceSmoke && jobs > 2 ? Math.min(2, others.length) : Math.min(jobs, others.length));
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
