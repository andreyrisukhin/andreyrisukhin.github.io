#!/usr/bin/env node
"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.resolve(__dirname, "../assets/js/tactus/loop-player.js"), "utf8");
const sandbox = { console };
sandbox.self = sandbox;
vm.runInNewContext(source, sandbox);
const LP = sandbox.Tactus.loopPlayer;
assert.ok(LP, "Tactus.loopPlayer exports on self");

// 1. WAV encoding produces valid 16-bit mono RIFF/WAVE header and sample payload.
const samples = new Float32Array([0, 0.5, -0.5, 1.5, -1.5]);
const wav = LP.encodeWav(samples, 22050);
assert.equal(wav.length, 44 + samples.length * 2, "WAV byte length matches 44-byte header + 16-bit PCM");
const header = String.fromCharCode(...wav.slice(0, 4)) + String.fromCharCode(...wav.slice(8, 12));
assert.equal(header, "RIFFWAVE", "WAV header has RIFF and WAVE magic bytes");
const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
assert.equal(view.getUint16(22, true), 1, "Mono channel count");
assert.equal(view.getUint32(24, true), 22050, "Sample rate matches 22050 Hz");
assert.equal(view.getInt16(44 + 6, true), 0x7fff, "Positive sample > 1 clamps cleanly");
assert.equal(view.getInt16(44 + 8, true), -0x8000, "Negative sample < -1 clamps cleanly");

// 2. Overlap-add tail folding merges release tail back onto loop start for click-free wrap.
const raw = new Float32Array([0.2, 0.1, 0.0, 0.0, 0.3, 0.25]);
const folded = LP.foldLoopTail(raw, 4);
assert.equal(folded.length, 4);
assert.ok(Math.abs(folded[0] - 0.5) < 1e-6, "Tail frame 0 adds onto loop frame 0");
assert.ok(Math.abs(folded[1] - 0.35) < 1e-6, "Tail frame 1 adds onto loop frame 1");
assert.equal(folded[2], 0);

// 3. Time-to-position mapping wraps cleanly across loop boundaries with zero drift.
const stepSec = 0.25; // 120 BPM eighth note
const pos = (t) => {
  const p = LP.positionFromTime(t, 24, 8, stepSec);
  return { barIdx: p.barIdx, slotIdx: p.slotIdx };
};
assert.deepEqual(pos(0.0), { barIdx: 0, slotIdx: 0 });
assert.deepEqual(pos(2.0), { barIdx: 1, slotIdx: 0 });
assert.deepEqual(pos(47.75), { barIdx: 23, slotIdx: 7 });
assert.deepEqual(pos(48.0), { barIdx: 0, slotIdx: 0 }, "Wraps cleanly at 48s loop boundary");

// 4. Media Session wiring registers metadata and play/pause/stop handlers.
const actions = {};
const msRoot = {
  navigator: {
    mediaSession: {
      metadata: null,
      playbackState: "none",
      setActionHandler(name, fn) {
        actions[name] = fn;
      },
    },
  },
  MediaMetadata: function (info) {
    this.title = info.title;
    this.artist = info.artist;
    this.artwork = info.artwork;
  },
};
const msSandbox = { console, self: msRoot };
vm.runInNewContext(source, msSandbox);
msRoot.Tactus.loopPlayer.updateMediaSession(
  { title: "Libertango — Am (120 BPM)", artist: "Bayan Notebook", artwork: "/assets/img/music/libertango-og.png" },
  { play: () => {}, pause: () => {}, stop: () => {} },
  "playing"
);
assert.equal(msRoot.navigator.mediaSession.metadata.title, "Libertango — Am (120 BPM)");
assert.equal(msRoot.navigator.mediaSession.playbackState, "playing");
assert.equal(typeof actions.play, "function");
assert.equal(typeof actions.pause, "function");
assert.equal(typeof actions.stop, "function");

console.log("Tactus loop-player tests passed (WAV, tail wrap, time mapping, Media Session)");
