// Navbar hex mark animation: a watchmaker combo-lock dial sitewide by default.
// Hover unlocks and rotates one +60° notch (holding open), clicks spin with
// decelerating ratchet momentum, and leaving settles into the nearest slot and
// locks back in. Legacy per-section variants remain available via `?mark=<name>`.
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else api.init(root.document);
})(typeof window !== "undefined" ? window : globalThis, function () {
  const NS = "http://www.w3.org/2000/svg";
  const TAU = Math.PI * 2;
  const C = 16;
  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);
  const easeInOutQuart = (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2);
  // Crisp inward lock-in with a subtle detent settle (C1-continuous at t=0.72).
  const easeLockIn = (t) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    if (t < 0.72) return 1.055 * easeOutQuart(t / 0.72);
    const u = (t - 0.72) / 0.28;
    return 1.055 - 0.055 * easeInOut(u);
  };
  const rad = (deg) => (deg * Math.PI) / 180;
  const polar = (a, r) => ({ x: C + r * Math.cos(a), y: C + r * Math.sin(a) });
  const angleOf = (d) => Math.atan2(d.y - C, d.x - C);
  const radiusOf = (d) => Math.hypot(d.x - C, d.y - C);

  // Mirrors _includes/dot-mark.liquid: rows of 2, 3, 2; f is fill (1 filled, 0 open).
  const REST = [
    [11, 7, 1],
    [21, 7, 0],
    [6, 16, 0],
    [16, 16, 1],
    [26, 16, 1],
    [11, 25, 1],
    [21, 25, 0],
  ].map(([x, y, f]) => ({ x, y, r: 3.6, f, sw: 1.7 }));
  const CENTER = 3;
  // Outer dots, clockwise from top left.
  const RING = [0, 1, 4, 6, 5, 2];
  const at = (overrides) => REST.map((d, i) => Object.assign({}, d, overrides ? overrides(d, i) : null));

  function add(parent, tag, attrs) {
    const el = parent.ownerDocument.createElementNS(NS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    parent.appendChild(el);
    return el;
  }

  const ATOM_SHELLS = [
    { rx: 12, ry: 4.2, tilt: -35, period: 1100 },
    { rx: 16.5, ry: 6, tilt: 40, period: 1700 },
  ];
  // [shell, starting angle]: two electrons per shell, on opposite sides.
  const ATOM_ELECTRONS = [
    [0, 0],
    [0, Math.PI],
    [1, 0.5],
    [1, 0.5 + Math.PI],
  ];
  const ATOM_TRAIL_SEGMENTS = 8;

  function ellipsePoint({ rx, ry, tilt }, a) {
    const t = rad(tilt);
    const x = rx * Math.cos(a);
    const y = ry * Math.sin(a);
    return { x: C + x * Math.cos(t) - y * Math.sin(t), y: C + x * Math.sin(t) + y * Math.cos(t) };
  }

  // Orrery rings: angles in degrees around the centre. Dark (filled) dots
  // form the inner ring, light (open) dots the outer ring.
  const ORRERY = {
    inner: { 0: -120, 4: 0, 5: 120 },
    outer: { 1: -60, 6: 60, 2: 180 },
    innerRadius: 6.8,
    outerRadius: 13.5,
  };
  // Hex Life on the seven cells: ring cells see the centre and their two ring neighbours.
  const NEIGHBOURS = REST.map((_, i) => {
    if (i === CENTER) return RING.slice();
    const j = RING.indexOf(i);
    return [CENTER, RING[(j + 1) % 6], RING[(j + 5) % 6]];
  });

  function lifeGenerations(count) {
    let seed = 7;
    const random = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    const gens = [REST.map((d) => d.f)];
    while (gens.length < count) {
      const s = gens[gens.length - 1];
      let next = s.map((alive, i) => {
        const n = NEIGHBOURS[i].reduce((sum, k) => sum + s[k], 0);
        return alive ? (n === 1 || n === 2 ? 1 : 0) : n === 2 ? 1 : 0;
      });
      const key = next.join("");
      const stale = gens.slice(-4).some((g) => g.join("") === key);
      const dead = next.every((v) => !v);
      if (stale || dead) next = next.map(() => (random() < 0.45 ? 1 : 0));
      gens.push(next);
    }
    return gens;
  }

  const BAYER4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
  ];

  const LOCK_POP = 3.7;
  const LOCK_TIMINGS = {
    enter: { out: 105, rotate: 185, in: 110 },
    leave: { out: 65, rotate: 115, in: 105 },
    settle: { min: 65, max: 165 },
  };
  const LOCK_SPIN = {
    teethPerSlot: 4,
    clickImpulse: 6.2,
    comboImpulse: 4.6,
    maxVelocity: 18.0,
    viscousDrag: 2.1,
    pawlDrag: 0.65,
    settleVelocity: 0.68,
    maxLag: 0.12,
  };

  function ringPoint(slotPos, radialOffset) {
    const k = Math.floor(slotPos);
    const frac = slotPos - k;
    const a = REST[RING[((k % 6) + 6) % 6]];
    const b = REST[RING[(((k + 1) % 6) + 6) % 6]];
    const a0 = angleOf(a);
    let a1 = angleOf(b);
    while (a1 < a0) a1 += TAU;
    return polar(lerp(a0, a1, frac), lerp(radiusOf(a), radiusOf(b), frac) + radialOffset);
  }

  // Continuous 3-phase watchmaker-dial geometry parameterized by ring step `angle`
  // (integers are 60° detents; even detents match the resting mark) and radial
  // extension `pop` of the three filled outer dots.
  function comboLockPose(angle, pop, openAngle = angle, lockThump = 0) {
    const out = at();
    RING.forEach((idx, j) => {
      const filled = REST[idx].f === 1;
      const p = ringPoint(j + (filled ? angle : openAngle), filled ? LOCK_POP * pop : 0);
      out[idx].x = p.x;
      out[idx].y = p.y;
    });
    out[CENTER].r = 3.6 - 0.28 * Math.max(0, pop) + lockThump;
    return out;
  }

  // Watchmaker dial controller:
  // - Hover/focus unlocks (pop out) and rotates once (+60°), then holds open.
  // - Clicks add angular momentum so the dial freewheels and slows down, clicking
  //   each brass ratchet tooth as it passes.
  // - Off-hover/blur settles into the nearest 60° slot and locks back in.
  function createLockController(options = {}) {
    const onPhase = typeof options.onPhase === "function" ? options.onPhase : null;
    const onTooth = typeof options.onTooth === "function" ? options.onTooth : null;
    let hovered = false;
    let detent = 0;
    let target = 0;
    let phase = "idle"; // idle | out | rotate | spin | open | settle | in
    let pop = 0;
    let angle = 0;
    let openAngle = 0;
    let velocity = 0;
    let queuedImpulse = 0;
    let segStart = 0;
    let segDur = 0;
    let segFrom = 0;
    let segOpenFrom = 0;
    let segTo = 0;
    let lastTick = 0;
    let lastTooth = 0;
    let lockThump = 0;

    function syncTooth() {
      lastTooth = Math.floor(angle * LOCK_SPIN.teethPerSlot + 0.5);
    }

    function emitCrossedTeeth(prevAngle, nextAngle, speed) {
      if (!onTooth) return;
      const step = LOCK_SPIN.teethPerSlot;
      const a0 = Math.floor(prevAngle * step + 0.5);
      const a1 = Math.floor(nextAngle * step + 0.5);
      if (a1 === a0) return;
      const dir = a1 > a0 ? 1 : -1;
      const count = Math.min(Math.abs(a1 - a0), 4);
      for (let i = 1; i <= count; i++) {
        onTooth({ toothIndex: a0 + dir * i, velocity: Math.abs(speed), angle: nextAngle });
      }
      lastTooth = a1;
    }

    function startSegment(nextPhase, from, to, dur, now, meta) {
      phase = nextPhase;
      segFrom = from;
      segOpenFrom = openAngle;
      segTo = to;
      segDur = Math.max(0, dur);
      segStart = now;
      lastTick = now;
      if (nextPhase !== "in") lockThump = 0;
      if (onPhase) onPhase(nextPhase, Object.assign({ durMs: segDur, detent, target, angle }, meta));
    }

    function beginOut(now, mode = "enter") {
      const rem = 1 - Math.max(0, pop);
      const base = LOCK_TIMINGS[mode].out;
      const dur = rem >= 0.99 ? base : Math.max(35, base * rem);
      startSegment("out", pop, 1, dur, now, { isReturn: false });
    }

    function beginRotate(now, dest) {
      target = dest;
      velocity = 0;
      syncTooth();
      startSegment("rotate", angle, dest, LOCK_TIMINGS.enter.rotate, now, { isReturn: false });
    }

    function beginSpin(now, impulse) {
      phase = "spin";
      velocity = Math.min(LOCK_SPIN.maxVelocity, Math.max(0, velocity) + impulse);
      queuedImpulse = 0;
      lastTick = now;
      lockThump = 0;
      syncTooth();
      if (onPhase) onPhase("spin", { velocity, detent, angle });
    }

    function beginSettle(now, dest, exitVel = 0) {
      target = dest;
      velocity = 0;
      const span = Math.abs(dest - angle);
      if (span < 1e-3 && Math.abs(dest - openAngle) < 1e-3) {
        angle = dest;
        openAngle = dest;
        detent = Math.round(dest);
        if (hovered) {
          phase = "open";
          lockThump = 0;
        } else {
          beginIn(now, false);
        }
        return;
      }
      // Match the coasting exit velocity when settling under hover so clicks keep
      // slowing monotonically; use a brisker forward settle when leaving to lock promptly.
      const dur =
        hovered && exitVel > 0
          ? clamp(((2.6 * span) / Math.max(0.45, exitVel)) * 1000, 110, 650)
          : clamp(span * 170, LOCK_TIMINGS.settle.min, LOCK_TIMINGS.settle.max);
      syncTooth();
      startSegment("settle", angle, dest, dur, now, { span });
    }

    function beginIn(now, isEarlyRetract = false) {
      velocity = 0;
      queuedImpulse = 0;
      const rem = Math.max(0, pop);
      const base = hovered ? LOCK_TIMINGS.enter.in : LOCK_TIMINGS.leave.in;
      const dur = rem >= 0.99 ? base : Math.max(40, base * rem);
      detent = Math.round(angle);
      target = detent;
      startSegment("in", pop, 0, dur, now, {
        isReturn: detent % 2 === 0,
        isEarlyRetract: isEarlyRetract || rem < 0.99,
      });
    }

    function enter(now) {
      hovered = true;
      if (phase === "idle") {
        target = detent + 1;
        beginOut(now, "enter");
        return true;
      }
      if (phase === "in") {
        target = detent + 1;
        beginOut(now, "enter");
        return true;
      }
      if (phase === "open") return false;
      return true;
    }

    function ratchet(now) {
      if (phase === "open") {
        beginSpin(now, LOCK_SPIN.clickImpulse);
        return true;
      }
      if (phase === "spin") {
        beginSpin(now, LOCK_SPIN.comboImpulse);
        return true;
      }
      if (phase === "rotate" || phase === "settle") {
        const estVel = segDur > 0 ? Math.max(0, (segTo - segFrom) / (segDur / 1000)) : 0;
        velocity = Math.min(LOCK_SPIN.maxVelocity, estVel * 0.5);
        beginSpin(now, LOCK_SPIN.clickImpulse);
        return true;
      }
      if (phase === "out") {
        queuedImpulse = Math.min(LOCK_SPIN.maxVelocity, queuedImpulse + (queuedImpulse > 0 ? LOCK_SPIN.comboImpulse : LOCK_SPIN.clickImpulse));
        return true;
      }
      // idle or in: pop out and launch into momentum spin.
      queuedImpulse = Math.min(LOCK_SPIN.maxVelocity, queuedImpulse + (queuedImpulse > 0 ? LOCK_SPIN.comboImpulse : LOCK_SPIN.clickImpulse));
      target = detent + 1;
      beginOut(now, "enter");
      return true;
    }

    function leave(now) {
      hovered = false;
      if (phase === "idle") {
        if (detent % 2 === 0) {
          detent = 0;
          target = 0;
          angle = 0;
          openAngle = 0;
        }
        return false;
      }
      if (phase === "open") {
        beginIn(now, false);
        return true;
      }
      if (phase === "out") {
        queuedImpulse = 0;
        target = detent;
        beginIn(now, true);
        return true;
      }
      if (phase === "spin" || phase === "rotate" || phase === "settle") {
        // One-way clockwise ratchet: always finish forward into the next slot.
        beginSettle(now, Math.ceil(angle - 1e-3));
        return true;
      }
      return true;
    }

    function tick(now) {
      let guard = 0;
      while (phase !== "idle" && phase !== "open" && guard++ < 4) {
        if (phase === "spin") {
          const dt = clamp((now - lastTick) / 1000, 0, 0.05);
          lastTick = now;
          if (dt > 0) {
            const prevAngle = angle;
            const prevVel = velocity;
            const decel = LOCK_SPIN.viscousDrag * velocity + LOCK_SPIN.pawlDrag;
            velocity = Math.max(LOCK_SPIN.settleVelocity, velocity - decel * dt);
            const avgVel = 0.5 * (prevVel + velocity);
            angle += avgVel * dt;
            const lag = LOCK_SPIN.maxLag * clamp(velocity / LOCK_SPIN.maxVelocity);
            openAngle = Math.max(openAngle, angle - lag);
            emitCrossedTeeth(prevAngle, angle, avgVel);
          }
          // One-way clockwise ratchet: glide forward into the next integer slot once close,
          // never reversing and never surging to finish a distant slot.
          const nextSlot = Math.ceil(angle - 1e-3);
          const remToSlot = nextSlot - angle;
          if (velocity <= 0.95 && remToSlot <= 0.32) {
            beginSettle(now, nextSlot, velocity);
            continue;
          }
          break;
        }

        const u = segDur <= 0 ? 1 : clamp((now - segStart) / segDur);
        if (u < 1) {
          if (phase === "out") {
            pop = lerp(segFrom, segTo, easeOutQuart(u));
            lockThump = 0;
          } else if (phase === "rotate") {
            const prevAngle = angle;
            const e = easeInOutQuart(u);
            angle = lerp(segFrom, segTo, e);
            const dir = segTo >= segFrom ? 1 : -1;
            openAngle = lerp(segOpenFrom, segTo, e) - 0.06 * dir * Math.sin(Math.PI * u);
            const deriv = u < 0.5 ? 32 * u * u * u : 32 * Math.pow(1 - u, 3);
            const instVel = (Math.abs(segTo - segFrom) / Math.max(0.05, segDur / 1000)) * deriv;
            emitCrossedTeeth(prevAngle, angle, instVel);
            lockThump = 0;
          } else if (phase === "settle") {
            const prevAngle = angle;
            const e = easeOut(u);
            angle = lerp(segFrom, segTo, e);
            openAngle = lerp(segOpenFrom, segTo, e);
            const instVel = (Math.abs(segTo - segFrom) / Math.max(0.05, segDur / 1000)) * 3 * Math.pow(1 - u, 2);
            emitCrossedTeeth(prevAngle, angle, instVel);
            lockThump = 0;
          } else if (phase === "in") {
            pop = lerp(segFrom, segTo, easeLockIn(u));
            lockThump = segFrom > 0.35 ? Math.sin(Math.PI * clamp(u / 0.85)) * 0.16 : 0;
          }
          break;
        }

        const segEnd = segStart + segDur;
        if (phase === "out") {
          pop = 1;
          lockThump = 0;
          if (queuedImpulse > 0) {
            beginSpin(segEnd, queuedImpulse);
          } else if (Math.abs(target - angle) > 1e-6) {
            beginRotate(segEnd, target);
          } else if (hovered) {
            phase = "open";
          } else {
            beginIn(segEnd, false);
          }
        } else if (phase === "rotate") {
          const prevAngle = angle;
          angle = segTo;
          openAngle = segTo;
          detent = Math.round(segTo);
          emitCrossedTeeth(prevAngle, angle, 1.5);
          lockThump = 0;
          if (hovered) {
            phase = "open";
          } else {
            beginIn(segEnd, false);
          }
        } else if (phase === "settle") {
          const prevAngle = angle;
          angle = segTo;
          openAngle = segTo;
          detent = Math.round(segTo);
          emitCrossedTeeth(prevAngle, angle, 0.8);
          lockThump = 0;
          if (hovered) {
            phase = "open";
          } else {
            beginIn(segEnd, false);
          }
        } else if (phase === "in") {
          pop = 0;
          lockThump = 0;
          velocity = 0;
          detent = Math.round(angle);
          phase = "idle";
          if (detent % 2 === 0) {
            detent = 0;
            target = 0;
            angle = 0;
            openAngle = 0;
          }
        }
      }
      return {
        states: comboLockPose(angle, pop, openAngle, lockThump),
        running: phase !== "idle" && phase !== "open",
        atRest: phase === "idle" && detent % 2 === 0,
      };
    }

    function reset() {
      hovered = false;
      detent = 0;
      target = 0;
      phase = "idle";
      pop = 0;
      angle = 0;
      openAngle = 0;
      velocity = 0;
      queuedImpulse = 0;
      lockThump = 0;
      lastTick = 0;
      lastTooth = 0;
    }

    function snapshot() {
      return { hovered, detent, target, phase, pop, angle, velocity };
    }

    return { enter, ratchet, leave, tick, reset, snapshot };
  }

  // Procedural Web Audio synthesis for the Brass Safe / Watchmaker Dial voice.
  // Lazy AudioContext + peak-limited bus; unlocks on first user gesture so clicks
  // and subsequent hover/leave transitions play without autoplay errors.
  function createWatchmakerSound(win) {
    let ctx = null;
    let master = null;
    let noiseBuffer = null;
    let unlocked = false;
    let lastToothAt = 0;
    const MASTER_GAIN = 0.42;

    function getAC() {
      return win && (win.AudioContext || win.webkitAudioContext);
    }

    function ensureContext() {
      if (ctx) return ctx;
      const AC = getAC();
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = MASTER_GAIN;
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -8;
      limiter.knee.value = 6;
      limiter.ratio.value = 12;
      limiter.attack.value = 0.002;
      limiter.release.value = 0.08;
      master.connect(limiter);
      limiter.connect(ctx.destination);
      return ctx;
    }

    function ensureNoise() {
      if (noiseBuffer || !ctx) return noiseBuffer;
      const len = Math.floor(ctx.sampleRate * 0.25);
      noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      return noiseBuffer;
    }

    function unlockFromGesture() {
      const c = ensureContext();
      if (!c) return false;
      if (c.state === "suspended") c.resume().catch(() => {});
      unlocked = true;
      return true;
    }

    function canPlay() {
      if (!ctx && win && win.navigator && win.navigator.userActivation && win.navigator.userActivation.hasBeenActive) {
        ensureContext();
        unlocked = true;
      }
      if (!ctx || !unlocked) return false;
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
        return false;
      }
      return ctx.state === "running";
    }

    function modalPing(t, f0, f1, dur, gain, type = "sine") {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, f0), t);
      if (f1 && f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain, t + Math.min(0.0025, dur * 0.15));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + dur + 0.01);
    }

    function noiseBurst(t, dur, f0, f1, q, gain) {
      const buf = ensureNoise();
      if (!buf) return;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const flt = ctx.createBiquadFilter();
      flt.type = "bandpass";
      flt.Q.value = q;
      flt.frequency.setValueAtTime(Math.max(40, f0), t);
      if (f1 && f1 !== f0) flt.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain, t + Math.min(0.002, dur * 0.35));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(flt);
      flt.connect(g);
      g.connect(master);
      src.start(t, Math.random() * 0.15, dur + 0.015);
    }

    function playUnlock() {
      if (!canPlay()) return;
      const t = ctx.currentTime + 0.002;
      noiseBurst(t, 0.012, 3900, 2400, 2.4, 0.34);
      modalPing(t, 3180, 2980, 0.018, 0.14);
      modalPing(t, 4720, 4500, 0.012, 0.09);
      modalPing(t + 0.004, 920, 1460, 0.032, 0.07);
    }

    function playTooth(meta = {}) {
      if (!canPlay()) return;
      const now = ctx.currentTime;
      if (now - lastToothAt < 0.018) return;
      lastToothAt = now;
      const t = now + 0.001;
      const vel = Math.max(0, meta.velocity || 0);
      const norm = clamp(vel / LOCK_SPIN.maxVelocity);
      const idx = (((meta.toothIndex || 0) % 4) + 4) % 4;
      const accent = idx === 1 || idx === 2 ? 1.0 : 0.84;
      const speedGain = (vel < 1.0 ? 0.78 : 1.0 - norm * 0.28) * accent;
      const pitch = 2780 + norm * 620 + idx * 115;
      const dur = 0.009 - norm * 0.002;
      noiseBurst(t, dur, pitch, pitch * 0.9, 4.5, 0.22 * speedGain);
      modalPing(t, 3960 + norm * 420 + idx * 95, 3620, 0.011, 0.08 * speedGain);
    }

    function playLock(meta = {}) {
      if (!canPlay()) return;
      // Heavy Leica-M anodized shutter latch: dry damped stop + weighted chassis thud + subtle settle tick.
      const t = ctx.currentTime + 0.002;
      const dur = Math.max(0.05, (meta.durMs || 105) / 1000);
      const hit = t + (meta.isEarlyRetract ? dur * 0.45 : dur * 0.56);
      const pitch = 0.88 * (meta.isReturn ? 0.93 : 1.0);
      const durScale = 1.24;
      const bodyGain = 1.32 * (meta.isEarlyRetract ? 0.65 : 1.0);
      const gapScale = 1.18;
      noiseBurst(hit, 0.006 * durScale, 3400 * pitch, 2200 * pitch, 3.2, 0.24);
      modalPing(hit, 980 * pitch, 520 * pitch, 0.018 * durScale, 0.18 * bodyGain, "sine");
      modalPing(hit, 250 * pitch, 165 * pitch, 0.028 * durScale, 0.2 * bodyGain, "triangle");
      if (!meta.isEarlyRetract) {
        const settle = hit + 0.011 * gapScale;
        noiseBurst(settle, 0.007 * durScale, 1650 * pitch, 1150 * pitch, 3.8, 0.16);
        modalPing(settle, 1320 * pitch, 980 * pitch, 0.013 * durScale, 0.07);
      }
    }

    function isUnlocked() {
      return !!(ctx && unlocked && ctx.state === "running");
    }

    return { unlockFromGesture, playUnlock, playTooth, playLock, isUnlocked };
  }

  const VARIANTS = {
    // Combo lock (sitewide default): the three filled outer dots pop out,
    // rotate one neighbor over (+60° CW) while the open dots advance in the
    // inner ring, then snap back into the locked slots.
    lock: {
      frame(t) {
        const OUT = LOCK_TIMINGS.enter.out;
        const ROT = LOCK_TIMINGS.enter.rotate;
        const IN = LOCK_TIMINGS.enter.in;
        const HOLD = 420;
        const STEP = OUT + ROT + IN + HOLD;
        const s = Math.floor(t / STEP);
        const u = t % STEP;
        let angle = s;
        let pop = 0;
        let innerLag = 0;
        let lockThump = 0;
        if (u < OUT) {
          pop = easeOutQuart(u / OUT);
        } else if (u < OUT + ROT) {
          const k = (u - OUT) / ROT;
          pop = 1;
          angle = s + easeInOutQuart(k);
          innerLag = -0.06 * Math.sin(Math.PI * k);
        } else if (u < OUT + ROT + IN) {
          const k = (u - OUT - ROT) / IN;
          angle = s + 1;
          pop = 1 - easeLockIn(k);
          lockThump = Math.sin(Math.PI * clamp(k / 0.85)) * 0.16;
        } else {
          angle = s + 1;
        }
        return comboLockPose(angle, pop, angle + innerLag, lockThump);
      },
    },

    // Be-7: the mark itself is the nucleus (four filled protons, three open
    // neutrons) and stays put. Its four electrons (1s², 2s²) fade in, orbit
    // on tilted shells trailing fading arcs, then fade out.
    atom: {
      setup(g) {
        const electrons = ATOM_ELECTRONS.map(() => {
          const trail = Array.from({ length: ATOM_TRAIL_SEGMENTS }, () =>
            add(g, "polyline", { fill: "none", stroke: "currentColor", "stroke-linecap": "round" })
          );
          return { trail };
        });
        electrons.forEach((e) => {
          e.dot = add(g, "circle", {
            r: 1.6,
            fill: "currentColor",
            "stroke-width": 0.8,
            style: "stroke: var(--global-bg-color, #fbf8f3)",
          });
        });
        return { electrons };
      },
      frame(t, { electrons }) {
        const T = t % 3600;
        const alpha = easeInOut(clamp(T / 400)) * (1 - easeInOut(clamp((T - 3000) / 400)));
        ATOM_ELECTRONS.forEach(([shell, phase], n) => {
          const s = ATOM_SHELLS[shell];
          const travelled = (T / s.period) * TAU;
          const a = phase + travelled;
          const len = Math.min(1.9, travelled);
          const e = electrons[n];
          const p = ellipsePoint(s, a);
          e.dot.setAttribute("cx", p.x.toFixed(2));
          e.dot.setAttribute("cy", p.y.toFixed(2));
          e.dot.setAttribute("opacity", alpha.toFixed(2));
          e.trail.forEach((seg, k) => {
            const fade = 1 - k / ATOM_TRAIL_SEGMENTS;
            const pts = [0, 0.5, 1].map((u) => {
              const q = ellipsePoint(s, a - (len * (k + u)) / ATOM_TRAIL_SEGMENTS);
              return `${q.x.toFixed(2)},${q.y.toFixed(2)}`;
            });
            seg.setAttribute("points", pts.join(" "));
            seg.setAttribute("opacity", (alpha * 0.7 * fade).toFixed(2));
            seg.setAttribute("stroke-width", (1.1 * (0.4 + 0.6 * fade)).toFixed(2));
          });
        });
        return at();
      },
    },

    // Bayan: oom-pah on the buttons, a bass note then a chord pair.
    bayan: {
      frame(t) {
        const STEP = 190;
        const PATTERN = [[3], [0, 1], [2], [0, 1], [4], [5, 6], [3], [5, 6]];
        const pressed = PATTERN[Math.floor(t / STEP) % PATTERN.length];
        const u = t % STEP;
        const p = u < 40 ? u / 40 : u < 130 ? 1 : 1 - clamp((u - 130) / 60);
        return at((d, i) => (pressed.includes(i) ? { r: 3.6 - 0.8 * p, f: lerp(d.f, 1 - d.f, p) } : null));
      },
    },

    // Leviathans: the outer ring turns one hex face at a time around the centre.
    hex: {
      frame(t) {
        const PERIOD = 700;
        const MOVE = 340;
        const s = Math.floor(t / PERIOD);
        const u = easeInOut(clamp((t % PERIOD) / MOVE));
        const out = at();
        RING.forEach((idx, j) => {
          const a = REST[RING[(j + s) % 6]];
          const b = REST[RING[(j + s + 1) % 6]];
          const a0 = angleOf(a);
          let a1 = angleOf(b);
          while (a1 < a0) a1 += TAU;
          const p = polar(lerp(a0, a1, u), lerp(radiusOf(a), radiusOf(b), u));
          out[idx].x = p.x;
          out[idx].y = p.y;
        });
        out[CENTER].r = 3.6 - 0.6 * Math.sin(Math.PI * u);
        return out;
      },
    },

    // Ditherer: a soft wave sweeps across and each dot snaps on or off at its
    // ordered-dither (Bayer) threshold, in coarse frames like pixels.
    dither: {
      frame(t) {
        const q = Math.floor(t / 90) * 90;
        return at((d) => {
          const col = (d.x - 6) / 5;
          const row = (d.y - 7) / 9;
          const level = 0.5 + 0.5 * Math.sin((TAU * q) / 1600 - col * 0.9);
          return { f: level > (BAYER4[row % 4][col % 4] + 0.5) / 16 ? 1 : 0 };
        });
      },
    },

    // LEGO: a brick presses down row by row, clicks onto the studs, lifts off.
    lego: {
      frame(t) {
        const T = t % 1700;
        return at((d) => {
          const start = ((d.y - 7) / 9) * 110;
          let p = 0;
          if (T >= start && T < 1100) p = easeOut(clamp((T - start) / 70));
          else if (T >= 1100) p = 1 - easeInOut(clamp((T - 1100) / 180));
          return { y: d.y + 1.2 * p, r: 3.6 - 0.4 * p, f: lerp(d.f, 1, p) };
        });
      },
    },

    // Orrery: the dark core holds the centre while its three outer dots pull
    // in close; the three light dots swing out to a wide ring. The rings
    // counter-rotate (outer once, inner twice) and everything returns.
    orrery: {
      frame(t) {
        const OUT = 420;
        const SPIN = 2600;
        const BACK = 420;
        const HOLD = 360;
        const T = t % (OUT + SPIN + BACK + HOLD);
        let k = 0;
        let spin = 1;
        if (T < OUT) {
          k = easeInOut(T / OUT);
          spin = 0;
        } else if (T < OUT + SPIN) {
          k = 1;
          spin = easeInOut((T - OUT) / SPIN);
        } else if (T < OUT + SPIN + BACK) {
          k = 1 - easeInOut((T - OUT - SPIN) / BACK);
        }
        return at((d, i) => {
          if (i === CENTER) return { r: lerp(3.6, 2.6, k) };
          const outer = i in ORRERY.outer;
          const base = rad(outer ? ORRERY.outer[i] : ORRERY.inner[i]);
          const a = base + (outer ? TAU : -2 * TAU) * spin;
          const p = polar(a, outer ? ORRERY.outerRadius : ORRERY.innerRadius);
          return { x: lerp(d.x, p.x, k), y: lerp(d.y, p.y, k), r: lerp(3.6, outer ? 2.4 : 2.6, k) };
        });
      },
    },

    // Fireplace: every dot glows like a coal and sparks drift up.
    embers: {
      setup(g) {
        return { s: [0, 1, 2].map(() => add(g, "circle", { r: 1.1, fill: "currentColor" })) };
      },
      frame(t, { s }) {
        s.forEach((el, j) => {
          const u = ((t + j * 370) % 1100) / 1100;
          el.setAttribute("cx", (11 + j * 5 + Math.sin(u * TAU * 1.5 + j) * 1.2).toFixed(2));
          el.setAttribute("cy", (4 - 12 * u).toFixed(2));
          el.setAttribute("r", (1.1 * (1 - 0.5 * u)).toFixed(2));
          el.setAttribute("opacity", Math.sin(Math.PI * u).toFixed(2));
        });
        return at((d, i) => ({
          f: clamp(0.6 + 0.4 * (0.6 * Math.sin(t / 170 + i * 1.7) + 0.4 * Math.sin(t / 97 + i * 2.9))),
        }));
      },
    },

    // Terrarium: hex Life on the seven cells, reseeding when it settles.
    life: {
      setup() {
        return { gens: lifeGenerations(32) };
      },
      frame(t, { gens }) {
        const GEN = 320;
        const n = Math.floor(t / GEN);
        const prev = gens[Math.max(0, n - 1) % gens.length];
        const cur = gens[n % gens.length];
        const u = easeInOut(clamp((t % GEN) / 140));
        return at((d, i) => {
          const a = lerp(prev[i], cur[i], u);
          return { f: a, r: lerp(2.4, 3.6, a) };
        });
      },
    },

    // Trails: footsteps walk a winding path and fade behind the walker.
    trail: {
      frame(t) {
        const PATH = [5, 2, 3, 0, 1, 4, 6];
        const L = PATH.length + 2;
        const n = (t / 230) % L;
        return at((d, i) => {
          let age = n - PATH.indexOf(i);
          if (age < 0) age += L;
          const lift = age < 1 ? Math.sin(Math.PI * age) : 0;
          return { f: Math.max(0, 1 - age / 3), r: 3.6 - 0.5 * lift };
        });
      },
    },

    // Books: the mark turns like a page; its back is the mirrored negative.
    pages: {
      frame(t) {
        const n = Math.floor(t / 1100);
        const u = easeInOut(clamp((t % 1100) / 520));
        const c = Math.cos((n + u) * Math.PI);
        return at((d) => ({
          x: C + (d.x - C) * c,
          f: c < 0 ? 1 - d.f : d.f,
          r: 3.6 * (0.75 + 0.25 * Math.abs(c)),
        }));
      },
    },

    // Beekeeping: a bee waggle-dances across the comb (a wiggling straight
    // run, then a loop back on alternating sides) while the open cells fill
    // with honey one by one, then the frame is harvested.
    bees: {
      setup(g) {
        const bee = add(g, "circle", {
          r: 1.7,
          fill: "currentColor",
          "stroke-width": 0.9,
          style: "stroke: var(--global-bg-color, #fbf8f3)",
        });
        return { bee };
      },
      frame(t, { bee }) {
        const RUN = 700;
        const RET = 600;
        const a = rad(-60);
        const dx = Math.cos(a);
        const dy = Math.sin(a);
        const u = t % (2 * (RUN + RET));
        const side = u < RUN + RET ? 1 : -1;
        const v = u % (RUN + RET);
        let x;
        let y;
        if (v < RUN) {
          const s = v / RUN;
          const along = -5 + 10 * s;
          const wiggle = 1.3 * Math.sin(s * TAU * 5);
          x = C + dx * along - dy * wiggle;
          y = C + dy * along + dx * wiggle;
        } else {
          const p = polar(a + side * Math.PI * easeInOut((v - RUN) / RET), 5);
          x = p.x;
          y = p.y;
        }
        bee.setAttribute("cx", x.toFixed(2));
        bee.setAttribute("cy", y.toFixed(2));
        const H = t % 5200;
        const OPEN = [1, 6, 2];
        return at((d, i) => {
          const j = OPEN.indexOf(i);
          if (j < 0) return { r: 3.3 };
          let f = easeInOut(clamp((H - 300 - j * 900) / 1400));
          if (H > 4600) f *= 1 - easeInOut(clamp((H - 4600) / 400));
          return { r: 3.3, f };
        });
      },
    },
    // 404: the dots wander off and find their way back.
    lost: {
      frame(t) {
        const amp = 3.5 * Math.pow(Math.sin((Math.PI * (t % 2400)) / 2400), 2);
        return at((d, i) => ({
          x: d.x + amp * Math.sin(t / 610 + i * 2.1),
          y: d.y + amp * Math.cos(t / 530 + i * 1.3),
        }));
      },
    },
  };

  // Longest matching prefix wins; a trailing "$" means an exact match.
  const ROUTES = [
    ["/$", "atom"],
    ["/publications/", "atom"],
    ["/cv/", "atom"],
    ["/teaching/", "atom"],
    ["/projects/", "atom"],
    ["/repositories/", "atom"],
    ["/people/", "atom"],
    ["/news/", "atom"],
    ["/music/", "bayan"],
    ["/chess/", "hex"],
    ["/kata/", "hex"],
    ["/ditherer/", "dither"],
    ["/color/", "dither"],
    ["/lego/", "lego"],
    ["/projects/lego/", "lego"],
    ["/blog/$", "orrery"],
    ["/fireplace/", "embers"],
    ["/terrarium/", "life"],
    ["/trails/", "trail"],
    ["/books/", "pages"],
    ["/404.html$", "lost"],
  ];
  // Pages without a theme (posts, demos) get a stable pick from these.
  const WANDERERS = ["orrery", "atom", "bayan", "hex", "dither", "lego", "embers", "life", "trail", "pages", "bees"];

  function pickVariant(path, forced) {
    if (forced && VARIANTS[forced]) return forced;
    return "lock";
  }

  function pickLegacyVariant(path) {
    let best = null;
    let bestLen = -1;
    for (const [pattern, name] of ROUTES) {
      const exact = pattern.endsWith("$");
      const prefix = exact ? pattern.slice(0, -1) : pattern;
      const hit = exact ? path === prefix : path.startsWith(prefix);
      if (hit && prefix.length > bestLen) {
        best = name;
        bestLen = prefix.length;
      }
    }
    if (best) return best;
    let h = 0;
    for (const ch of path) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return WANDERERS[h % WANDERERS.length];
  }

  // Hand-authored sequences (see the keyframe editor): a list of poses, each
  // reached from the previous one over `dur` ms with `ease`, then held for
  // `hold` ms. Each dot's `path` says how it travels into the pose: a straight
  // line, or an arc around the centre clockwise or counterclockwise, plus
  // `turns` extra full revolutions. Looping sequences return to the first pose.
  const EASES = {
    linear: (t) => t,
    in: (t) => t * t * t,
    out: easeOut,
    inOut: easeInOut,
    step: (t) => (t < 1 ? 0 : 1),
  };

  function poseState(dots) {
    return dots.map((d) => ({ x: d.x, y: d.y, r: d.r, f: d.f, sw: d.sw == null ? 1.7 : d.sw }));
  }

  function travel(a, b, k) {
    const path = b.path || "line";
    const out = {
      r: lerp(a.r, b.r, k),
      f: lerp(a.f, b.f, k),
      sw: lerp(a.sw == null ? 1.7 : a.sw, b.sw == null ? 1.7 : b.sw, k),
    };
    const ra = radiusOf(a);
    const rb = radiusOf(b);
    if (path === "line" || (ra < 0.01 && rb < 0.01)) {
      out.x = lerp(a.x, b.x, k);
      out.y = lerp(a.y, b.y, k);
      return out;
    }
    let a0 = ra < 0.01 ? angleOf(b) : angleOf(a);
    let a1 = rb < 0.01 ? a0 : angleOf(b);
    const turns = Math.max(0, Math.round(b.turns || 0));
    if (path === "cw") {
      while (a1 < a0) a1 += TAU;
      a1 += turns * TAU;
    } else {
      while (a1 > a0) a1 -= TAU;
      a1 -= turns * TAU;
    }
    const p = polar(lerp(a0, a1, k), lerp(ra, rb, k));
    out.x = p.x;
    out.y = p.y;
    return out;
  }

  function keyframeOrder(seq) {
    const rest = seq.keys.slice(1).map((_, i) => i + 1);
    return seq.loop === false ? rest : rest.concat(0);
  }

  function keyframeDuration(seq) {
    if (seq.keys.length < 2) return 0;
    return keyframeOrder(seq).reduce((sum, i) => sum + (seq.keys[i].dur || 0) + (seq.keys[i].hold || 0), 0);
  }

  function sampleKeyframes(seq, t) {
    const keys = seq.keys;
    const total = keyframeDuration(seq);
    if (keys.length < 2 || total <= 0) return poseState(keys[0].dots);
    t = seq.loop === false ? clamp(t, 0, total) : ((t % total) + total) % total;
    let prev = 0;
    for (const i of keyframeOrder(seq)) {
      const k = keys[i];
      const dur = k.dur || 0;
      if (t < dur) {
        const e = (EASES[k.ease] || easeInOut)(t / dur);
        return keys[prev].dots.map((a, j) => travel(a, k.dots[j], e));
      }
      t -= dur;
      if (t < (k.hold || 0)) return poseState(k.dots);
      t -= k.hold || 0;
      prev = i;
    }
    return poseState(keys[prev].dots);
  }

  const fromKeyframes = (seq) => ({ frame: (t) => sampleKeyframes(seq, t) });
  function blend(a, b, k) {
    return a.map((s, i) => {
      const e = b[i];
      return { x: lerp(s.x, e.x, k), y: lerp(s.y, e.y, k), r: lerp(s.r, e.r, k), f: lerp(s.f, e.f, k), sw: lerp(s.sw, e.sw, k) };
    });
  }

  function isSamePageHome(link, location) {
    try {
      const target = new URL(link.getAttribute("href") || "/", location.href);
      const norm = (p) => (p.replace(/\/index\.html$/, "/") || "/").replace(/\/+$/, "") || "/";
      return target.origin === location.origin && norm(target.pathname) === norm(location.pathname);
    } catch {
      return false;
    }
  }

  function init(doc) {
    const svg = doc && doc.querySelector(".navbar-brand .dot-mark");
    const link = svg && svg.closest(".navbar-brand");
    const dots = svg ? Array.from(svg.querySelectorAll("circle")) : [];
    if (!link || dots.length !== REST.length) return;
    const win = doc.defaultView;
    const reduced = win.matchMedia("(prefers-reduced-motion: reduce)");
    const forced = new URLSearchParams(win.location.search).get("mark");
    const name = pickVariant(svg.getAttribute("data-mark-page") || win.location.pathname, forced);
    const variant = VARIANTS[name];
    svg.setAttribute("data-mark-variant", name);
    const original = dots.map((c) => c.getAttribute("fill"));

    function restoreDots() {
      dots.forEach((c, i) => {
        c.setAttribute("cx", REST[i].x);
        c.setAttribute("cy", REST[i].y);
        c.setAttribute("r", REST[i].r);
        c.setAttribute("fill", original[i]);
        c.removeAttribute("fill-opacity");
        c.removeAttribute("stroke-width");
      });
    }

    if (name === "lock") {
      const sound = createWatchmakerSound(win);
      const ctrl = createLockController({
        onPhase(phase, meta) {
          if (reduced.matches) return;
          if (phase === "out") sound.playUnlock();
          else if (phase === "in") sound.playLock(meta);
        },
        onTooth(meta) {
          if (reduced.matches) return;
          sound.playTooth(meta);
        },
      });
      let raf = 0;

      // Unlock AudioContext lazily on the first page gesture so later hover/leave
      // transitions can play sound without doing DSP work during unrelated clicks.
      function onFirstGesture() {
        if (reduced.matches) return;
        sound.unlockFromGesture();
        doc.removeEventListener("pointerdown", onFirstGesture, true);
        doc.removeEventListener("keydown", onFirstGesture, true);
      }
      doc.addEventListener("pointerdown", onFirstGesture, { capture: true, passive: true });
      doc.addEventListener("keydown", onFirstGesture, { capture: true, passive: true });

      function renderLock(states) {
        states.forEach((s, i) => {
          const c = dots[i];
          c.setAttribute("cx", s.x.toFixed(2));
          c.setAttribute("cy", s.y.toFixed(2));
          c.setAttribute("r", s.r.toFixed(2));
        });
      }

      function stopLock() {
        win.cancelAnimationFrame(raf);
        raf = 0;
        ctrl.reset();
        restoreDots();
      }

      function pump() {
        if (!raf) raf = win.requestAnimationFrame(stepLock);
      }

      function stepLock(now) {
        raf = 0;
        const { states, running, atRest } = ctrl.tick(now);
        if (atRest) {
          restoreDots();
          return;
        }
        renderLock(states);
        if (running) raf = win.requestAnimationFrame(stepLock);
      }

      link.addEventListener("pointerenter", (e) => {
        if (reduced.matches || e.pointerType === "touch") return;
        if (ctrl.enter(win.performance.now())) pump();
      });
      link.addEventListener("pointerleave", () => {
        if (reduced.matches) return;
        if (ctrl.leave(win.performance.now())) pump();
      });
      link.addEventListener("pointerdown", (e) => {
        if (reduced.matches || e.pointerType === "touch" || e.button !== 0) return;
        sound.unlockFromGesture();
        if (ctrl.ratchet(win.performance.now())) pump();
      });
      link.addEventListener("click", (e) => {
        if (reduced.matches || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        if (!isSamePageHome(link, win.location)) return;
        e.preventDefault();
        if (win.scrollY > 0) win.scrollTo({ top: 0, behavior: "smooth" });
      });
      link.addEventListener("focus", () => {
        if (reduced.matches || !link.matches(":focus-visible")) return;
        if (ctrl.enter(win.performance.now())) pump();
      });
      link.addEventListener("blur", () => {
        if (reduced.matches) return;
        if (ctrl.leave(win.performance.now())) pump();
      });
      reduced.addEventListener("change", () => reduced.matches && stopLock());
      return;
    }

    let mode = "idle";
    let raf = 0;
    let t0 = 0;
    let exitStart = 0;
    let from = at();
    let current = at();
    let extra = null;
    let extraOpacity = 0;
    let extraFrom = 0;
    let ctx = null;

    function render(states) {
      states.forEach((s, i) => {
        const c = dots[i];
        c.setAttribute("cx", s.x.toFixed(2));
        c.setAttribute("cy", s.y.toFixed(2));
        c.setAttribute("r", s.r.toFixed(2));
        c.setAttribute("fill-opacity", s.f.toFixed(2));
        c.setAttribute("stroke-width", s.sw.toFixed(2));
      });
      current = states;
    }

    function setExtraOpacity(o) {
      extraOpacity = o;
      if (extra) extra.setAttribute("opacity", o.toFixed(2));
    }

    function stop() {
      win.cancelAnimationFrame(raf);
      raf = 0;
      mode = "idle";
      restoreDots();
      current = at();
      if (extra) extra.remove();
      extra = null;
      ctx = null;
      extraOpacity = 0;
    }

    function tick(now) {
      // rAF timestamps can precede the performance.now() taken in start().
      const t = Math.max(0, now - t0);
      if (mode === "play") {
        let s = variant.frame(t, ctx);
        if (t < 200) s = blend(from, s, easeOut(t / 200));
        setExtraOpacity(lerp(extraFrom, 1, clamp(t / 250)));
        render(s);
      } else {
        const k = clamp((now - exitStart) / 260);
        variant.frame(t, ctx);
        render(blend(from, REST, easeOut(k)));
        setExtraOpacity(extraFrom * (1 - k));
        if (k >= 1) return stop();
      }
      raf = win.requestAnimationFrame(tick);
    }

    function start() {
      if (reduced.matches || mode === "play") return;
      if (mode === "idle") {
        dots.forEach((c) => c.setAttribute("fill", "currentColor"));
        extra = add(svg, "g", { class: "dot-mark__extra", opacity: 0 });
        ctx = variant.setup ? variant.setup(extra) : null;
      }
      from = current;
      extraFrom = extraOpacity;
      mode = "play";
      t0 = win.performance.now();
      if (!raf) raf = win.requestAnimationFrame(tick);
    }

    function leave() {
      if (mode !== "play") return;
      mode = "exit";
      from = current;
      extraFrom = extraOpacity;
      exitStart = win.performance.now();
    }

    link.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "touch") start();
    });
    link.addEventListener("pointerleave", leave);
    link.addEventListener("focus", () => {
      if (link.matches(":focus-visible")) start();
    });
    link.addEventListener("blur", leave);
    reduced.addEventListener("change", () => reduced.matches && mode !== "idle" && stop());
  }

  return {
    REST,
    VARIANTS,
    ROUTES,
    EASES,
    LOCK_POP,
    LOCK_TIMINGS,
    LOCK_SPIN,
    comboLockPose,
    createLockController,
    createWatchmakerSound,
    pickVariant,
    pickLegacyVariant,
    init,
    lifeGenerations,
    sampleKeyframes,
    keyframeDuration,
    fromKeyframes,
  };
});
