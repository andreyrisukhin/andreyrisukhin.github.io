/* Quiet inline playable B-system bayan dot cluster for the homepage.
 * Zero network fetches; Web Audio reed voice initializes lazily on first click.
 * Also exports createPlayTracker for DNT-safe Umami instrumentation & unit tests.
 */
(function () {
  "use strict";

  function createPlayTracker(source, send, isDnt) {
    let started = false;
    let flushed = false;
    let notes = 0;
    let chords = 0;

    function record(kind, value) {
      if (isDnt && isDnt()) return;
      if (kind === "chord") chords += 1;
      else notes += 1;

      if (!started) {
        started = true;
        send("bayan-play", {
          source: source,
          kind: kind === "chord" ? "chord" : "note",
          first: String(value || ""),
        });
      }
    }

    function flush() {
      if (flushed || (!notes && !chords) || (isDnt && isDnt())) return;
      flushed = true;
      send("bayan-session", {
        source: source,
        notes: notes,
        chords: chords,
      });
    }

    return { record: record, flush: flush };
  }

  if (typeof module === "object" && module.exports) {
    module.exports = { createPlayTracker: createPlayTracker };
    return;
  }

  const root = document.querySelector("[data-home-bayan]");
  if (!root) return;

  const isDnt = () => navigator.doNotTrack === "1" || window.doNotTrack === "1";
  const sendUmami = (name, payload) => {
    if (window.umami && typeof window.umami.track === "function") {
      window.umami.track(name, payload);
    }
  };
  const tracker = createPlayTracker("home", sendUmami, isDnt);

  window.addEventListener("pagehide", tracker.flush);
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") tracker.flush();
  });

  const readout = root.querySelector("[data-bayan-readout]");
  const keys = Array.from(root.querySelectorAll(".home-bayan__key"));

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
  function playReed(midi) {
    const audio = ensureAudio();
    if (!audio || !bus) return;

    const now = audio.currentTime;
    const dur = 0.68;
    const freq = midiToFreq(midi);

    const env = audio.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.26, now + 0.022);
    env.gain.exponentialRampToValueAtTime(0.18, now + 0.16);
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

  function flashKey(btn) {
    const prev = activeTimers.get(btn);
    if (prev) window.clearTimeout(prev);
    btn.classList.add("is-sounding");
    activeTimers.set(
      btn,
      window.setTimeout(function () {
        btn.classList.remove("is-sounding");
        activeTimers.delete(btn);
      }, 380)
    );
  }

  function triggerKey(btn) {
    const midi = Number(btn.dataset.midi);
    if (!Number.isFinite(midi)) return;
    const note = btn.dataset.note || "";
    playReed(midi);
    flashKey(btn);
    tracker.record("note", note);
    if (readout && note) readout.textContent = "B-system bayan · " + note;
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
})();
