#!/usr/bin/env node
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { computeDepthPercent, createDepthTracker, createAttentionTracker, classifyOutboundLink } = require("../assets/js/umami-reading-depth.js");

assert.equal(computeDepthPercent(0, 800, 0, 0), 0);
assert.equal(computeDepthPercent(0, 800, 100, 2000), 35);
assert.equal(computeDepthPercent(1500, 800, 100, 2000), 100);
assert.equal(computeDepthPercent(0, 500, 600, 2000), 0);

const events = [];
const update = createDepthTracker((depth) => events.push(depth));
assert.deepEqual(update(10), []);
assert.deepEqual(update(30), [25]);
assert.deepEqual(update(30), []);
assert.deepEqual(update(80), [50, 75]);
assert.deepEqual(update(100), [100]);
assert.deepEqual(update(100), []);
assert.deepEqual(events, [25, 50, 75, 100]);

const timeEvents = [];
const attention = createAttentionTracker((seconds) => timeEvents.push(seconds));
assert.deepEqual(attention.tick(20, true), []);
assert.deepEqual(attention.tick(60, false), [], "Hidden tab does not accumulate active reading time");
assert.equal(attention.elapsed(), 20);
assert.deepEqual(attention.tick(15, true), [30]);
assert.deepEqual(attention.tick(30, true), [60]);
assert.deepEqual(attention.tick(250, true), [180, 300]);
assert.equal(attention.done(), true);
assert.deepEqual(timeEvents, [30, 60, 180, 300]);

assert.equal(classifyOutboundLink("/blog/", "https://andrey.risukh.in"), null);
assert.equal(classifyOutboundLink("https://andrey.risukh.in/music/", "https://andrey.risukh.in"), null);
assert.equal(classifyOutboundLink("mailto:test@example.com", "https://andrey.risukh.in"), null);
assert.equal(classifyOutboundLink("#section", "https://andrey.risukh.in"), null);
assert.deepEqual(classifyOutboundLink("https://github.com/andreyrisukhin?tab=repos", "https://andrey.risukh.in"), {
  host: "github.com",
  target: "https://github.com/andreyrisukhin",
});

const builtPost = path.resolve(__dirname, "../_site/blog/2026/writing-rocket-boy/index.html");
if (fs.existsSync(builtPost)) {
  const html = fs.readFileSync(builtPost, "utf8");
  const config = fs.readFileSync(path.resolve(__dirname, "../_config.yml"), "utf8");
  const enabled = /^enable_umami_analytics:\s*true\b/m.test(config);
  const hasId = /^umami_website_id:\s*[^\s#]+/m.test(config);
  if (enabled && hasId) {
    assert.match(html, /data-website-id=/, "Enabled Umami emits website ID");
    assert.match(html, /data-do-not-track="true"/, "Umami honors Do Not Track");
    assert.match(html, /umami-reading-depth\.js/, "Posts include reading depth and engagement tracker");
  } else {
    assert.doesNotMatch(html, /cloud\.umami\.is\/script\.js/, "Disabled or unconfigured Umami emits no script");
    assert.doesNotMatch(html, /umami-reading-depth\.js/, "Disabled or unconfigured Umami emits no depth script");
  }
}

console.log("Umami reading-depth, active-time, and outbound-link tests passed.");
