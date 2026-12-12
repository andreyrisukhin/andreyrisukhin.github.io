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
vm.runInContext(fs.readFileSync(path.join(root, "assets/js/libertango/data.js"), "utf8"), sandbox);

const D = sandbox.LibertangoData;
assert.ok(D, "LibertangoData exports on window");
assert.equal(D.BARS.length, 24, "Full form has 24 bars (A1 + A2 + B)");

// Verify every bar across all 12 minor transpositions.
let checked = 0;
for (let tonic = 0; tonic < 12; tonic++) {
  const cols = D.stradellaColumns(tonic);
  assert.equal(cols.length, 8, "Stradella window has 8 contiguous columns");
  assert.equal(cols.filter((c) => c.isTonic).length, 1, "Exactly one tonic column");

  const full = D.resolveSection("full", tonic);
  assert.equal(full.length, 24);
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
    assert.ok(bar.bassFinger >= 2 && bar.bassFinger <= 5, `Bar ${bar.bar} has valid Stradella bass finger`);
    assert.ok(bar.chordFinger >= 2 && bar.chordFinger <= 5, `Bar ${bar.bar} has valid Stradella chord finger`);

    // Symmetrical diminished shortcuts must contain valid chord tones of the written diminished 7th.
    if (spec.suffix === "dim7") {
      const dimSet = new Set([0, 3, 6, 9].map((iv) => (expectedRootPc + iv) % 12));
      for (const pc of bar.chordPcs) {
        assert.ok(dimSet.has(pc), `Bar ${bar.bar} symmetrical d7 button tone ${pc} belongs to dim7 chord`);
      }
    }
    checked++;
  }
}

// Verify A-minor specifics.
const am = D.resolveSection("full", 9);
assert.equal(am[0].displayChord, "Am");
assert.equal(am[2].displayChord, "B7/A");
assert.equal(am[4].displayChord, "Dm6/A");
assert.equal(am[8].displayChord, "Am7/G");
assert.equal(am[10].displayChord, "F\u266Fdim7");
assert.equal(am[10].bassRow, "cb", "F# uses counterbass row above D");
assert.equal(am[10].chordButtonLabel, "Ad7", "F#dim7 uses symmetrical Ad7 shortcut");
assert.equal(am[12].displayChord, "Fdim7");
assert.equal(am[12].chordButtonLabel, "Dd7", "Fdim7 uses symmetrical Dd7 shortcut");
assert.equal(am[14].displayChord, "E7");
assert.equal(am[16].displayChord, "Gm6");
assert.equal(am[18].displayChord, "Dm");
assert.equal(am[22].displayChord, "C");
assert.equal(am[23].displayChord, "E7");
assert.equal(am[2].bassFinger, 4);
assert.equal(am[2].chordFinger, 2);
assert.equal(am[4].bassFinger, 2, "Dm6/A swaps tonic bass to index 2 to avoid crossing");
assert.equal(am[4].chordFinger, 3);
assert.equal(am[12].bassFinger, 5, "Fdim7 drops pinky 5 to b6 bass");
assert.ok(D.describeTransition(am[1], am[2]).includes("Keep 4 planted on A"), "A1 pedal transition keeps 4 planted");
assert.ok(D.describeTransition(am[3], am[4]).includes("Swap A bass 4"), "B7/A -> Dm6/A describes 4->2 bass swap");
const dm = D.resolveSection("a1", 2);
assert.ok(D.describeTransition(dm[1], dm[2]).includes("Keep 4 planted on D"), "Transposed transition names D bass");

// Verify generated MusicXML drill (structure, beat totals, Stradella register split).
const xml = D.generatePracticeMusicXml({ tonicPc: 9, sectionId: "a", bpm: 80 });
assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'), "Valid XML header");
const measures = xml.match(/<measure number="\d+">[\s\S]*?<\/measure>/g) || [];
assert.equal(measures.length, 16, "Main A drill exports 16 measures");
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
    const step = n.match(/<step>([A-G])<\/step>/)[1];
    const alterMatch = n.match(/<alter>(-?\d+)<\/alter>/);
    const alter = alterMatch ? Number(alterMatch[1]) : 0;
    const oct = Number(n.match(/<octave>(\d+)<\/octave>/)[1]);
    const midi = (oct + 1) * 12 + STEP_PC[step] + alter;
    if (voice === "1") v1 += dur;
    if (voice === "5") {
      v5 += dur;
      assert.equal(staff, 2);
      // Bass notes (slots 0, 3, 6) < MIDI 50; chord notes >= MIDI 50
      const slot = v5 - 1;
      if (slot === 0 || slot === 3 || slot === 6) {
        assert.ok(midi < 50, `Measure ${idx + 1} slot ${slot} bass MIDI ${midi} < 50`);
      } else {
        assert.ok(midi >= 50, `Measure ${idx + 1} slot ${slot} chord MIDI ${midi} >= 50`);
      }
    }
  });
  assert.equal(v1, 8, `Measure ${idx + 1} voice 1 sums to 8 divisions (4/4)`);
  assert.equal(v5, 8, `Measure ${idx + 1} voice 5 sums to 8 divisions (4/4)`);
});

console.log(`Libertango study verified: ${checked} transposed bars across 12 keys + 16-bar Stradella MusicXML`);
