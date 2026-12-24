const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const { extractMeasureBoxes, computeSpotlightLayout, measureAtPoint, extractShortChipLabel } = require(
  path.join(root, "assets/js/sheet-music/spotlight.js")
);

function makeMeasure(x, y, w, staffYs) {
  return staffYs.map((sy) => ({
    PositionAndShape: {
      AbsolutePosition: { x, y: sy },
      Size: { width: w, height: 4 },
    },
  }));
}

// Two systems, 4 measures per system, 3 staves (Voice, RH, LH).
const sys1Staves = [10, 20, 30];
const sys2Staves = [50, 60, 70];
const measureList = [
  makeMeasure(5, 10, 20, sys1Staves), // pm 1
  makeMeasure(25, 10, 20, sys1Staves), // pm 2
  makeMeasure(45, 10, 20, sys1Staves), // pm 3
  makeMeasure(65, 10, 20, sys1Staves), // pm 4
  makeMeasure(5, 50, 20, sys2Staves), // pm 5
  makeMeasure(25, 50, 20, sys2Staves), // pm 6
  makeMeasure(45, 50, 20, sys2Staves), // pm 7
  makeMeasure(65, 50, 20, sys2Staves), // pm 8
];

// 1. Disabled or full-score loop produces zero veils and brackets.
const idle = computeSpotlightLayout(measureList, { unit: 10, loop: { enabled: false, start: 2, end: 5 } });
assert.equal(idle.boxes.length, 8);
assert.equal(idle.veils.length, 0);
assert.equal(idle.brackets.length, 0);

const full = computeSpotlightLayout(measureList, { unit: 10, loop: { enabled: true, start: 1, end: 8 } });
assert.equal(full.veils.length, 0);
assert.equal(full.brackets.length, 0);

// 2. Multi-system loop (pm 3..6) merges contiguous inactive spans and places [ / ] brackets cleanly.
const multi = computeSpotlightLayout(measureList, { unit: 10, loop: { enabled: true, start: 3, end: 6 } });
assert.equal(multi.veils.length, 2, "Expected 1 merged veil on sys1 (pm 1-2) and 1 on sys2 (pm 7-8)");
assert.equal(multi.veils[0].x, 24); // 50 - 26 left bleed
assert.equal(multi.veils[0].x + multi.veils[0].w, 450); // right up to pm 3 start (45 * 10)
assert.equal(multi.veils[1].x, 450); // starts at pm 7 (45 * 10)
assert.equal(multi.veils[1].x + multi.veils[1].w, 898); // 850 + 48 right bleed (covers courtesy keys)
assert.equal(multi.brackets.length, 2);
assert.deepEqual(
  multi.brackets.map((b) => [b.kind, b.x]),
  [
    ["start", 450],
    ["end", 450],
  ]
);
// Adjacent system veils must not overlap vertically.
assert.ok(multi.veils[0].y + multi.veils[0].h <= multi.veils[1].y, "System 1 veil must not overlap System 2 veil");

// 3. Staff dimming applies only over active spans (no double-veiling over inactive measures).
const staffDim = computeSpotlightLayout(measureList, {
  unit: 10,
  loop: { enabled: true, start: 3, end: 6 },
  mutedStaves: [0, 2],
});
assert.equal(staffDim.staffVeils.length, 4, "2 muted staves x 2 systems with active spans");
const sys1Voice = staffDim.staffVeils.find((v) => v.staff === 0 && v.y < 400);
const sys1LH = staffDim.staffVeils.find((v) => v.staff === 2 && v.y < 400);
assert.equal(sys1Voice.x, 450);
assert.equal(sys1Voice.x + sys1Voice.w, 898);
assert.ok(sys1Voice.y + sys1Voice.h < sys1LH.y, "Muted top and bottom staff bands leave middle RH staff clear");

// 4. Staff dimming with no loop covers full system width.
const staffOnly = computeSpotlightLayout(measureList, { unit: 10, loop: { enabled: false, start: 1, end: 8 }, mutedStaves: [1] });
assert.equal(staffOnly.veils.length, 0);
assert.equal(staffOnly.staffVeils.length, 2);
assert.equal(staffOnly.staffVeils[0].x, 24);
assert.equal(staffOnly.staffVeils[0].x + staffOnly.staffVeils[0].w, 898);

// 5. Point-to-measure hit testing works inside measure bounds and nearby whitespace.
const boxes = extractMeasureBoxes(measureList, 10);
assert.equal(measureAtPoint(boxes, 300, 150), 2);
assert.equal(measureAtPoint(boxes, 500, 620), 7);
assert.equal(measureAtPoint(boxes, 2000, 2000), null);

// 6. Short chip label helper respects explicit data-chip and gracefully trims data-label.
assert.equal(extractShortChipLabel({ dataset: { chip: "Chorus 1", label: "m22–37 · Chorus 1 in F" } }, "m22"), "Chorus 1");
assert.equal(extractShortChipLabel({ dataset: { label: "m71–77 · Waltz" } }, "m71"), "Waltz");

// 7. Practice player + score staff tagging and mute filtering end-to-end.
const window = {
  Tactus: {
    audio: {
      context: () => ({ currentTime: 0 }),
      soundfont: async () => ({
        play: (midi, when) => played.push({ midi, when }),
        stop: () => {},
      }),
      stop: () => {},
    },
  },
};
const played = [];
vm.runInNewContext(fs.readFileSync(path.join(root, "assets/js/sheet-music/practice-timeline.js"), "utf8"), { window });
vm.runInNewContext(fs.readFileSync(path.join(root, "assets/js/sheet-music/score.js"), "utf8"), { window, console });
vm.runInNewContext(fs.readFileSync(path.join(root, "assets/js/sheet-music/practice-player.js"), "utf8"), {
  window,
  console,
  setInterval,
  clearInterval,
  requestAnimationFrame: () => 0,
  cancelAnimationFrame: () => {},
});

const instVoice = { Name: "Voice", Staves: [] };
const staffVoice = { ParentInstrument: instVoice, idInMusicSheet: 0 };
instVoice.Staves.push(staffVoice);

const instBayan = { Name: "Bayan", Staves: [] };
const staffRH = { ParentInstrument: instBayan, idInMusicSheet: 1 };
const staffLH = { ParentInstrument: instBayan, idInMusicSheet: 2 };
instBayan.Staves.push(staffRH, staffLH);

const timeline = window.SheetPracticeTimeline.fromMeasures([{ beats: 4, tempos: [{ beat: 0, bpm: 120 }] }]);
const pitch = (midi) => ({ getHalfTone: () => midi - 12 });
const mockOsmd = {
  Sheet: {
    Staves: [staffVoice, staffRH, staffLH],
    SourceMeasures: [
      {
        VerticalSourceStaffEntryContainers: [
          {
            Timestamp: { RealValue: 0 },
            StaffEntries: [
              { ParentStaff: staffVoice, VoiceEntries: [{ Notes: [{ Pitch: pitch(72), Length: { RealValue: 0.25 } }] }] },
              { ParentStaff: staffRH, VoiceEntries: [{ Notes: [{ Pitch: pitch(64), Length: { RealValue: 0.25 } }] }] },
              { ParentStaff: staffLH, VoiceEntries: [{ Notes: [{ Pitch: pitch(48), Length: { RealValue: 0.25 } }] }] },
            ],
          },
        ],
      },
    ],
  },
};

const plain = (v) => JSON.parse(JSON.stringify(v));
const score = window.SheetScore.build(mockOsmd, timeline);
assert.deepEqual(plain(score.staves), [
  { id: 0, label: "Voice" },
  { id: 1, label: "RH" },
  { id: 2, label: "LH" },
]);
assert.deepEqual(plain(score.events.map((e) => [e.staff, e.midi])), [
  [0, 72],
  [1, 64],
  [2, 48],
]);

(async () => {
  const player = window.SheetPracticePlayer.create(score, { instrument: "accordion" });
  player.toggleStaffMute(0); // mute Voice
  player.toggleStaffMute(1); // mute RH -> only LH (48) should play!
  assert.deepEqual(plain(player.snapshot().mutedStaves), [0, 1]);
  await player.play();
  player.pause();
  player.dispose();
  assert.deepEqual(
    played.map((p) => p.midi),
    [48],
    "Muted Voice and RH staves must not schedule audio events"
  );

  // 8. Stradella Bass / Chords role mute filtering end-to-end.
  const stradellaOsmd = {
    Sheet: {
      Staves: [staffVoice, staffRH, staffLH],
      SourceMeasures: [
        {
          StaffLinkedExpressions: [],
          VerticalSourceStaffEntryContainers: [
            {
              Timestamp: { RealValue: 0 },
              StaffEntries: [
                { ParentStaff: staffRH, VoiceEntries: [{ Notes: [{ Pitch: pitch(65), Length: { RealValue: 0.25 } }] }] },
                { ParentStaff: staffLH, VoiceEntries: [{ Notes: [{ Pitch: pitch(41), Length: { RealValue: 0.25 } }] }] }, // F2 bass (< D3=50)
              ],
            },
            {
              Timestamp: { RealValue: 0.05 },
              StaffEntries: [
                { ParentStaff: staffLH, VoiceEntries: [{ Notes: [{ Pitch: pitch(53), Length: { RealValue: 0.25 } }] }] }, // F3 chord (>= D3=50)
              ],
            },
          ],
        },
      ],
    },
  };
  const stradellaScore = window.SheetScore.build(stradellaOsmd, timeline, { stradellaBass: true });
  assert.equal(stradellaScore.stradellaStaffId, 2);

  played.length = 0;
  const sPlayer = window.SheetPracticePlayer.create(stradellaScore, { instrument: "accordion" });
  sPlayer.toggleRoleMute("chord"); // mute Stradella chords -> RH (65) + F2 bass (41) only
  assert.deepEqual(plain(sPlayer.snapshot().mutedRoles), ["chord"]);
  await sPlayer.play();
  sPlayer.pause();
  assert.deepEqual(
    played.map((p) => p.midi),
    [65, 41],
    "Muting Stradella chords plays RH + single bass buttons only"
  );

  played.length = 0;
  sPlayer.setMutedRoles(["bass"]); // mute single basses -> RH (65) + F major chord triad (53, 57, 60)
  await sPlayer.play();
  sPlayer.pause();
  sPlayer.dispose();
  assert.deepEqual(
    played.map((p) => p.midi),
    [65, 53, 57, 60],
    "Muting Stradella basses plays RH + chord buttons only"
  );

  console.log("sheet-spotlight-test: all assertions passed");
})();
