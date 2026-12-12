/*
 * Tactus background loop player:
 * Renders a looping accompaniment section offline via OfflineAudioContext into a
 * seamless 16-bit PCM WAV Blob and plays it through a native <audio playsinline loop>
 * element with Media Session metadata + controls.
 *
 * Why: browser tabs throttle setInterval to >= 1 Hz in the background, and iOS
 * Safari suspends pure Web Audio when switching apps or locking the screen.
 * Native <audio loop> runs in OS CoreAudio / media pipelines with zero timer
 * jitter, zero catch-up stutter on tab return, and native Lock Screen / AirPods
 * / Control Center play-pause support.
 */
(function (root, factory) {
  const mod = factory(root);
  if (typeof module === "object" && module.exports) module.exports = mod;
  else (root.Tactus = root.Tactus || {}).loopPlayer = mod;
})(typeof self !== "undefined" ? self : this, function (root) {
  "use strict";

  const SILENT_WAV_URI = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
  const DEFAULT_SAMPLE_RATE = 22050;
  const TAIL_SEC = 0.4;

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  // Fold the trailing release tail past loopFrames back onto the start of the
  // loop so <audio loop> wraps around with zero click and natural note decay.
  function foldLoopTail(rendered, loopFrames) {
    const out = new Float32Array(loopFrames);
    const copyLen = Math.min(rendered.length, loopFrames);
    for (let i = 0; i < copyLen; i++) out[i] = rendered[i];
    const tailLen = Math.min(Math.max(0, rendered.length - loopFrames), loopFrames);
    for (let i = 0; i < tailLen; i++) {
      out[i] += rendered[loopFrames + i];
    }
    // Gentle soft-clip guard after tail addition.
    for (let i = 0; i < loopFrames; i++) {
      const s = out[i];
      if (s > 0.98) out[i] = 0.98;
      else if (s < -0.98) out[i] = -0.98;
    }
    return out;
  }

  // Encode mono Float32 PCM samples [-1, 1] into a standard 16-bit PCM WAV Uint8Array.
  function encodeWav(samples, sampleRate) {
    const numSamples = samples.length;
    const dataBytes = numSamples * 2;
    const buffer = new ArrayBuffer(44 + dataBytes);
    const view = new DataView(buffer);

    function writeStr(offset, str) {
      for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
    }

    writeStr(0, "RIFF");
    view.setUint32(4, 36 + dataBytes, true);
    writeStr(8, "WAVE");
    writeStr(12, "fmt ");
    view.setUint32(16, 16, true); // PCM chunk size
    view.setUint16(20, 1, true); // PCM format
    view.setUint16(22, 1, true); // Mono
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true); // Byte rate
    view.setUint16(32, 2, true); // Block align
    view.setUint16(34, 16, true); // Bits per sample
    writeStr(36, "data");
    view.setUint32(40, dataBytes, true);

    let offset = 44;
    for (let i = 0; i < numSamples; i++) {
      const clamped = Math.max(-1, Math.min(1, samples[i]));
      view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
      offset += 2;
    }
    return new Uint8Array(buffer);
  }

  function positionFromTime(currentTime, barCount, slotsPerBar, stepSec) {
    const totalSlots = Math.max(1, barCount * slotsPerBar);
    const loopDur = totalSlots * stepSec;
    if (!(loopDur > 0)) return { barIdx: 0, slotIdx: 0 };
    const wrapped = ((currentTime % loopDur) + loopDur) % loopDur;
    const globalSlot = Math.floor(wrapped / stepSec) % totalSlots;
    return {
      barIdx: Math.floor(globalSlot / slotsPerBar) % Math.max(1, barCount),
      slotIdx: globalSlot % slotsPerBar,
    };
  }

  function scheduleReedNote(ctx, dest, midi, when, duration, gainVal) {
    const freq = midiToFreq(midi);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, when);
    env.gain.exponentialRampToValueAtTime(Math.max(gainVal, 0.0002), when + 0.008);
    env.gain.exponentialRampToValueAtTime(Math.max(gainVal * 0.72, 0.0002), when + duration * 0.8);
    env.gain.exponentialRampToValueAtTime(0.0001, when + duration + 0.045);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = Math.min(freq * 4.5, 2800);
    filter.Q.value = 0.7;

    env.connect(filter);
    filter.connect(dest);

    const osc1 = ctx.createOscillator();
    osc1.type = "sawtooth";
    osc1.frequency.value = freq;
    const g1 = ctx.createGain();
    g1.gain.value = 0.45;
    osc1.connect(g1);
    g1.connect(env);

    const osc2 = ctx.createOscillator();
    osc2.type = "triangle";
    osc2.frequency.value = freq * 2;
    const g2 = ctx.createGain();
    g2.gain.value = 0.2;
    osc2.connect(g2);
    g2.connect(env);

    const stopAt = when + duration + 0.06;
    osc1.start(when);
    osc1.stop(stopAt);
    osc2.start(when);
    osc2.stop(stopAt);
  }

  function scheduleSampledNote(ctx, dest, buffers, midi, when, duration, gainVal) {
    const buffer = buffers && buffers[midi];
    if (!buffer) return false;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const env = ctx.createGain();
    // Soundfont accordion buffers are quieter than raw oscillators (+6 dB bus trim).
    const peak = Math.min(1.8, gainVal * 9.5);
    const release = 0.14;
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(peak, when + 0.01);
    env.gain.setValueAtTime(peak * 0.9, when + duration);
    env.gain.exponentialRampToValueAtTime(0.0001, when + duration + release);
    src.connect(env);
    env.connect(dest);
    src.start(when);
    src.stop(when + duration + release + 0.02);
    return true;
  }

  function scheduleClick(ctx, dest, when, isAccent, isDownbeat) {
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.value = isDownbeat ? 1320 : isAccent ? 990 : 620;
    const peak = isDownbeat ? 0.14 : isAccent ? 0.1 : 0.032;
    env.gain.setValueAtTime(0.0001, when);
    env.gain.exponentialRampToValueAtTime(peak, when + 0.003);
    env.gain.exponentialRampToValueAtTime(0.0001, when + 0.045);
    osc.connect(env);
    env.connect(dest);
    osc.start(when);
    osc.stop(when + 0.055);
  }

  function updateMediaSession(meta, handlers, playbackState) {
    const nav = root.navigator;
    if (!nav || !nav.mediaSession) return;
    try {
      if (meta && typeof root.MediaMetadata === "function") {
        const artwork = meta.artwork ? [{ src: meta.artwork, sizes: "1200x630", type: "image/png" }] : [];
        nav.mediaSession.metadata = new root.MediaMetadata({
          title: meta.title || "Bayan Study",
          artist: meta.artist || "Bayan Notebook",
          album: meta.album || "andrey.risukh.in",
          artwork: artwork,
        });
      }
      if (playbackState) {
        nav.mediaSession.playbackState = playbackState;
      }
      if (handlers) {
        ["play", "pause", "stop"].forEach(function (action) {
          try {
            nav.mediaSession.setActionHandler(action, handlers[action] || null);
          } catch (_) {
            /* unsupported action */
          }
        });
      }
    } catch (_) {
      /* ignore */
    }
  }

  /*
   * Creates a background-safe loop player backed by OfflineAudioContext + <audio loop>.
   *
   * options:
   *   - getSpec(): returns {
   *       bars: Array,
   *       slotsPerBar: 8,
   *       bpm: number,
   *       scheduleSlot(ctx, dest, bar, slotIdx, when, stepSec, helpers),
   *       metadata: { title, artist, album, artwork }
   *     }
   *   - onPosition(barIdx, slotIdx): called to update UI highlights
   *   - onStateChange(playing): called when native controls (e.g. Lock Screen) play/pause
   */
  function create(options) {
    const opts = options || {};
    let audioEl = null;
    let audioUnlocked = false;
    let swapDepth = 0;
    let currentBlobUrl = null;
    let playing = false;
    let renderToken = 0;
    let rafId = null;
    let visHandler = null;
    let fallbackTimer = null;
    let fallbackNextTime = 0;
    let fallbackGlobalSlot = 0;
    let activeMeta = { barCount: 1, slotsPerBar: 8, stepSec: 0.25, loopDur: 2 };
    let lastBarIdx = -1;
    let lastSlotIdx = -1;

    function supportsOfflineLoop() {
      const Offline = root.OfflineAudioContext || root.webkitOfflineAudioContext;
      return !!(
        Offline &&
        root.document &&
        typeof root.document.createElement === "function" &&
        typeof root.Blob === "function" &&
        root.URL &&
        typeof root.URL.createObjectURL === "function"
      );
    }

    function ensureAudioEl() {
      if (audioEl) return audioEl;
      audioEl = root.document.createElement("audio");
      audioEl.setAttribute("playsinline", "");
      audioEl.setAttribute("webkit-playsinline", "");
      audioEl.loop = true;
      audioEl.preload = "auto";
      audioEl.addEventListener("pause", function () {
        // Ignore transient pauses during src swaps or silent gesture priming; sync only on OS controls.
        if (!playing || swapDepth > 0 || !currentBlobUrl) return;
        playing = false;
        stopUiSync();
        updateMediaSession(null, null, "paused");
        if (typeof opts.onStateChange === "function") opts.onStateChange(false);
      });
      audioEl.addEventListener("play", function () {
        if (swapDepth > 0 || !currentBlobUrl) return;
        if (!playing) {
          playing = true;
          startUiSync();
          updateMediaSession(null, null, "playing");
          if (typeof opts.onStateChange === "function") opts.onStateChange(true);
        }
      });
      return audioEl;
    }

    function primeAudioElInGesture() {
      if (!supportsOfflineLoop()) return;
      const el = ensureAudioEl();
      if (audioUnlocked) return;
      swapDepth++;
      try {
        el.src = SILENT_WAV_URI;
        const p = el.play();
        if (p && typeof p.then === "function") {
          p.then(function () {
            audioUnlocked = true;
            swapDepth = Math.max(0, swapDepth - 1);
          }).catch(function () {
            swapDepth = Math.max(0, swapDepth - 1);
          });
        } else {
          audioUnlocked = true;
          swapDepth = Math.max(0, swapDepth - 1);
        }
      } catch (_) {
        swapDepth = Math.max(0, swapDepth - 1);
      }
    }

    function revokeBlob() {
      if (currentBlobUrl && root.URL && typeof root.URL.revokeObjectURL === "function") {
        try {
          root.URL.revokeObjectURL(currentBlobUrl);
        } catch (_) {
          /* ignore */
        }
      }
      currentBlobUrl = null;
    }

    function emitPosition(barIdx, slotIdx, force) {
      if (!force && barIdx === lastBarIdx && slotIdx === lastSlotIdx) return;
      lastBarIdx = barIdx;
      lastSlotIdx = slotIdx;
      if (typeof opts.onPosition === "function") opts.onPosition(barIdx, slotIdx);
    }

    function syncUiFromAudio(force) {
      if (!playing || !audioEl) return;
      const pos = positionFromTime(audioEl.currentTime || 0, activeMeta.barCount, activeMeta.slotsPerBar, activeMeta.stepSec);
      emitPosition(pos.barIdx, pos.slotIdx, force);
    }

    function startUiSync() {
      stopUiSync();
      const loop = function () {
        if (!playing) return;
        syncUiFromAudio(false);
        if (typeof root.requestAnimationFrame === "function") {
          rafId = root.requestAnimationFrame(loop);
        }
      };
      if (typeof root.requestAnimationFrame === "function") {
        rafId = root.requestAnimationFrame(loop);
      }
      if (root.document && typeof root.document.addEventListener === "function") {
        visHandler = function () {
          if (root.document.visibilityState === "visible" && playing) {
            syncUiFromAudio(true);
          }
        };
        root.document.addEventListener("visibilitychange", visHandler);
      }
    }

    function stopUiSync() {
      if (rafId != null && typeof root.cancelAnimationFrame === "function") {
        root.cancelAnimationFrame(rafId);
      }
      rafId = null;
      if (visHandler && root.document && typeof root.document.removeEventListener === "function") {
        root.document.removeEventListener("visibilitychange", visHandler);
      }
      visHandler = null;
    }

    function stopFallback() {
      if (fallbackTimer) {
        clearInterval(fallbackTimer);
        fallbackTimer = null;
      }
    }

    function renderLoopWav(spec) {
      const Offline = root.OfflineAudioContext || root.webkitOfflineAudioContext;
      const sampleRate = DEFAULT_SAMPLE_RATE;
      const slotsPerBar = spec.slotsPerBar || 8;
      const stepSec = 30 / spec.bpm;
      const totalSlots = spec.bars.length * slotsPerBar;
      const loopDur = totalSlots * stepSec;
      const loopFrames = Math.max(1, Math.round(loopDur * sampleRate));
      const totalFrames = loopFrames + Math.round(TAIL_SEC * sampleRate);

      const offCtx = new Offline(1, totalFrames, sampleRate);
      const master = offCtx.createGain();
      master.gain.value = 0.92;
      const limiter = offCtx.createDynamicsCompressor();
      limiter.threshold.value = -6;
      limiter.knee.value = 3;
      limiter.ratio.value = 12;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.15;
      master.connect(limiter);
      limiter.connect(offCtx.destination);

      const helpers = {
        playNote: function (midi, when, duration, gainVal, buffers) {
          if (!scheduleSampledNote(offCtx, master, buffers, midi, when, duration, gainVal)) {
            scheduleReedNote(offCtx, master, midi, when, duration, gainVal);
          }
        },
        playClick: function (when, isAccent, isDownbeat) {
          scheduleClick(offCtx, master, when, isAccent, isDownbeat);
        },
      };

      for (let b = 0; b < spec.bars.length; b++) {
        const bar = spec.bars[b];
        for (let s = 0; s < slotsPerBar; s++) {
          const when = (b * slotsPerBar + s) * stepSec;
          spec.scheduleSlot(offCtx, master, bar, s, when, stepSec, helpers);
        }
      }

      const startPromise = offCtx.startRendering();
      const renderedPromise =
        startPromise && typeof startPromise.then === "function"
          ? startPromise
          : new Promise(function (resolve) {
              offCtx.oncomplete = function (ev) {
                resolve(ev.renderedBuffer);
              };
            });

      return renderedPromise.then(function (audioBuffer) {
        const folded = foldLoopTail(audioBuffer.getChannelData(0), loopFrames);
        const wavBytes = encodeWav(folded, sampleRate);
        const blob = new root.Blob([wavBytes], { type: "audio/wav" });
        return {
          blobUrl: root.URL.createObjectURL(blob),
          barCount: spec.bars.length,
          slotsPerBar: slotsPerBar,
          stepSec: stepSec,
          loopDur: loopDur,
        };
      });
    }

    function startFallbackLookahead(spec, startBarIdx, startSlotIdx) {
      stopFallback();
      const audio = root.Tactus && root.Tactus.audio;
      if (!audio) return;
      const ctx = audio.unlock ? audio.unlock() : audio.context();
      const dest = audio.output("synth");
      const slotsPerBar = spec.slotsPerBar || 8;
      const stepSec = 30 / spec.bpm;
      const totalSlots = spec.bars.length * slotsPerBar;
      fallbackGlobalSlot = ((startBarIdx || 0) * slotsPerBar + (startSlotIdx || 0)) % totalSlots;
      fallbackNextTime = Math.max(ctx.currentTime || 0, 0) + 0.03;

      const helpers = {
        playNote: function (midi, when, duration, gainVal, buffers) {
          if (!scheduleSampledNote(ctx, dest, buffers, midi, when, duration, gainVal)) {
            scheduleReedNote(ctx, dest, midi, when, duration, gainVal);
          }
        },
        playClick: function (when, isAccent, isDownbeat) {
          scheduleClick(ctx, dest, when, isAccent, isDownbeat);
        },
      };

      const pump = function () {
        if (!playing) return;
        const horizon = (ctx.currentTime || 0) + 1.5;
        while (fallbackNextTime < horizon) {
          const b = Math.floor(fallbackGlobalSlot / slotsPerBar) % spec.bars.length;
          const s = fallbackGlobalSlot % slotsPerBar;
          spec.scheduleSlot(ctx, dest, spec.bars[b], s, fallbackNextTime, stepSec, helpers);
          fallbackGlobalSlot = (fallbackGlobalSlot + 1) % totalSlots;
          fallbackNextTime += stepSec;
        }
        const curSlot = (fallbackGlobalSlot - 1 + totalSlots) % totalSlots;
        emitPosition(Math.floor(curSlot / slotsPerBar), curSlot % slotsPerBar, false);
      };

      pump();
      fallbackTimer = setInterval(pump, 200);
    }

    function wireMediaSession(spec) {
      updateMediaSession(
        spec.metadata,
        {
          play: function () {
            if (!playing) start(lastBarIdx >= 0 ? lastBarIdx : 0, 0);
          },
          pause: function () {
            if (playing) stop();
          },
          stop: function () {
            if (playing) stop();
          },
        },
        "playing"
      );
    }

    function start(startBarIdx, startSlotIdx) {
      const spec = opts.getSpec();
      if (!spec || !spec.bars || !spec.bars.length) return;
      const audio = root.Tactus && root.Tactus.audio;
      if (audio) {
        if (audio.unlock) audio.unlock();
        else if (audio.context) audio.context();
      }

      playing = true;
      const bIdx = Math.max(0, Math.min(spec.bars.length - 1, startBarIdx || 0));
      const sIdx = Math.max(0, Math.min((spec.slotsPerBar || 8) - 1, startSlotIdx || 0));
      emitPosition(bIdx, sIdx, true);
      wireMediaSession(spec);

      if (!supportsOfflineLoop()) {
        startFallbackLookahead(spec, bIdx, sIdx);
        return;
      }

      primeAudioElInGesture();
      const token = ++renderToken;
      renderLoopWav(spec)
        .then(function (rendered) {
          if (!playing || token !== renderToken) {
            if (root.URL && typeof root.URL.revokeObjectURL === "function") {
              root.URL.revokeObjectURL(rendered.blobUrl);
            }
            return;
          }
          const el = ensureAudioEl();
          swapDepth++;
          revokeBlob();
          currentBlobUrl = rendered.blobUrl;
          activeMeta = rendered;
          el.loop = true;
          el.src = rendered.blobUrl;
          const targetSec = (bIdx * rendered.slotsPerBar + sIdx) * rendered.stepSec;
          const finishSwap = function () {
            swapDepth = Math.max(0, swapDepth - 1);
          };
          const startPlay = function () {
            if (targetSec > 0.01) {
              try {
                el.currentTime = targetSec % rendered.loopDur;
              } catch (_) {
                /* ignore */
              }
            }
            const p = el.play();
            if (p && typeof p.then === "function") {
              p.then(function () {
                finishSwap();
                startUiSync();
              }).catch(function () {
                finishSwap();
                // If <audio>.play() is blocked in a restricted environment, fall back cleanly.
                if (playing) startFallbackLookahead(spec, bIdx, sIdx);
              });
            } else {
              finishSwap();
              startUiSync();
            }
          };
          if (el.readyState >= 1) startPlay();
          else {
            el.addEventListener("loadedmetadata", startPlay, { once: true });
            el.load();
          }
        })
        .catch(function () {
          if (playing && token === renderToken) startFallbackLookahead(spec, bIdx, sIdx);
        });
    }

    function refresh(preservePosition) {
      if (!playing) return;
      const barIdx = preservePosition && lastBarIdx >= 0 ? lastBarIdx : 0;
      const slotIdx = preservePosition && lastSlotIdx >= 0 ? lastSlotIdx : 0;
      start(barIdx, slotIdx);
    }

    function seekToBar(barIdx) {
      const spec = opts.getSpec();
      if (!spec || !spec.bars || !spec.bars.length) return;
      const clamped = Math.max(0, Math.min(spec.bars.length - 1, barIdx));
      if (!playing) {
        emitPosition(clamped, -1, true);
        return;
      }
      if (audioEl && currentBlobUrl && activeMeta.loopDur > 0) {
        const target = (clamped * activeMeta.slotsPerBar * activeMeta.stepSec) % activeMeta.loopDur;
        try {
          audioEl.currentTime = target;
        } catch (_) {
          /* ignore */
        }
        emitPosition(clamped, 0, true);
      } else {
        start(clamped, 0);
      }
    }

    function stop() {
      renderToken++;
      playing = false;
      stopUiSync();
      stopFallback();
      if (audioEl) {
        swapDepth++;
        try {
          audioEl.pause();
        } catch (_) {
          /* ignore */
        }
        swapDepth = Math.max(0, swapDepth - 1);
      }
      updateMediaSession(null, null, "paused");
    }

    function isPlaying() {
      return playing;
    }

    return {
      start: start,
      stop: stop,
      refresh: refresh,
      seekToBar: seekToBar,
      isPlaying: isPlaying,
    };
  }

  return {
    create: create,
    encodeWav: encodeWav,
    foldLoopTail: foldLoopTail,
    positionFromTime: positionFromTime,
    scheduleReedNote: scheduleReedNote,
    scheduleSampledNote: scheduleSampledNote,
    scheduleClick: scheduleClick,
    updateMediaSession: updateMediaSession,
  };
});
