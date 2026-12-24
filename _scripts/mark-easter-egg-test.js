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

test("watchmaker dial unlocks and rotates once on hover, holds open, spins with slowing momentum on click, and locks to nearest slot on leave", () => {
  const stepTo = (ctrl, from, to, dt = 8) => {
    let res;
    for (let t = from; t <= to; t += dt) res = ctrl.tick(t);
    return res;
  };

  const phases = [];
  const teeth = [];
  let simTime = 0;
  const c = M.createLockController({
    onPhase: (p, meta) => phases.push({ p, t: simTime, meta }),
    onTooth: (meta) => teeth.push({ t: simTime, ...meta }),
  });

  // 1. Hover unlocks (out), rotates once (+60 deg), emits 4 teeth, and HOLDS OPEN (does not lock).
  assert.equal(c.enter(0), true);
  for (let t = 8; t <= 360; t += 8) {
    simTime = t;
    c.tick(t);
  }
  assert.equal(c.snapshot().phase, "open");
  assert.equal(c.snapshot().pop, 1);
  assert.equal(c.snapshot().detent, 1);
  assert.deepEqual(
    phases.map((e) => e.p),
    ["out", "rotate"]
  );
  assert.equal(teeth.length, 4, "hover rotation crosses 4 watchmaker teeth");

  // 2. Click from open imparts angular momentum that spins and slows down (growing tick intervals), then holds open.
  const spinTeeth = [];
  const spinCtrl = M.createLockController({
    onTooth: (meta) => spinTeeth.push({ t: simTime, ...meta }),
  });
  spinCtrl.enter(0);
  stepTo(spinCtrl, 8, 360);
  spinTeeth.length = 0;

  assert.equal(spinCtrl.ratchet(400), true);
  assert.equal(spinCtrl.snapshot().phase, "spin");
  assert.equal(spinCtrl.snapshot().velocity, M.LOCK_SPIN.clickImpulse);
  let lastRes;
  for (let t = 408; t <= 2800; t += 8) {
    simTime = t;
    lastRes = spinCtrl.tick(t);
    // Zero dot collisions throughout momentum spin.
    for (let i = 0; i < lastRes.states.length; i++) {
      for (let j = i + 1; j < lastRes.states.length; j++) {
        const d = Math.hypot(lastRes.states[i].x - lastRes.states[j].x, lastRes.states[i].y - lastRes.states[j].y);
        assert.ok(d > 9.1, `spin dot collision (${d.toFixed(2)}) at t=${t}`);
      }
    }
  }
  assert.equal(spinCtrl.snapshot().phase, "open");
  assert.equal(spinCtrl.snapshot().pop, 1);
  assert.ok(spinCtrl.snapshot().detent >= 2, `single click should advance past detent 1, got ${spinCtrl.snapshot().detent}`);
  assert.ok(spinTeeth.length >= 6, `expected >= 6 decelerating tooth ticks, got ${spinTeeth.length}`);
  const firstGap = spinTeeth[2].t - spinTeeth[1].t;
  const lastGap = spinTeeth[spinTeeth.length - 1].t - spinTeeth[spinTeeth.length - 2].t;
  assert.ok(lastGap > firstGap * 1.8, `tooth clicks should audibly slow down (firstGap=${firstGap}ms, lastGap=${lastGap}ms)`);

  // 3. Multiple rapid clicks stack momentum (capped at maxVelocity) and travel further.
  const multiCtrl = M.createLockController();
  multiCtrl.enter(0);
  stepTo(multiCtrl, 8, 360);
  multiCtrl.ratchet(400);
  multiCtrl.tick(416);
  multiCtrl.ratchet(420);
  multiCtrl.tick(436);
  multiCtrl.ratchet(440);
  assert.ok(multiCtrl.snapshot().velocity > M.LOCK_SPIN.clickImpulse * 2);
  assert.ok(multiCtrl.snapshot().velocity <= M.LOCK_SPIN.maxVelocity);
  stepTo(multiCtrl, 448, 3400);
  assert.equal(multiCtrl.snapshot().phase, "open");
  assert.ok(multiCtrl.snapshot().detent > spinCtrl.snapshot().detent, "rapid clicks should spin further");

  // 4. Off-hover mid-spin ALWAYS settles FORWARD into the next integer slot (never spins backwards) and locks in.
  const leaveSpin = M.createLockController();
  leaveSpin.enter(0);
  stepTo(leaveSpin, 8, 360);
  leaveSpin.ratchet(400);
  stepTo(leaveSpin, 408, 460);
  const midAngle = leaveSpin.snapshot().angle;
  const expectedSlot = Math.ceil(midAngle - 1e-3);
  assert.equal(leaveSpin.leave(468), true);
  assert.equal(leaveSpin.snapshot().phase, "settle");
  let prevAng = midAngle;
  let lockedRes;
  for (let t = 476; t <= 900; t += 8) {
    lockedRes = leaveSpin.tick(t);
    const snap = leaveSpin.snapshot();
    if (snap.phase !== "idle") {
      assert.ok(snap.angle >= prevAng - 1e-9, `dial must never spin backwards (${prevAng} -> ${snap.angle})`);
      prevAng = snap.angle;
    }
  }
  assert.equal(lockedRes.running, false);
  assert.equal(leaveSpin.snapshot().phase, "idle");
  assert.equal(leaveSpin.snapshot().pop, 0);
  assert.equal(leaveSpin.snapshot().detent, expectedSlot % 2 === 0 ? 0 : expectedSlot);

  // 4b. Coast-down from 1, 2, 3, and 5 clicks NEVER moves angle backwards at any tick.
  for (const clicks of [1, 2, 3, 5]) {
    const mono = M.createLockController();
    mono.enter(0);
    let lastA = 0;
    for (let t = 8; t <= 360; t += 8) {
      mono.tick(t);
      assert.ok(mono.snapshot().angle >= lastA - 1e-9);
      lastA = mono.snapshot().angle;
    }
    for (let k = 0; k < clicks; k++) {
      const ct = 400 + k * 60;
      mono.ratchet(ct);
      for (let t = ct + 8; t < ct + 60; t += 8) {
        mono.tick(t);
        assert.ok(mono.snapshot().angle >= lastA - 1e-9);
        lastA = mono.snapshot().angle;
      }
    }
    for (let t = 400 + clicks * 60; t <= 3200; t += 8) {
      const r = mono.tick(t);
      assert.ok(mono.snapshot().angle >= lastA - 1e-9, `coast-down moved backwards on ${clicks} clicks`);
      lastA = mono.snapshot().angle;
      if (!r.running) break;
    }
  }

  // 5. Off-hover from open at odd detent locks in place; next hover+leave returns cleanly to rest.
  assert.equal(c.leave(400), true);
  assert.equal(c.snapshot().phase, "in");
  const lockedOdd = stepTo(c, 408, 560);
  assert.equal(lockedOdd.running, false);
  assert.equal(lockedOdd.atRest, false);
  assert.equal(c.snapshot().phase, "idle");
  assert.equal(c.snapshot().detent, 1);

  assert.equal(c.enter(600), true);
  stepTo(c, 608, 960);
  assert.equal(c.snapshot().phase, "open");
  assert.equal(c.snapshot().detent, 2);
  assert.equal(c.leave(1000), true);
  const lockedRest = stepTo(c, 1008, 1180);
  assert.equal(lockedRest.running, false);
  assert.equal(lockedRest.atRest, true);
  assert.equal(c.snapshot().detent, 0);

  // 6. Early leave during Phase 1 (out) retracts straight back without rotating.
  c.enter(2000);
  c.tick(2045);
  assert.equal(c.snapshot().phase, "out");
  c.leave(2050);
  assert.equal(c.snapshot().phase, "in");
  const retracted = stepTo(c, 2058, 2250);
  assert.equal(retracted.running, false);
  assert.equal(retracted.atRest, true);
  assert.equal(c.snapshot().angle, 0);

  // 7. Re-hover mid-lock smoothly reverses back out with zero position jump.
  c.enter(3000);
  stepTo(c, 3008, 3360);
  c.leave(3400);
  const beforeReenter = c.tick(3450);
  c.enter(3450);
  const afterReenter = c.tick(3450);
  beforeReenter.states.forEach((d, i) => {
    assert.ok(Math.abs(d.x - afterReenter.states[i].x) < 1e-6 && Math.abs(d.y - afterReenter.states[i].y) < 1e-6, `dot ${i} continuity`);
  });
  const settledOpen = stepTo(c, 3458, 3900);
  assert.equal(settledOpen.running, false);
  assert.equal(c.snapshot().phase, "open");
});

test("watchmaker sound engine degrades cleanly without AudioContext and synthesizes when unlocked", () => {
  const silent = M.createWatchmakerSound({});
  assert.equal(silent.unlockFromGesture(), false);
  assert.equal(silent.isUnlocked(), false);
  silent.playUnlock();
  silent.playTooth({ velocity: 5, toothIndex: 1 });
  silent.playLock({ durMs: 105, isReturn: true });

  let oscs = 0;
  let sources = 0;
  const param = () => ({
    value: 0,
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
  });
  class FakeAudioContext {
    constructor() {
      this.state = "running";
      this.sampleRate = 48000;
      this.currentTime = 1.0;
      this.destination = {};
    }
    createGain() {
      return { gain: param(), connect() {} };
    }
    createDynamicsCompressor() {
      return { threshold: param(), knee: param(), ratio: param(), attack: param(), release: param(), connect() {} };
    }
    createBuffer(ch, len) {
      const data = new Float32Array(len);
      return { getChannelData: () => data };
    }
    createOscillator() {
      oscs++;
      return { type: "sine", frequency: param(), connect() {}, start() {}, stop() {} };
    }
    createBufferSource() {
      sources++;
      return { buffer: null, connect() {}, start() {} };
    }
    createBiquadFilter() {
      return { type: "bandpass", Q: param(), frequency: param(), connect() {} };
    }
    resume() {
      return Promise.resolve();
    }
  }
  const sound = M.createWatchmakerSound({ AudioContext: FakeAudioContext });
  assert.equal(sound.unlockFromGesture(), true);
  assert.equal(sound.isUnlocked(), true);
  sound.playUnlock();
  sound.playTooth({ velocity: 5.2, toothIndex: 2 });
  sound.playLock({ durMs: 105, isReturn: true, isEarlyRetract: false });
  assert.ok(oscs >= 6, `expected oscillator calls, got ${oscs}`);
  assert.ok(sources >= 4, `expected noise burst calls, got ${sources}`);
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
