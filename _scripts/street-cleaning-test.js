#!/usr/bin/env node
"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const M = require(path.join(root, "assets/js/map/street-cleaning-model.js"));
const dataPath = path.join(root, "assets/data/sf-street-cleaning.json");
const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));

// 1. Timezone & DST wall-clock conversion
{
  const pstMs = M.sfWallTimeToEpochMs(2026, 12, 3, 9, 0);
  assert.equal(pstMs, Date.UTC(2026, 11, 3, 17, 0));
  const pstParts = M.getSfParts(new Date(pstMs));
  assert.equal(pstParts.year, 2026);
  assert.equal(pstParts.month, 12);
  assert.equal(pstParts.day, 3);
  assert.equal(pstParts.hour, 9);
  assert.equal(pstParts.weekday, "Thu");

  const pdtMs = M.sfWallTimeToEpochMs(2026, 7, 8, 8, 0);
  assert.equal(pdtMs, Date.UTC(2026, 6, 8, 15, 0));
  const pdtParts = M.getSfParts(new Date(pdtMs));
  assert.equal(pdtParts.hour, 8);
  assert.equal(pdtParts.weekday, "Wed");
}

// 2. Active & upcoming next-sweep calculation (including week-of-month)
{
  const rules = [{ d: "Mon", f: 9, t: 11, w: "11111", h: 0 }];
  const activeNow = new Date(Date.UTC(2026, 11, 7, 17, 30)); // Mon 09:30 PST
  const resActive = M.getNextSweep(rules, activeNow);
  assert.equal(resActive.state, "active");
  assert.equal(resActive.msUntilEnd, 90 * 60 * 1000);
  assert.equal(M.isSafeForWindow(rules, activeNow, 24).safe, false);

  const sunNoon = new Date(Date.UTC(2026, 11, 6, 20, 0)); // Sun 12:00 PST
  const resUp = M.getNextSweep(rules, sunNoon);
  assert.equal(resUp.state, "upcoming");
  assert.equal(resUp.msUntilStart, 21 * 3600 * 1000);
  assert.equal(M.isSafeForWindow(rules, sunNoon, 24).safe, false);
  assert.equal(M.isSafeForWindow(rules, sunNoon, 12).safe, true);

  // 2nd & 4th Thursday only ("01010"): on 1st Thu Dec 3, next sweep is 2nd Thu Dec 10
  const biweekly = [{ d: "Thu", f: 8, t: 10, w: "01010", h: 0 }];
  const firstThuEarly = new Date(Date.UTC(2026, 11, 3, 15, 0));
  assert.equal(M.sweepsOnSfDate(biweekly, firstThuEarly), false);
  const nextBi = M.getNextSweep(biweekly, firstThuEarly);
  assert.equal(nextBi.state, "upcoming");
  assert.equal(nextBi.cal.day, 10);
  assert.equal(nextBi.cal.month, 12);
}

// 3. Formatting helpers
{
  assert.equal(M.formatTimeRange(9, 11), "9\u201311 AM");
  assert.equal(M.formatTimeRange(12, 14), "12\u20132 PM");
  assert.equal(M.formatTimeRange(11, 13), "11 AM\u20131 PM");
  assert.equal(M.formatTimeRange(0, 2), "12\u20132 AM");
  assert.equal(M.formatWeekMask("11111"), "");
  assert.equal(M.formatWeekMask("10100"), "1st & 3rd");
  assert.equal(M.formatWeekMask("01010"), "2nd & 4th");
  assert.equal(M.formatWeekMask("10101"), "1st, 3rd & 5th");

  const multiRules = [
    { d: "Mon", f: 2, t: 6, w: "11111", h: 0 },
    { d: "Wed", f: 2, t: 6, w: "11111", h: 0 },
    { d: "Fri", f: 2, t: 6, w: "11111", h: 0 },
  ];
  assert.equal(M.formatCompactSchedule(multiRules), "Mon, Wed, Fri 2\u20136 AM");
  assert.equal(M.getSideCategory(multiRules), "Multi");
  assert.equal(M.matchesDayFilter(multiRules, "Wed"), true);
  assert.equal(M.matchesDayFilter(multiRules, "Tue"), false);
}

// 4. Curb-side geometry offset math (westbound street: L=South, R=North)
{
  const westbound = [
    [37.7734, -122.424],
    [37.7734, -122.426],
  ];
  const leftSide = M.offsetPolyline(westbound, "L", 5, 6);
  const rightSide = M.offsetPolyline(westbound, "R", 5, 6);
  assert.equal(leftSide.length, 2);
  assert.equal(rightSide.length, 2);
  assert.ok(leftSide[0][0] < 37.7734, "Left of westbound street should shift South");
  assert.ok(rightSide[0][0] > 37.7734, "Right of westbound street should shift North");
  assert.ok(leftSide[0][1] < -122.424 && leftSide[1][1] > -122.426, "Ends should trim inward");
}

// 5. Dataset integrity & neighborhood coverage
{
  assert.ok(data.blocks.length >= 400, "Expected comprehensive neighborhood coverage");
  const corridors = new Set(data.blocks.map((b) => b.s));
  for (const required of [
    "Rose St",
    "Page St",
    "Haight St",
    "Lily St",
    "Oak St",
    "Fell St",
    "Hayes St",
    "Octavia St",
    "Laguna St",
    "Gough St",
    "Buchanan St",
    "Market St",
  ]) {
    assert.ok(corridors.has(required), `Missing expected corridor: ${required}`);
  }
  for (const blk of data.blocks) {
    assert.ok(blk.c.length >= 2, `Block ${blk.id} missing geometry`);
    assert.ok(blk.sides.length >= 1, `Block ${blk.id} missing sides`);
    for (const side of blk.sides) {
      assert.ok(side.rl === "L" || side.rl === "R");
      assert.ok(typeof side.b === "string" && side.b.length > 0, `Missing cardinal side on ${blk.id}`);
      assert.ok(side.r.length >= 1);
    }
  }
  // Default center stays neighborhood-level near the bounding-box center
  const [south, west, north, east] = data.meta.bounds;
  const [cLat, cLng] = data.meta.defaultCenter;
  assert.ok(Math.abs(cLat - (south + north) / 2) < 0.003);
  assert.ok(Math.abs(cLng - (west + east) / 2) < 0.003);
}

// 6. Street-label formatting, corridor chaining, and collision geometry
{
  assert.equal(M.formatStreetLabel("09th St"), "9th St");
  assert.equal(M.formatStreetLabel("Octavia St, Frontage East"), "Octavia St");
  assert.equal(M.formatStreetLabel("Octavia St, Frontage West"), "Octavia St");
  assert.equal(M.formatStreetLabel("Fell St"), "Fell St");

  const corridors = M.buildStreetCorridors(data.blocks);
  assert.ok(corridors.length > 0 && corridors.length < data.blocks.length, "Blocks should stitch into fewer corridors");
  const laguna = corridors.filter((c) => c.name === "Laguna St");
  assert.ok(laguna.length >= 1, "Laguna St corridor should exist");
  assert.ok(laguna[0].lengthMeters > 400, "Laguna St blocks should chain across alley splits");
  assert.equal(
    corridors.some((c) => /Frontage/i.test(c.name)),
    false,
    "Frontage labels should normalize cleanly"
  );

  assert.ok(M.normalizeUprightAngle(Math.PI) <= Math.PI / 2 && M.normalizeUprightAngle(Math.PI) > -Math.PI / 2);
  assert.ok(Math.abs(M.normalizeUprightAngle(-Math.PI)) < 1e-9);

  const boxA = { cx: 100, cy: 100, halfW: 30, halfH: 8, cos: 1, sin: 0 };
  const boxB = { cx: 150, cy: 100, halfW: 30, halfH: 8, cos: 1, sin: 0 };
  const boxC = { cx: 200, cy: 100, halfW: 30, halfH: 8, cos: 1, sin: 0 };
  assert.equal(M.orientedBoxesOverlap(boxA, boxB), true);
  assert.equal(M.orientedBoxesOverlap(boxA, boxC), false);

  const samples = M.samplePolylineLabels(
    [
      { x: 0, y: 100 },
      { x: 500, y: 100 },
    ],
    { minX: 20, maxX: 480, minY: 20, maxY: 480, labelWidth: 50, intervalPx: 200, minVisibleLenPx: 30 }
  );
  assert.ok(samples.length >= 2, "Long visible corridor should yield spaced label placements");
  assert.ok(Math.abs(samples[0].angle) < 1e-6, "Horizontal street should have 0-radian upright angle");
}

console.log("street-cleaning-test: all assertions passed");
