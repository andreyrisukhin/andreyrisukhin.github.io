const assert = require("node:assert/strict");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const fs = require("node:fs");
const {
  parseMark,
  formatMark,
  sanitizeMarks,
  marksEqual,
  resolveInitialMarks,
  serializeExport,
  indexGraphicalNotes,
  findAdjacentNote,
  computeMarkPositions,
} = require(path.join(root, "assets/js/sheet-music/fingerings.js"));

// 1. Mark parsing and formatting.
assert.deepEqual(parseMark("4"), { f: "4", cb: false });
assert.deepEqual(parseMark("3_"), { f: "3", cb: true });
assert.deepEqual(parseMark({ f: 2, cb: true }), { f: "2", cb: true });
assert.equal(parseMark("0"), null);
assert.equal(parseMark("6"), null);
assert.equal(parseMark("abc"), null);
assert.equal(formatMark({ f: "3", cb: true }), "3_");
assert.equal(formatMark({ f: "5", cb: false }), "5");
assert.equal(formatMark("9"), null);

// 2. Sanitize marks accepts both flat objects and versioned export envelopes, dropping bad entries.
assert.deepEqual(
  sanitizeMarks({
    "m22:s2:n0": "4",
    "m22:s2:n1": "3_",
    "bad-key": "2",
    "m22:s2:n2": "7",
    "m22:s2:n3": { f: "2", cb: true },
  }),
  {
    "m22:s2:n0": "4",
    "m22:s2:n1": "3_",
    "m22:s2:n3": "2_",
  }
);

const exported = serializeExport(
  { "m10:s2:n0": "4", "m2:s2:n1": "3_", "m2:s2:n0": "2" },
  { path: "/music/sheet/we-will-all-go-together-bayan/", title: "We Will All Go Together", updatedAt: "2026-12-24T00:00:00.000Z" }
);
const parsedExport = JSON.parse(exported);
assert.equal(parsedExport.version, 1);
assert.deepEqual(Object.keys(parsedExport.marks), ["m2:s2:n0", "m2:s2:n1", "m10:s2:n0"]);
assert.deepEqual(sanitizeMarks(parsedExport), {
  "m2:s2:n0": "2",
  "m2:s2:n1": "3_",
  "m10:s2:n0": "4",
});

// 3. Structural note indexing and staff-aware navigation.
const mkNote = (halfTone, id, { rest = false, vfnoteIndex = 0 } = {}) => ({
  sourceNote: {
    isRestFlag: rest,
    Pitch: rest ? null : { getHalfTone: () => halfTone },
  },
  vfnote: [{ attrs: { id } }],
  vfnoteIndex,
});

const mkMeasure = (measureIndex, staffId, y, entries) => ({
  parentSourceMeasure: { measureListIndex: measureIndex },
  ParentStaff: { idInMusicSheet: staffId },
  PositionAndShape: { AbsolutePosition: { x: 10, y }, Size: { width: 20, height: 4 } },
  staffEntries: entries.map(([beat, notes]) => ({
    relInMeasureTimestamp: { RealValue: beat },
    graphicalVoiceEntries: [{ notes }],
  })),
});

const mockOsmd = {
  GraphicSheet: {
    MusicPages: [
      {
        MusicSystems: [
          {
            StaffLines: [
              {
                Measures: [
                  // Staff 0 (Voice)
                  mkMeasure(0, 0, 10, [[0, [mkNote(60, "v0")]]]),
                  mkMeasure(1, 0, 10, [[0, [mkNote(62, "v1")]]]),
                ],
              },
              {
                Measures: [
                  // Staff 1 (RH) with a rest + double-stop
                  mkMeasure(0, 1, 20, [
                    [0, [mkNote(0, "r0", { rest: true })]],
                    [0.25, [mkNote(64, "rh0", { vfnoteIndex: 0 }), mkNote(60, "rh0", { vfnoteIndex: 1 })]],
                  ]),
                  mkMeasure(1, 1, 20, [[0, [mkNote(65, "rh1")]]]),
                ],
              },
              {
                Measures: [
                  // Staff 2 (LH Stradella): bass + chord in m0, bass in m1
                  mkMeasure(0, 2, 30, [
                    [0, [mkNote(36, "lh0")]],
                    [0.25, [mkNote(48, "lh1")]],
                  ]),
                  mkMeasure(1, 2, 30, [[0, [mkNote(38, "lh2")]]]),
                ],
              },
            ],
          },
        ],
      },
    ],
  },
};

const index = indexGraphicalNotes(mockOsmd);
assert.equal(index.maxStaffId, 2);
// Rests are excluded; double-stop in m0:s1 is sorted by ascending pitch (60 -> n0, 64 -> n1).
assert.equal(index.entries.length, 8);
assert.equal(index.byKey.get("m0:s1:n0").pitchVal, 60);
assert.equal(index.byKey.get("m0:s1:n1").pitchVal, 64);
assert.equal(index.byVf.get("vf-rh0").length, 2);

// Next/prev stay strictly on the same staff (LH: m0:s2:n0 -> m0:s2:n1 -> m1:s2:n0),
// and honor optional skip predicates (e.g., skipping dimmed chord notes in bass-only mode).
assert.equal(findAdjacentNote(index, "m0:s2:n0", "next"), "m0:s2:n1");
assert.equal(
  findAdjacentNote(index, "m0:s2:n0", "next", (e) => e.key === "m0:s2:n1"),
  "m1:s2:n0"
);
assert.equal(
  findAdjacentNote(index, "m1:s2:n0", "prev", (e) => e.key === "m0:s2:n1"),
  "m0:s2:n0"
);
assert.equal(findAdjacentNote(index, "m0:s2:n1", "next"), "m1:s2:n0");
assert.equal(findAdjacentNote(index, "m1:s2:n0", "next"), null);
assert.equal(findAdjacentNote(index, "m1:s2:n0", "prev"), "m0:s2:n1");

// Up/down jump across staves to nearest measure/beat.
assert.equal(findAdjacentNote(index, "m0:s2:n1", "up"), "m0:s1:n0");
assert.equal(findAdjacentNote(index, "m0:s0:n0", "down"), "m0:s1:n0");
assert.equal(findAdjacentNote(index, "m0:s0:n0", "up"), null);

// 4. Mark positioning: LH below staff, RH above staff, double-stops stack without overlap.
const positions = computeMarkPositions(
  [
    { key: "m0:s2:n0", staffId: 2, x: 100, noteTop: 335, noteBottom: 345, staffTop: 300, staffBottom: 340, pitchVal: 36 },
    { key: "m0:s1:n0", staffId: 1, x: 150, noteTop: 215, noteBottom: 225, staffTop: 200, staffBottom: 240, pitchVal: 60 },
    { key: "m0:s1:n1", staffId: 1, x: 151, noteTop: 205, noteBottom: 215, staffTop: 200, staffBottom: 240, pitchVal: 64 },
  ],
  2
);
const lhPos = positions.find((p) => p.key === "m0:s2:n0");
const rhLow = positions.find((p) => p.key === "m0:s1:n0");
const rhHigh = positions.find((p) => p.key === "m0:s1:n1");
assert.equal(lhPos.placement, "below");
assert.ok(lhPos.y >= 348, "LH mark clears low bass ledger-line notehead");
assert.equal(rhLow.placement, "above");
assert.equal(rhHigh.placement, "above");
assert.ok(rhHigh.y < rhLow.y, "Higher pitch in RH double-stop stacks above lower pitch");

// 5. Excerpt indexing with measureOffset + staffMap produces identical canonical keys to the main score.
const mockExcerptOsmd = {
  GraphicSheet: {
    MusicPages: [
      {
        MusicSystems: [
          {
            StaffLines: [
              { Measures: [mkMeasure(0, 0, 20, [[0, [mkNote(65, "ex_rh0")]]])] },
              {
                Measures: [
                  mkMeasure(0, 1, 30, [
                    [0, [mkNote(36, "ex_lh0")]],
                    [0.25, [mkNote(48, "ex_lh1")]],
                  ]),
                ],
              },
            ],
          },
        ],
      },
    ],
  },
};
const excerptIdx = indexGraphicalNotes(mockExcerptOsmd, { measureOffset: 22, staffMap: [1, 2], totalStaves: 3 });
assert.equal(excerptIdx.maxStaffId, 2);
assert.ok(excerptIdx.byKey.has("m22:s1:n0"), "Excerpt local staff 0 maps to canonical staff 1 at measureOffset 22");
assert.ok(excerptIdx.byKey.has("m22:s2:n0"), "Excerpt local staff 1 bass note maps to canonical m22:s2:n0");
assert.ok(excerptIdx.byKey.has("m22:s2:n1"), "Excerpt local staff 1 chord note maps to canonical m22:s2:n1");
assert.equal(findAdjacentNote(excerptIdx, "m22:s2:n0", "next"), "m22:s2:n1");
assert.equal(findAdjacentNote(excerptIdx, "m22:s2:n0", "up"), "m22:s1:n0");

// Single-staff excerpt (e.g. Voice only) still preserves full-score maxStaffId so marks stay above staff 0.
const voiceOnlyIdx = indexGraphicalNotes(
  {
    GraphicSheet: {
      MusicPages: [{ MusicSystems: [{ StaffLines: [{ Measures: [mkMeasure(0, 0, 10, [[0, [mkNote(60, "ex_v0")]]])] }] }] }],
    },
  },
  { measureOffset: 22, staffMap: [0], totalStaves: 3 }
);
assert.equal(voiceOnlyIdx.maxStaffId, 2);
assert.ok(voiceOnlyIdx.byKey.has("m22:s0:n0"));

// 6. Default fingerings resolution, equality, and shipped JSON integrity.
const sampleDefaults = { "m22:s2:n0": "3", "m34:s2:n3": "2_" };
assert.equal(marksEqual(sampleDefaults, { "m34:s2:n3": "2_", "m22:s2:n0": "3" }), true);
assert.equal(marksEqual(sampleDefaults, { "m22:s2:n0": "4", "m34:s2:n3": "2_" }), false);
assert.deepEqual(resolveInitialMarks(null, sampleDefaults), sampleDefaults, "Absent localStorage uses shipped defaults");
assert.deepEqual(resolveInitialMarks("{}", sampleDefaults), {}, "Explicit empty localStorage honors Clear all");
assert.deepEqual(
  resolveInitialMarks(JSON.stringify({ "m22:s2:n0": "4" }), sampleDefaults),
  { "m22:s2:n0": "4" },
  "Saved user marks override defaults"
);
assert.deepEqual(resolveInitialMarks("{bad json", sampleDefaults), sampleDefaults, "Corrupt localStorage falls back to defaults");

const shippedBayan = JSON.parse(fs.readFileSync(path.join(root, "_data/music/sheet_fingerings/we-will-all-go-together-bayan.json"), "utf8"));
const cleanShipped = sanitizeMarks(shippedBayan);
assert.equal(Object.keys(cleanShipped).length, Object.keys(shippedBayan.marks).length, "All shipped bayan default marks are valid");
assert.equal(Object.keys(cleanShipped).length, 61);
assert.equal(cleanShipped["m22:s2:n1"], "4_");
assert.equal(cleanShipped["m24:s2:n2"], "4_");
assert.equal(cleanShipped["m28:s2:n0"], "5_");
assert.equal(cleanShipped["m32:s2:n2"], "5_");
assert.equal(cleanShipped["m34:s2:n3"], "2_");
assert.equal(cleanShipped["m24:s2:n3"], undefined);
assert.equal(cleanShipped["m32:s2:n3"], undefined);

console.log("sheet-fingerings-test: all assertions passed");
