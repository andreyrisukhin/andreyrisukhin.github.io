#!/usr/bin/env node
// Browser QA + resource-waterfall instrumentation for instant-UX music, lazy search,
// sheet-music loading, and fireplace discoverability.
//
// Usage:
//   node _scripts/instant-ux-browser-check.mjs [--site _site] [--url BASE_URL] [--shots DIR] [--waterfall]
//
// Serves _site on an ephemeral loopback port unless --url is given, opens an isolated
// agent-browser session, asserts every flow with zero console errors, and optionally
// prints a per-route resource waterfall and captures 1440x900 + 390x844 screenshots.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const args = process.argv.slice(2);
const opt = (name, fallback = "") => {
  const i = args.indexOf(name);
  if (i === -1) return fallback;
  return args.splice(i, 2)[1] ?? fallback;
};
const flag = (name) => {
  const i = args.indexOf(name);
  if (i === -1) return false;
  args.splice(i, 1);
  return true;
};

const site = resolve(opt("--site", "_site"));
const explicitUrl = opt("--url", "");
const shotsDir = opt("--shots", "");
const showWaterfall = flag("--waterfall");

const MIME = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".xml": "application/xml",
  ".musicxml": "application/xml",
  ".mxl": "application/octet-stream",
  ".mp3": "audio/mpeg",
};

let server = null;
let base = explicitUrl.replace(/\/$/, "");

if (!base) {
  if (!existsSync(join(site, "index.html"))) {
    console.error(`No built site at ${site}. Run the production Jekyll build first.`);
    process.exit(2);
  }
  server = createServer((req, res) => {
    const pathname = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname));
    let file = join(site, pathname);
    if (!file.startsWith(site)) return res.writeHead(403).end();
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    if (!existsSync(file)) return res.writeHead(404).end();
    res.writeHead(200, { "content-type": MIME[extname(file)] || "application/octet-stream" });
    res.end(readFileSync(file));
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  base = `http://127.0.0.1:${server.address().port}`;
}

if (shotsDir) mkdirSync(shotsDir, { recursive: true });

const session = `instant-ux-${process.pid}`;
const ab = async (...cmd) => {
  const { stdout } = await execFileAsync("agent-browser", ["--session", session, ...cmd], {
    encoding: "utf8",
    timeout: 60000,
  });
  return stdout.trim();
};
const evalJson = async (expr) => JSON.parse(JSON.parse(await ab("eval", `JSON.stringify(${expr})`)));

async function dumpWaterfall(route) {
  const resources = await evalJson(
    `performance.getEntriesByType("resource").map((r) => ({
      url: r.name.replace(location.origin, ""),
      kb: Math.round((r.decodedBodySize || r.transferSize || 0) / 1024),
      ms: Math.round(r.duration),
      end: Math.round(r.responseEnd),
      init: r.initiatorType
    })).sort((a, b) => b.kb - a.kb)`
  );
  const external = resources.filter((r) => r.url.startsWith("http"));
  const totalKb = resources.reduce((sum, r) => sum + r.kb, 0);
  console.log(`[waterfall] ${route}: ${resources.length} requests (${external.length} external), ${totalKb} KB`);
  if (showWaterfall) {
    for (const r of resources.slice(0, 12)) {
      console.log(`  ${String(r.kb).padStart(4)}KB  ${String(r.ms).padStart(4)}ms (end ${String(r.end).padStart(4)}ms)  [${r.init}] ${r.url}`);
    }
    if (external.length) {
      console.log(`  External: ${external.map((r) => `${r.url} (${r.ms}ms)`).join(", ")}`);
    }
  }
  return { count: resources.length, external, totalKb };
}

try {
  await ab("set", "viewport", "1440", "900");

  // 1. Home: tools nav, Bayan notebook quick links, lazy Cmd/Ctrl+K search
  await ab("open", `${base}/`);
  await ab("wait", "800");
  if (shotsDir) {
    await ab("screenshot", join(shotsDir, "home-1440.png"));
    await ab("screenshot", "--full", join(shotsDir, "home-full-1440.png"));
  }
  const home = await evalJson(`({
    toolsNav: document.querySelector("#navbarDropdown-tools")?.textContent?.trim(),
    featured: [...document.querySelectorAll(".home-work-feature__title")].map((a) => a.textContent.trim()),
    groups: [...document.querySelectorAll(".home-work-group__title")].map((h) => h.textContent.trim()),
    musicLinks: [...document.querySelectorAll(".home-work-feature:first-child .home-work__quick a")].map((a) => [a.textContent.trim(), a.getAttribute("href")]),
    ninjaBefore: Boolean(customElements.get("ninja-keys"))
  })`);
  assert.equal(home.toolsNav, "tools", "Navbar dropdown is labeled tools");
  assert.deepEqual(home.featured, ["Music", "LEGO"], "Music and LEGO are the two featured directions");
  assert.deepEqual(home.groups, ["Visual & color", "Quiet & daily"], "Other tools are grouped into two focused rows");
  assert.deepEqual(
    home.musicLinks,
    [
      ["Play a chord", "/music/#chord"],
      ["Sheet music", "/music/sheet/"],
      ["Workbench", "/music/workbench/"],
      ["Bayan simulator", "/music/bayan-simulator/"],
    ],
    "Music feature exposes direct tool links"
  );
  assert.equal(home.ninjaBefore, false, "ninja-keys is not eagerly loaded before search opens");

  await ab("click", "#search-toggle");
  await ab("wait", "1500");
  const search = await evalJson(`(() => {
    const el = document.querySelector("ninja-keys");
    const data = (el && el.data) || [];
    return {
      defined: Boolean(customElements.get("ninja-keys")),
      count: data.length,
      titles: data.map((d) => d.title || "")
    };
  })()`);
  assert.equal(search.defined, true, "ninja-keys registers on demand");
  assert.ok(search.count > 20, "search index loads entries on demand");
  for (const expected of ["Play a chord", "Sheet music", "fireplace"]) {
    assert.ok(
      search.titles.some((t) => t.toLowerCase().includes(expected.toLowerCase())),
      `search index contains ${expected}`
    );
  }

  // 2. Music hub: Sheets first + instant chord lookup
  await ab("open", `${base}/music/`);
  await ab("wait", "1000");
  if (shotsDir) await ab("screenshot", join(shotsDir, "music-1440.png"));
  const musicInit = await evalJson(`({
    sections: [...document.querySelectorAll(".music-hub-section h2")].map((h) => h.textContent.trim()),
    name: document.querySelector("#quick-chord-name")?.textContent?.trim(),
    pills: [...document.querySelectorAll("#quick-chord-buttons button")].map((b) => b.textContent.trim()),
    selectedKeys: document.querySelectorAll("#quick-chord-keyboard .bayan-key.is-selected").length,
    rootKeys: document.querySelectorAll("#quick-chord-keyboard .bayan-key.is-root").length
  })`);
  assert.deepEqual(musicInit.sections, ["Sheets", "Harmony", "Practice", "References"], "Sheets is first on /music/");
  assert.equal(musicInit.name, "Am7");
  assert.deepEqual(musicInit.pills, ["A bass", "C major"]);
  assert.equal(musicInit.selectedKeys, 4);
  assert.equal(musicInit.rootKeys, 1);

  await ab("click", ".music-quick-chord__chip[data-chord='Dm/F']");
  await ab("wait", "250");
  const dmf = await evalJson(`({
    input: document.querySelector("#quick-chord-input")?.value,
    name: document.querySelector("#quick-chord-name")?.textContent?.trim(),
    pills: [...document.querySelectorAll("#quick-chord-buttons button")].map((b) => b.textContent.trim()),
    wbHref: document.querySelector("#quick-chord-workbench")?.getAttribute("href"),
    selectedKeys: document.querySelectorAll("#quick-chord-keyboard .bayan-key.is-selected").length
  })`);
  assert.equal(dmf.input, "Dm/F");
  assert.equal(dmf.name, "Dm/F");
  assert.deepEqual(dmf.pills, ["F bass", "D minor"]);
  assert.equal(dmf.wbHref, "/music/workbench/?chords=Dm%2FF");
  assert.equal(dmf.selectedKeys, 3);

  await ab("click", ".music-quick-chord__chip[data-chord='C E G']");
  await ab("wait", "250");
  const ceg = await evalJson(`({
    name: document.querySelector("#quick-chord-name")?.textContent?.trim(),
    pills: [...document.querySelectorAll("#quick-chord-buttons button")].map((b) => b.textContent.trim())
  })`);
  assert.equal(ceg.name, "C");
  assert.deepEqual(ceg.pills, ["C bass", "C major"]);

  await ab("click", "#quick-chord-hear");
  await ab("wait", "250");

  // 3. Sheet music: fast score render without eager soundfont or dev-annotator
  await ab("open", `${base}/music/sheet/senorita/`);
  await ab("wait", "1500");
  if (shotsDir) await ab("screenshot", join(shotsDir, "sheet-senorita-1440.png"));
  const sheet = await evalJson(`({
    hasSvg: Boolean(document.querySelector("#osmd-container svg")),
    hasOsmd: typeof window.opensheetmusicdisplay !== "undefined",
    hasSoundfontEager: typeof window.Soundfont !== "undefined",
    hasDevAnnotator: Boolean(document.querySelector('link[href*="dev-annotator"]'))
  })`);
  assert.equal(sheet.hasSvg, true, "Sheet music SVG renders");
  assert.equal(sheet.hasOsmd, true, "OSMD loads");
  assert.equal(sheet.hasSoundfontEager, false, "soundfont-player is lazy-loaded");
  assert.equal(sheet.hasDevAnnotator, false, "dev-annotator is not eagerly loaded in production");
  const wf = await dumpWaterfall("/music/sheet/senorita/");
  const allowedHosts = new Set(["fonts.googleapis.com", "fonts.gstatic.com", "stats.risukh.in"]);
  const unexpectedExternal = wf.external.filter((r) => !allowedHosts.has(new URL(r.url).hostname));
  assert.deepEqual(unexpectedExternal, [], "No unexpected third-party CDN requests on sheet page");

  if (showWaterfall) {
    await ab("open", `${base}/music/sheet/we-will-all-go-together/`);
    await ab("wait", "1800");
    await dumpWaterfall("/music/sheet/we-will-all-go-together/");
  }

  // 4. Workbench screenshot
  if (shotsDir) {
    await ab("open", `${base}/music/workbench/`);
    await ab("wait", "1000");
    await ab("screenshot", join(shotsDir, "workbench-1440.png"));
  }

  // 5. Fireplace: interactive object guide + spotlight label
  await ab("open", `${base}/fireplace/`);
  await ab("wait", "1200");
  if (shotsDir) await ab("screenshot", join(shotsDir, "fireplace-1440.png"));
  await ab("click", ".hearth-guide button[data-hearth-spot='matches']");
  await ab("wait", "300");
  const fp = await evalJson(`({
    label: document.querySelector("#hearth-label")?.textContent?.trim(),
    labelVisible: !document.querySelector("#hearth-label")?.hidden,
    status: document.querySelector("#hearth-status")?.textContent?.trim(),
    guideCount: document.querySelectorAll(".hearth-guide button[data-hearth-spot]").length
  })`);
  assert.equal(fp.guideCount, 5, "All five interactive objects appear in fireplace guide");
  assert.equal(fp.labelVisible, true, "Fireplace spotlight badge appears");
  assert.match(fp.label, /Matches/i);
  assert.match(fp.status, /Matchbox/i);
  if (shotsDir) await ab("screenshot", join(shotsDir, "fireplace-spotlight-1440.png"));

  // 6. Optional mobile screenshots
  if (shotsDir) {
    await ab("set", "viewport", "390", "844");
    for (const [route, file] of [
      ["/", "home-390.png"],
      ["/music/", "music-390.png"],
      ["/music/workbench/", "workbench-390.png"],
      ["/fireplace/", "fireplace-390.png"],
    ]) {
      await ab("open", `${base}${route}`);
      await ab("wait", "1000");
      await ab("screenshot", join(shotsDir, file));
    }
  }

  const errors = await ab("errors");
  assert.equal(errors, "", `Unexpected browser errors: ${errors}`);
  console.log(
    "instant-ux browser checks passed: tools nav, lazy search, instant chord lookup, sheet lazy assets, fireplace guide, 0 console errors."
  );
} finally {
  try {
    await ab("close");
  } catch {}
  server?.close();
}
