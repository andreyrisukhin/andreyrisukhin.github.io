/* Lightweight inline playable B-system bayan strip for the homepage.
 * Zero network fetches; Web Audio reed voice initializes lazily on first click.
 */
(function () {
  "use strict";

  const root = document.querySelector("[data-home-bayan]");
  if (!root) return;

  const readout = root.querySelector("[data-bayan-readout]");
  const keys = Array.from(root.querySelectorAll(".home-bayan__key"));
  const chordBtns = Array.from(root.querySelectorAll(".home-bayan__chord"));
  const keyByMidi = new Map(keys.map((btn) => [Number(btn.dataset.midi), btn]));

  let ctx = null;
  let bus = null;
  let dragging = false;
  let lastDraggedMidi = null;
  const activeTimers = new Map();

  function ensureAudio() {
    if (!ctx || ctx.state === "closed") {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -8;
      limiter.knee.value = 6;
      limiter.ratio.value = 10;
      limiter.attack.value = 0.004;
      limiter.release.value = 0.14;
      bus = ctx.createGain();
      bus.gain.value = 0.28;
      bus.connect(limiter);
      limiter.connect(ctx.destination);
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  // Synthesize a warm double-reed accordion tone (slightly detuned saw + tri through a body low-pass).
  function playReed(midi, duration, delaySec, gainScale) {
    const audio = ensureAudio();
    if (!audio || !bus) return;

    const now = audio.currentTime + (delaySec || 0);
    const dur = duration || 0.7;
    const freq = midiToFreq(midi);

    const env = audio.createGain();
    const peak = 0.26 * (gainScale || 1);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.024);
    env.gain.exponentialRampToValueAtTime(peak * 0.72, now + Math.min(0.18, dur * 0.4));
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    const filter = audio.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(Math.min(2600, freq * 5.2), now);
    filter.Q.value = 1.1;

    const oscA = audio.createOscillator();
    oscA.type = "sawtooth";
    oscA.frequency.setValueAtTime(freq, now);
    oscA.detune.setValueAtTime(-3.5, now);

    const oscB = audio.createOscillator();
    oscB.type = "triangle";
    oscB.frequency.setValueAtTime(freq, now);
    oscB.detune.setValueAtTime(3.5, now);

    const subGain = audio.createGain();
    subGain.gain.value = 0.65;

    oscA.connect(filter);
    oscB.connect(subGain);
    subGain.connect(filter);
    filter.connect(env);
    env.connect(bus);

    oscA.start(now);
    oscB.start(now);
    oscA.stop(now + dur + 0.04);
    oscB.stop(now + dur + 0.04);
  }

  function flashKey(btn, ms) {
    if (!btn) return;
    const prev = activeTimers.get(btn);
    if (prev) window.clearTimeout(prev);
    btn.classList.add("is-sounding");
    activeTimers.set(
      btn,
      window.setTimeout(function () {
        btn.classList.remove("is-sounding");
        activeTimers.delete(btn);
      }, ms || 420)
    );
  }

  function clearSounding() {
    activeTimers.forEach(function (timer, btn) {
      window.clearTimeout(timer);
      btn.classList.remove("is-sounding");
    });
    activeTimers.clear();
  }

  function clearChordSelection() {
    clearSounding();
    keys.forEach(function (k) {
      k.classList.remove("is-chord", "is-root");
    });
    chordBtns.forEach(function (b) {
      b.classList.remove("is-active");
      b.setAttribute("aria-pressed", "false");
    });
  }

  function setReadout(text) {
    if (readout) readout.textContent = text;
  }

  function triggerKey(btn) {
    const midi = Number(btn.dataset.midi);
    if (!Number.isFinite(midi)) return;
    clearChordSelection();
    playReed(midi, 0.72, 0, 1);
    flashKey(btn, 420);
    setReadout(btn.dataset.note || "");
  }

  function triggerChord(chordBtn) {
    const name = chordBtn.dataset.chord || "";
    const notes = (chordBtn.dataset.notes || "").split(",").map(Number).filter(Number.isFinite);
    const rootMidi = Number(chordBtn.dataset.root);
    if (!notes.length) return;

    clearChordSelection();
    chordBtn.classList.add("is-active");
    chordBtn.setAttribute("aria-pressed", "true");

    const noteNames = [];
    const scale = Math.min(1, 1.35 / Math.sqrt(notes.length));
    notes.forEach(function (midi, idx) {
      const btn = keyByMidi.get(midi);
      if (btn) {
        btn.classList.add("is-chord");
        if (midi === rootMidi) btn.classList.add("is-root");
        flashKey(btn, 900);
        if (btn.dataset.note) noteNames.push(btn.dataset.note);
      }
      playReed(midi, 1.15, idx * 0.022, scale);
    });

    setReadout(name + " · " + noteNames.join(" "));
  }

  keys.forEach(function (btn) {
    btn.addEventListener("pointerdown", function (event) {
      if (event.button && event.button !== 0) return;
      dragging = true;
      lastDraggedMidi = Number(btn.dataset.midi);
      triggerKey(btn);
    });

    btn.addEventListener("pointerenter", function () {
      if (dragging) {
        const midi = Number(btn.dataset.midi);
        if (midi !== lastDraggedMidi) {
          lastDraggedMidi = midi;
          triggerKey(btn);
        }
      } else if (btn.dataset.note && !root.querySelector(".home-bayan__chord.is-active")) {
        setReadout(btn.dataset.note);
      }
    });

    btn.addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        triggerKey(btn);
      }
    });
  });

  window.addEventListener("pointerup", function () {
    dragging = false;
    lastDraggedMidi = null;
  });

  chordBtns.forEach(function (chordBtn) {
    chordBtn.addEventListener("click", function () {
      triggerChord(chordBtn);
    });
  });
})();
