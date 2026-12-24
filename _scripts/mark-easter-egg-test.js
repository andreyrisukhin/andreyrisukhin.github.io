#!/usr/bin/env node
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
const root = path.resolve(__dirname, "..");
const M = require(path.join(root, "assets/js/mark-easter-egg.js"));
let count = 0;
function test(name, run) {
  run();
  count++;
}

test("rest state matches the dot mark markup", () => {
  const svg = fs.readFileSync(path.join(root, "_includes/dot-mark.liquid"), "utf8");
  const circles = [...svg.matchAll(/<circle cx="(\d+)" cy="(\d+)" r="([\d.]+)" fill="(\w+)"/g)];
  assert.equal(circles.length, M.REST.length);
  circles.forEach(([, cx, cy, r, fill], i) => {
    assert.deepEqual([M.REST[i].x, M.REST[i].y, M.REST[i].r], [+cx, +cy, +r]);
    assert.equal(M.REST[i].f, fill === "none" ? 0 : 1);
  });
});

test("combo lock is the sitewide default and ?mark=<name> previews legacy variants", () => {
  for (const p of ["/", "/publications/", "/music/", "/chess/endgames/", "/blog/", "/lego/", "/404.html"]) {
    assert.equal(M.pickVariant(p), "lock", p);
  }
  assert.equal(M.pickVariant("/music/", "orrery"), "orrery");
  assert.equal(M.pickVariant("/", "atom"), "atom");
  assert.equal(M.pickVariant("/music/", "nonsense"), "lock");
});

test("legacy route mapping still resolves section variants and stable posts", () => {
  const cases = {
    "/": "atom",
    "/publications/": "atom",
    "/projects/lego/": "lego",
    "/music/": "bayan",
    "/chess/endgames/": "hex",
    "/ditherer/": "dither",
    "/blog/": "orrery",
    "/fireplace/": "embers",
    "/terrarium/": "life",
    "/trails/zion-dry-river-walk/": "trail",
    "/books/": "pages",
    "/404.html": "lost",
  };
  for (const [p, name] of Object.entries(cases)) assert.equal(M.pickLegacyVariant(p), name, p);
  const post = "/blog/2026/time-at-perceptron-ai/";
  assert.equal(M.pickLegacyVariant(post), M.pickLegacyVariant(post));
  const picks = new Set(Array.from({ length: 40 }, (_, i) => M.pickLegacyVariant(`/blog/2026/post-${i}/`)));
  assert.ok(picks.size >= 5, `only ${picks.size} variants across 40 posts`);
});

function fakeGroup() {
  const el = () => ({
    attrs: {},
    setAttribute(k, v) {
      this.attrs[k] = v;
    },
    appendChild() {},
    ownerDocument: doc,
  });
  const doc = { createElementNS: () => el() };
  return el();
}

test("every variant returns seven finite dots and stays in bounds", () => {
  for (const [name, v] of Object.entries(M.VARIANTS)) {
    const ctx = v.setup ? v.setup(fakeGroup()) : null;
    for (let t = 0; t <= 8000; t += 17) {
      const s = v.frame(t, ctx);
      assert.equal(s.length, 7, name);
      for (const d of s) {
        for (const k of ["x", "y", "r", "f", "sw"]) assert.ok(Number.isFinite(d[k]), `${name} ${k} at ${t}`);
        assert.ok(d.f >= 0 && d.f <= 1, `${name} fill at ${t}`);
        assert.ok(d.x - d.r >= -2 && d.x + d.r <= 34 && d.y - d.r >= -2 && d.y + d.r <= 34, `${name} bounds at ${t}`);
      }
    }
  }
});

test("combo lock geometry pops only the three filled outer dots, avoids overlap, and returns to exact rest after two clicks", () => {
  const keySet = (states, fillVal) =>
    states
      .filter((d) => d.f === fillVal)
      .map((d) => `${Math.round(d.x)},${Math.round(d.y)}`)
      .sort();

  const popped = M.comboLockPose(0, 1);
  for (const idx of [0, 4, 5]) {
    const r0 = Math.hypot(M.REST[idx].x - 16, M.REST[idx].y - 16);
    const r1 = Math.hypot(popped[idx].x - 16, popped[idx].y - 16);
    assert.ok(Math.abs(r1 - (r0 + M.LOCK_POP)) < 1e-6, `filled dot ${idx} should pop out by LOCK_POP`);
  }
  for (const idx of [1, 2, 6]) {
    assert.ok(Math.abs(popped[idx].x - M.REST[idx].x) < 1e-6 && Math.abs(popped[idx].y - M.REST[idx].y) < 1e-6, `open dot ${idx} stays put on pop`);
  }

  // No two dots ever collide (visual diameter with stroke is 2 * (3.6 + 0.85) = 8.9).
  const stepMs = M.LOCK_TIMINGS.enter.out + M.LOCK_TIMINGS.enter.rotate + M.LOCK_TIMINGS.enter.in + 420;
  for (let t = 0; t <= stepMs * 2; t += 5) {
    const s = M.VARIANTS.lock.frame(t);
    for (let i = 0; i < s.length; i++) {
      for (let j = i + 1; j < s.length; j++) {
        const dist = Math.hypot(s[i].x - s[j].x, s[i].y - s[j].y);
        assert.ok(dist > 9.1, `dots ${i} and ${j} too close (${dist.toFixed(2)}) at t=${t}`);
      }
    }
  }

  const rotatedOnce = M.comboLockPose(1, 0);
  assert.deepEqual(keySet(rotatedOnce, 1), ["16,16", "21,25", "21,7", "6,16"].sort(), "first +60deg click moves filled outer dots onto open slots");
  const rotatedTwice = M.comboLockPose(2, 0);
  assert.deepEqual(keySet(rotatedTwice, 1), keySet(M.REST, 1), "second +60deg click restores exact resting filled positions");
  assert.deepEqual(keySet(rotatedTwice, 0), keySet(M.REST, 0), "second +60deg click restores exact resting open positions");
});

test("combo lock controller completes hover, ratchet click, leave within 260ms, and smooth interruptions", () => {
  const stepTo = (ctrl, from, to, dt = 8) => {
    let res;
    for (let t = from; t <= to; t += dt) res = ctrl.tick(t);
    return res;
  };

  // 1. Hover enters -> out -> rotate -> in -> settles at detent 1 (idle, not atRest).
  const c = M.createLockController();
  assert.equal(c.enter(0), true);
  c.tick(50);
  assert.equal(c.snapshot().phase, "out");
  c.tick(110);
  assert.equal(c.snapshot().phase, "rotate");
  c.tick(300);
  assert.equal(c.snapshot().phase, "in");
  const settled = stepTo(c, 308, 450);
  assert.equal(settled.running, false);
  assert.equal(settled.atRest, false);
  assert.equal(c.snapshot().detent, 1);

  // 2. Leave from detent 1 completes within 260ms and returns cleanly to rest.
  assert.equal(c.leave(500), true);
  const left = stepTo(c, 508, 500 + 268);
  assert.equal(left.running, false);
  assert.equal(left.atRest, true);
  assert.equal(c.snapshot().detent, 0);

  // 3. Hover + press ratchet advances to detent 2 (resting visual state); leave does no extra spin.
  c.enter(1000);
  stepTo(c, 1008, 1450);
  assert.equal(c.snapshot().detent, 1);
  assert.equal(c.ratchet(1500), true);
  const ratcheted = stepTo(c, 1508, 1850);
  assert.equal(ratcheted.running, false);
  assert.equal(ratcheted.atRest, true);
  assert.equal(c.snapshot().detent, 2);
  assert.equal(c.leave(1900), false);
  assert.equal(c.snapshot().detent, 0);

  // 4. Early leave during Phase 1 (out) retracts straight back without rotating.
  c.enter(2000);
  c.tick(45);
  assert.equal(c.snapshot().phase, "out");
  c.leave(50 + 2000);
  assert.equal(c.snapshot().phase, "in");
  const retracted = stepTo(c, 2058, 2250);
  assert.equal(retracted.running, false);
  assert.equal(retracted.atRest, true);
  assert.equal(c.snapshot().angle, 0);

  // 5. Re-hover mid-leave smoothly redirects to odd detent with no position jump.
  c.enter(3000);
  stepTo(c, 3008, 3450);
  c.leave(3500);
  const beforeReenter = c.tick(3600);
  c.enter(3600);
  const afterReenter = c.tick(3600);
  beforeReenter.states.forEach((d, i) => {
    assert.ok(Math.abs(d.x - afterReenter.states[i].x) < 1e-6 && Math.abs(d.y - afterReenter.states[i].y) < 1e-6, `dot ${i} continuity`);
  });
  const settledOdd = stepTo(c, 3608, 4100);
  assert.equal(settledOdd.running, false);
  assert.equal(c.snapshot().detent % 2, 1);
});

test("geometric loops start and end on the mark", () => {
  const close = (s, name) =>
    s.forEach((d, i) => {
      assert.ok(Math.abs(d.x - M.REST[i].x) < 1e-6 && Math.abs(d.y - M.REST[i].y) < 1e-6, `${name} dot ${i}`);
    });
  close(M.VARIANTS.lock.frame(0), "lock start");
  close(M.VARIANTS.orrery.frame(0), "orrery start");
  close(M.VARIANTS.orrery.frame(3800), "orrery loop");
  close(M.VARIANTS.hex.frame(0), "hex start");
  close(M.VARIANTS.hex.frame(700 * 6), "hex full turn");
  close(M.VARIANTS.atom.frame(0, M.VARIANTS.atom.setup(fakeGroup())), "atom start");
});

test("hex Life keeps changing", () => {
  const gens = M.lifeGenerations(32);
  assert.deepEqual(
    gens[0],
    M.REST.map((d) => d.f)
  );
  assert.ok(new Set(gens.map((g) => g.join(""))).size >= 8);
  assert.ok(gens.every((g) => g.some(Boolean)));
});

test("keyframe sequences loop, hold, and travel on arcs", () => {
  const rest = () => M.REST.map((d) => ({ x: d.x, y: d.y, r: d.r, f: d.f, sw: 1.7, path: "line", turns: 0 }));
  const spun = rest().map((d) => ({ ...d, path: "cw", turns: 1 }));
  const seq = {
    loop: true,
    keys: [
      { dur: 100, ease: "linear", hold: 50, dots: rest() },
      { dur: 1000, ease: "linear", hold: 0, dots: spun },
    ],
  };
  assert.equal(M.keyframeDuration(seq), 1150);
  const half = M.sampleKeyframes(seq, 500);
  const right = M.REST[4];
  assert.ok(Math.abs(half[4].x - (32 - right.x)) < 1e-6 && Math.abs(half[4].y - right.y) < 1e-6, "half a turn puts the right dot on the left");
  assert.ok(Math.abs(half[3].x - 16) < 1e-6, "centre dot stays put");
  const back = M.sampleKeyframes(seq, 1150 - 20);
  back.forEach((d, i) => assert.ok(Math.abs(d.x - M.REST[i].x) < 1e-6));
  const once = { ...seq, loop: false };
  assert.deepEqual(
    M.sampleKeyframes(once, 99999).map((d) => d.x),
    M.sampleKeyframes(once, 1000).map((d) => d.x)
  );
  assert.deepEqual(
    M.sampleKeyframes({ keys: [{ dots: rest() }] }, 500).map((d) => d.x),
    M.REST.map((d) => d.x)
  );
});
console.log(`mark-easter-egg: ${count} tests passed`);
