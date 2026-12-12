#!/usr/bin/env node
"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const sandbox = { console };
sandbox.window = sandbox;
sandbox.self = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root, "assets/js/steven-universe/data.js"), "utf8"), sandbox);

const D = sandbox.StevenUniverseData;
assert.ok(D, "StevenUniverseData exports on window");
assert.equal(D.BARS.length, 20, "Full study has 20 bars (Theme + Bridge + Hero Tag)");

// Verify every bar across all 12 major transpositions.
let checked = 0;
for (let tonic = 0; tonic < 12; tonic++) {
  const cols = D.stradellaColumns(tonic);
  assert.equal(cols.length, 8, "Stradella window has 8 contiguous columns");
  assert.equal(cols.filter((c) => c.isTonic).length, 1, "Exactly one tonic column");

  const full = D.resolveSection("full", tonic);
  assert.equal(full.length, 20);
  for (let i = 0; i < full.length; i++) {
    const spec = D.BARS[i];
    const bar = full[i];
    assert.ok(bar.bassColDelta >= D.WINDOW_MIN && bar.bassColDelta <= D.WINDOW_MAX, `Bar ${bar.bar} bass stays inside 8-column Stradella window`);
    assert.ok(bar.chordColDelta >= D.WINDOW_MIN && bar.chordColDelta <= D.WINDOW_MAX, `Bar ${bar.bar} chord stays inside 8-column Stradella window`);
    const expectedBassPc = (tonic + spec.bassOffset) % 12;
    assert.equal(bar.bassPc, expectedBassPc, `Tonic ${tonic} bar ${bar.bar} bass pitch class matches offset`);
    const expectedRootPc = (tonic + spec.rootOffset) % 12;
    assert.equal(bar.rootPc, expectedRootPc, `Tonic ${tonic} bar ${bar.bar} root pitch class matches offset`);
    assert.equal(bar.chordPcs.length, 3, `Bar ${bar.bar} Stradella button plays 3 chord tones`);

    // Verify extended Stradella combo voicings (m7 and maj7) produce exact target 4-note pitch sets.
    if (spec.suffix === "m7") {
      const actual = new Set([bar.bassPc, ...bar.chordPcs]);
      const expected = new Set([0, 3, 7, 10].map((iv) => (expectedRootPc + iv) % 12));
      assert.deepEqual(actual, expected, `Tonic ${tonic} bar ${bar.bar} Stradella combo forms exact m7 chord`);
    }
    if (spec.suffix === "maj7") {
      const actual = new Set([bar.bassPc, ...bar.chordPcs]);
      const expected = new Set([0, 4, 7, 11].map((iv) => (expectedRootPc + iv) % 12));
      assert.deepEqual(actual, expected, `Tonic ${tonic} bar ${bar.bar} Stradella combo forms exact maj7 chord`);
    }
    checked++;
  }
}

// Verify G-major (TV theme) specifics.
const gmaj = D.resolveSection("full", 7);
assert.equal(gmaj[0].displayChord, "G");
assert.equal(gmaj[1].displayChord, "B7");
assert.equal(gmaj[2].displayChord, "C");
assert.equal(gmaj[3].displayChord, "Cm");
assert.equal(gmaj[8].displayChord, "F");
assert.equal(gmaj[9].displayChord, "E7");
assert.equal(gmaj[10].displayChord, "Am");
assert.equal(gmaj[11].displayChord, "C");
assert.equal(gmaj[14].displayChord, "A7");
assert.equal(gmaj[15].displayChord, "D7");
assert.equal(gmaj[16].displayChord, "Am7");
assert.equal(gmaj[16].chordButtonLabel, "CM", "Am7 uses A bass + CM Stradella combo");
assert.equal(gmaj[17].displayChord, "Bm7");
assert.equal(gmaj[17].bassRow, "cb", "Bm7 uses B counterbass above G");
assert.equal(gmaj[17].chordButtonLabel, "DM", "Bm7 uses B counterbass + DM Stradella combo");
assert.equal(gmaj[19].displayChord, "Gmaj7");
assert.equal(gmaj[19].chordButtonLabel, "Bm", "Gmaj7 uses G bass + Bm Stradella combo");

// Verify F-major (pilot / extended ukulele) transposition.
const fmaj = D.resolveSection("theme", 5);
assert.equal(fmaj[0].displayChord, "F");
assert.equal(fmaj[1].displayChord, "A7");
assert.equal(fmaj[2].displayChord, "B\u266D");
assert.equal(fmaj[3].displayChord, "B\u266Dm");

// Verify generated MusicXML drill (structure, beat totals, Stradella register split).
const xml = D.generatePracticeMusicXml({ tonicPc: 7, sectionId: "theme", bpm: 88 });
assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'), "Valid XML header");
const measures = xml.match(/<measure number="\d+">[\s\S]*?<\/measure>/g) || [];
assert.equal(measures.length, 8, "TV Theme drill exports 8 measures");
assert.ok(xml.includes("<bar-style>light-heavy</bar-style>"), "Ends with final barline");

const STEP_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
measures.forEach((m, idx) => {
  const notes = m.match(/<note>[\s\S]*?<\/note>/g) || [];
  let v1 = 0;
  let v5 = 0;
  notes.forEach((n) => {
    const dur = Number(n.match(/<duration>(\d+)<\/duration>/)[1]);
    const voice = n.match(/<voice>(\d+)<\/voice>/)[1];
    const staff = Number(n.match(/<staff>(\d+)<\/staff>/)[1]);
    if (voice === "1") {
      v1 += dur;
      return;
    }
    if (voice === "5") {
      const startPos = v5;
      v5 += dur;
      assert.equal(staff, 2);
      if (n.includes("<rest/>")) return;
      const step = n.match(/<step>([A-G])<\/step>/)[1];
      const alterMatch = n.match(/<alter>(-?\d+)<\/alter>/);
      const alter = alterMatch ? Number(alterMatch[1]) : 0;
      const oct = Number(n.match(/<octave>(\d+)<\/octave>/)[1]);
      const midi = (oct + 1) * 12 + STEP_PC[step] + alter;
      // Bass hits land on slot 0 (beat 1) and slot 6 (beat 4) < MIDI 50; chord buttons >= MIDI 50.
      if (startPos === 0 || startPos === 6) {
        assert.ok(midi < 50, `Measure ${idx + 1} slot ${startPos} bass MIDI ${midi} < 50`);
      } else {
        assert.ok(midi >= 50, `Measure ${idx + 1} slot ${startPos} chord MIDI ${midi} >= 50`);
      }
    }
  });
  assert.equal(v1, 8, `Measure ${idx + 1} voice 1 sums to 8 divisions (4/4)`);
  assert.equal(v5, 8, `Measure ${idx + 1} voice 5 sums to 8 divisions (4/4)`);
});

console.log(`Steven Universe study verified: ${checked} transposed bars across 12 keys + 8-bar Stradella MusicXML`);
