// Hearth fire audio + spatialized vintage tabletop radio playing our Web Audio
// renders of real seasonal pieces (and 18 decorated cassette tapes across
// Christmas, Halloween, Valentine's Day, and the 4th of July).

const MIDI_TO_HZ = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

const NOTE_SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function N(name) {
  if (typeof name === "number") return name;
  const match = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  if (!match) throw new Error(`Invalid note name: ${name}`);
  const accidental = match[2] === "#" ? 1 : match[2] === "b" ? -1 : 0;
  return (Number(match[3]) + 1) * 12 + NOTE_SEMI[match[1]] + accidental;
}

function makeBar({ bass = null, guitar = null, choir = null, lead = null }) {
  return {
    bass: bass ? bass.map(([note, step]) => [N(note), step]) : undefined,
    guitar: guitar ? guitar.map(N) : undefined,
    choir: choir ? choir.map(N) : undefined,
    lead: lead ? lead.map(([note, step, len, scoop = -0.25]) => [N(note), step, len, scoop]) : undefined,
  };
}

const STATION_LABELS = {
  elvis: {
    dec: "Blue Christmas · Silent Night",
    oct: "This Is Halloween",
    feb: "Don't Speak · Weight of Love",
    jul: "Stars and Stripes Forever",
  },
  fire: {
    dec: "Jingle Bell Rock",
    oct: "Hall of the Mountain King",
    feb: "Burning Love",
    jul: "Yankee Doodle",
  },
  classical: {
    dec: "Carol of the Bells",
    oct: "Into the Unknown (OTGW)",
    feb: "Clair de Lune",
    jul: "America the Beautiful",
  },
  lullaby: {
    dec: "Greensleeves",
    oct: "Danse Macabre",
    feb: "Can't Help Falling in Love",
    jul: "Shenandoah",
  },
};

// ============================================================================
// 1. HEARTH / MAIN ZONE SUITES
// ============================================================================

const ELVIS_CHRISTMAS = [
  // Elvis Presley — "Blue Christmas" (1957, E major, 12/8 slow crooner)
  {
    title: "Blue Christmas",
    style: "elvis",
    stepSec: 0.195,
    stepsPerBar: 12,
    brush: [0, 3, 6, 9],
    backbeat: [3, 9],
    bars: [
      // Pickup: "I'll have a" (G#3 B3 B3 -> E4)
      makeBar({
        bass: [
          ["E2", 0],
          ["B2", 6],
        ],
        guitar: ["E3", "G#3", "B3", "E4"],
        choir: ["B3", "E4", "G#4"],
        lead: [
          ["G#4", 6, 2, -0.3],
          ["B4", 8, 2, -0.3],
          ["B4", 10, 2, 0],
        ],
      }),
      // "Blue Christmas without you"
      makeBar({
        bass: [
          ["E2", 0],
          ["G#2", 3],
          ["B2", 6],
          ["C#3", 9],
        ],
        guitar: ["E3", "G#3", "B3", "E4"],
        choir: ["B3", "E4", "G#4"],
        lead: [
          ["E4", 0, 2, -0.5],
          ["F#4", 2, 1, 0],
          ["G#4", 3, 4, -0.4],
          ["G#4", 7, 1, 0],
          ["F#4", 8, 1, 0],
          ["G#4", 9, 3, -0.3],
        ],
      }),
      makeBar({
        bass: [
          ["B2", 0],
          ["F#2", 3],
          ["A2", 6],
          ["B2", 9],
        ],
        guitar: ["D#3", "A3", "B3", "F#4"],
        choir: ["A3", "B3", "D#4"],
        lead: [
          ["E4", 0, 2, 0],
          ["E4", 2, 1, 0],
          ["G#4", 3, 2, -0.4],
          ["F#4", 5, 5, -0.3],
          ["B3", 10, 2, 0],
        ],
      }),
      // "I'll be so blue just thinking about you"
      makeBar({
        bass: [
          ["B2", 0],
          ["F#2", 3],
          ["A2", 6],
          ["B2", 9],
        ],
        guitar: ["D#3", "A3", "B3", "F#4"],
        choir: ["A3", "B3", "D#4"],
        lead: [
          ["D#4", 0, 2, -0.4],
          ["F#4", 2, 1, 0],
          ["A4", 3, 4, -0.5],
          ["A4", 7, 1, 0],
          ["F#4", 8, 1, 0],
          ["A4", 9, 3, -0.3],
        ],
      }),
      makeBar({
        bass: [
          ["E2", 0],
          ["G#2", 3],
          ["B2", 6],
          ["E2", 9],
        ],
        guitar: ["E3", "G#3", "B3", "E4"],
        choir: ["B3", "E4", "G#4"],
        lead: [
          ["E4", 0, 2, 0],
          ["G#4", 2, 2, -0.3],
          ["G#4", 4, 5, -0.3],
          ["G#4", 9, 1, 0],
          ["A4", 10, 1, 0],
          ["B4", 11, 1, 0],
        ],
      }),
      // "Decorations of red on a green Christmas tree"
      makeBar({
        bass: [
          ["E2", 0],
          ["G#2", 3],
          ["B2", 6],
          ["D3", 9],
        ],
        guitar: ["E3", "G#3", "D4", "E4"],
        choir: ["G#3", "B3", "D4"],
        lead: [
          ["B4", 0, 3, -0.4],
          ["A4", 3, 1, 0],
          ["G#4", 4, 2, 0],
          ["B4", 6, 3, -0.3],
          ["A4", 9, 1, 0],
          ["G#4", 10, 2, 0],
        ],
      }),
      makeBar({
        bass: [
          ["A2", 0],
          ["C#3", 3],
          ["E3", 6],
          ["C#3", 9],
        ],
        guitar: ["E3", "A3", "C#4", "E4"],
        choir: ["A3", "C#4", "E4"],
        lead: [
          ["F#4", 0, 2, -0.4],
          ["F#4", 2, 1, 0],
          ["G#4", 3, 2, 0],
          ["A4", 5, 5, -0.4],
          ["F#4", 10, 2, 0],
        ],
      }),
      // "Won't be the same dear, if you're not here with me"
      makeBar({
        bass: [
          ["F#2", 0],
          ["A#2", 3],
          ["C#3", 6],
          ["F#2", 9],
        ],
        guitar: ["F#3", "A#3", "C#4", "E4"],
        choir: ["A#3", "C#4", "E4"],
        lead: [
          ["A#4", 0, 2, -0.5],
          ["F#4", 2, 1, 0],
          ["E4", 3, 1, 0],
          ["F#4", 4, 2, 0],
          ["G#4", 6, 2, 0],
          ["G#4", 8, 1, 0],
          ["F#4", 9, 3, -0.3],
        ],
      }),
      makeBar({
        bass: [
          ["B2", 0],
          ["A2", 3],
          ["G#2", 6],
          ["F#2", 9],
        ],
        guitar: ["D#3", "A3", "B3", "F#4"],
        choir: ["A3", "B3", "D#4"],
        lead: [
          ["F#4", 0, 1, 0],
          ["E4", 1, 1, 0],
          ["D#4", 2, 2, 0],
          ["D#4", 4, 2, 0],
          ["E4", 6, 2, 0],
          ["E4", 8, 1, 0],
          ["F#4", 9, 3, -0.3],
        ],
      }),
      // "You'll be doin' all right with your Christmas of white"
      makeBar({
        bass: [
          ["E2", 0],
          ["G#2", 3],
          ["B2", 6],
          ["D3", 9],
        ],
        guitar: ["E3", "G#3", "D4", "E4"],
        choir: ["G#3", "B3", "D4"],
        lead: [
          ["G#4", 0, 1, 0],
          ["A4", 1, 1, 0],
          ["B4", 2, 2, -0.3],
          ["A4", 4, 1, 0],
          ["G#4", 5, 1, 0],
          ["G#4", 6, 1, 0],
          ["A4", 7, 1, 0],
          ["B4", 8, 4, -0.4],
        ],
      }),
      makeBar({
        bass: [
          ["A2", 0],
          ["C#3", 3],
          ["E3", 6],
          ["A2", 9],
        ],
        guitar: ["E3", "A3", "C#4", "E4"],
        choir: ["A3", "C#4", "E4"],
        lead: [
          ["A4", 0, 1, 0],
          ["G#4", 1, 1, 0],
          ["F#4", 2, 2, 0],
          ["F#4", 4, 1, 0],
          ["G#4", 5, 1, 0],
          ["A4", 6, 2, 0],
          ["B4", 8, 2, 0],
          ["C#5", 10, 2, -0.4],
        ],
      }),
      // "But I'll have a blue, blue, blue, blue Christmas"
      makeBar({
        bass: [
          ["B2", 0],
          ["F#2", 3],
          ["A2", 6],
          ["B2", 9],
        ],
        guitar: ["D#3", "A3", "B3", "F#4"],
        choir: ["A3", "B3", "D#4"],
        lead: [
          ["B4", 0, 2, -0.3],
          ["D#4", 2, 1, 0],
          ["E4", 3, 1, 0],
          ["F#4", 4, 2, -0.4],
          ["G#4", 6, 2, -0.3],
          ["F#4", 8, 2, 0],
          ["G#4", 10, 2, 0],
        ],
      }),
      makeBar({
        bass: [
          ["E2", 0],
          ["B2", 6],
          ["E2", 9],
        ],
        guitar: ["E3", "G#3", "B3", "E4"],
        choir: ["B3", "E4", "G#4"],
        lead: [
          ["F#4", 0, 2, 0],
          ["E4", 2, 10, -0.4],
        ],
      }),
    ],
  },
  // Franz Gruber — "Silent Night" (C major, 6/8 warm holiday ballad)
  {
    title: "Silent Night",
    style: "elvis",
    stepSec: 0.24,
    stepsPerBar: 12,
    brush: [0, 3, 6, 9],
    backbeat: [3, 9],
    bars: [
      makeBar({
        bass: [
          ["C3", 0],
          ["G2", 6],
        ],
        guitar: ["C3", "G3", "C4", "E4"],
        choir: ["E3", "G3", "C4"],
        lead: [
          ["G4", 0, 3, -0.25],
          ["A4", 3, 1, 0],
          ["G4", 4, 2, 0],
          ["E4", 6, 6, -0.25],
        ],
      }),
      makeBar({
        bass: [
          ["C3", 0],
          ["G2", 6],
        ],
        guitar: ["C3", "G3", "C4", "E4"],
        choir: ["E3", "G3", "C4"],
        lead: [
          ["G4", 0, 3, -0.25],
          ["A4", 3, 1, 0],
          ["G4", 4, 2, 0],
          ["E4", 6, 6, -0.25],
        ],
      }),
      makeBar({
        bass: [
          ["G2", 0],
          ["D3", 6],
        ],
        guitar: ["G3", "B3", "D4", "F4"],
        choir: ["F3", "B3", "D4"],
        lead: [
          ["D5", 0, 4, -0.3],
          ["D5", 4, 2, 0],
          ["B4", 6, 6, -0.2],
        ],
      }),
      makeBar({
        bass: [
          ["C3", 0],
          ["G2", 6],
        ],
        guitar: ["C3", "G3", "C4", "E4"],
        choir: ["E3", "G3", "C4"],
        lead: [
          ["C5", 0, 4, -0.25],
          ["C5", 4, 2, 0],
          ["G4", 6, 6, -0.2],
        ],
      }),
      makeBar({
        bass: [
          ["F2", 0],
          ["C3", 6],
        ],
        guitar: ["F3", "A3", "C4", "F4"],
        choir: ["F3", "A3", "C4"],
        lead: [
          ["A4", 0, 4, -0.25],
          ["A4", 4, 2, 0],
          ["C5", 6, 3, -0.3],
          ["B4", 9, 1, 0],
          ["A4", 10, 2, 0],
        ],
      }),
      makeBar({
        bass: [
          ["C3", 0],
          ["G2", 6],
        ],
        guitar: ["C3", "G3", "C4", "E4"],
        choir: ["E3", "G3", "C4"],
        lead: [
          ["G4", 0, 3, -0.2],
          ["A4", 3, 1, 0],
          ["G4", 4, 2, 0],
          ["E4", 6, 6, -0.25],
        ],
      }),
      makeBar({
        bass: [
          ["F2", 0],
          ["C3", 6],
        ],
        guitar: ["F3", "A3", "C4", "F4"],
        choir: ["F3", "A3", "C4"],
        lead: [
          ["A4", 0, 4, -0.25],
          ["A4", 4, 2, 0],
          ["C5", 6, 3, -0.3],
          ["B4", 9, 1, 0],
          ["A4", 10, 2, 0],
        ],
      }),
      makeBar({
        bass: [
          ["C3", 0],
          ["G2", 6],
        ],
        guitar: ["C3", "G3", "C4", "E4"],
        choir: ["E3", "G3", "C4"],
        lead: [
          ["G4", 0, 3, -0.2],
          ["A4", 3, 1, 0],
          ["G4", 4, 2, 0],
          ["E4", 6, 6, -0.25],
        ],
      }),
      makeBar({
        bass: [
          ["G2", 0],
          ["D3", 6],
        ],
        guitar: ["G3", "B3", "D4", "F4"],
        choir: ["F3", "B3", "D4"],
        lead: [
          ["D5", 0, 4, -0.3],
          ["D5", 4, 2, 0],
          ["F5", 6, 3, -0.3],
          ["D5", 9, 1, 0],
          ["B4", 10, 2, 0],
        ],
      }),
      makeBar({
        bass: [
          ["C3", 0],
          ["E2", 6],
        ],
        guitar: ["C3", "G3", "C4", "E4"],
        choir: ["E3", "G3", "C4"],
        lead: [
          ["C5", 0, 6, -0.3],
          ["E5", 6, 6, -0.25],
        ],
      }),
      makeBar({
        bass: [
          ["G2", 0],
          ["G2", 6],
        ],
        guitar: ["G3", "B3", "D4", "F4"],
        choir: ["G3", "B3", "D4"],
        lead: [
          ["C5", 0, 2, 0],
          ["G4", 2, 2, 0],
          ["E4", 4, 2, 0],
          ["G4", 6, 3, -0.25],
          ["F4", 9, 1, 0],
          ["D4", 10, 2, 0],
        ],
      }),
      makeBar({
        bass: [
          ["C3", 0],
          ["G2", 6],
          ["C3", 9],
        ],
        guitar: ["C3", "G3", "C4", "E4"],
        choir: ["E3", "G3", "C4"],
        lead: [["C4", 0, 11, -0.2]],
      }),
    ],
  },
];

const ELVIS_HALLOWEEN = [
  // Danny Elfman — "This Is Halloween" (The Nightmare Before Christmas, C minor)
  {
    title: "This Is Halloween",
    style: "rock",
    stepSec: 0.165,
    stepsPerBar: 8,
    brush: [0, 2, 4, 6],
    backbeat: [2, 6],
    bars: [
      // "Boys and girls of every age" (G G G G Ab F F)
      makeBar({
        bass: [
          ["C2", 0],
          ["G2", 2],
          ["C2", 4],
          ["G2", 6],
        ],
        guitar: ["C3", "Eb3", "G3", "C4"],
        choir: ["C4", "Eb4", "G4"],
        lead: [
          ["G4", 0, 1, 0],
          ["G4", 1, 1, 0],
          ["G4", 2, 1, 0],
          ["G4", 3, 1, 0],
          ["Ab4", 4, 1, -0.2],
          ["F4", 5, 1, 0],
          ["F4", 6, 2, 0],
        ],
      }),
      // "Wouldn't you like to see something strange?" (F F F F F G Ab G)
      makeBar({
        bass: [
          ["F2", 0],
          ["C3", 2],
          ["G2", 4],
          ["B2", 6],
        ],
        guitar: ["F3", "Ab3", "C4", "D4"],
        choir: ["F3", "Ab3", "D4"],
        lead: [
          ["F4", 0, 1, 0],
          ["F4", 1, 1, 0],
          ["F4", 2, 1, 0],
          ["F4", 3, 1, 0],
          ["F4", 4, 1, 0],
          ["G4", 5, 1, 0],
          ["Ab4", 6, 1, 0],
          ["G4", 7, 1, 0],
        ],
      }),
      // "Come with us and you will see" (G G G Ab Bb Ab G F)
      makeBar({
        bass: [
          ["C2", 0],
          ["G2", 2],
          ["C2", 4],
          ["Bb2", 6],
        ],
        guitar: ["C3", "Eb3", "G3", "Bb3"],
        choir: ["Eb4", "G4", "Bb4"],
        lead: [
          ["G4", 0, 1, 0],
          ["G4", 1, 1, 0],
          ["G4", 2, 1, 0],
          ["Ab4", 3, 1, 0],
          ["Bb4", 4, 1, -0.2],
          ["Ab4", 5, 1, 0],
          ["G4", 6, 1, 0],
          ["F4", 7, 1, 0],
        ],
      }),
      // "This, our town of Halloween!" (F F F Ab G Eb D G)
      makeBar({
        bass: [
          ["F2", 0],
          ["C3", 2],
          ["G2", 4],
          ["G2", 6],
        ],
        guitar: ["F3", "Ab3", "B3", "D4"],
        choir: ["F3", "B3", "D4"],
        lead: [
          ["F4", 0, 1, 0],
          ["F4", 1, 1, 0],
          ["F4", 2, 1, 0],
          ["Ab4", 3, 1, 0],
          ["G4", 4, 1, 0],
          ["Eb4", 5, 1, 0],
          ["D4", 6, 1, 0],
          ["G4", 7, 1, 0],
        ],
      }),
      // "This is Halloween, this is Halloween!" (Bb Bb Bb A G | Bb Bb Bb A G)
      makeBar({
        bass: [
          ["C2", 0],
          ["G2", 2],
          ["C2", 4],
          ["G2", 6],
        ],
        guitar: ["C3", "Eb3", "G3", "Bb3"],
        choir: ["C4", "Eb4", "G4"],
        lead: [
          ["Bb4", 0, 1, 0],
          ["Bb4", 1, 1, 0],
          ["Bb4", 2, 1, 0],
          ["A4", 3, 1, 0],
          ["G4", 4, 3, -0.25],
        ],
      }),
      makeBar({
        bass: [
          ["C2", 0],
          ["G2", 2],
          ["C2", 4],
          ["G2", 6],
        ],
        guitar: ["C3", "Eb3", "G3", "Bb3"],
        choir: ["C4", "Eb4", "G4"],
        lead: [
          ["Bb4", 0, 1, 0],
          ["Bb4", 1, 1, 0],
          ["Bb4", 2, 1, 0],
          ["A4", 3, 1, 0],
          ["G4", 4, 3, -0.25],
        ],
      }),
      // "Pumpkins scream in the dead of night!" (Bb F F Eb Db C G G)
      makeBar({
        bass: [
          ["Db2", 0],
          ["Ab2", 2],
          ["G2", 4],
          ["G2", 6],
        ],
        guitar: ["Db3", "F3", "Ab3", "C4"],
        choir: ["Db4", "F4", "Ab4"],
        lead: [
          ["Bb4", 0, 1, 0],
          ["F4", 1, 1, 0],
          ["F4", 2, 1, 0],
          ["Eb4", 3, 1, 0],
          ["Db4", 4, 1, 0],
          ["C4", 5, 1, 0],
          ["G4", 6, 1, 0],
          ["G4", 7, 1, 0],
        ],
      }),
      // "This is Halloween! Everybody make a scene!" (C5 C5 C5 B4 A4 | B4 G4 G4)
      makeBar({
        bass: [
          ["Ab2", 0],
          ["Eb3", 2],
          ["G2", 4],
          ["B2", 6],
        ],
        guitar: ["Ab3", "C4", "Eb4", "G4"],
        choir: ["Ab3", "C4", "Eb4"],
        lead: [
          ["C5", 0, 1, 0],
          ["C5", 1, 1, 0],
          ["C5", 2, 1, 0],
          ["B4", 3, 1, 0],
          ["A4", 4, 2, 0],
          ["B4", 6, 1, 0],
          ["G4", 7, 1, 0],
        ],
      }),
      // "Halloween! Halloween! Halloween! Halloween!" (Ab G F | B Bb Ab)
      makeBar({
        bass: [
          ["F2", 0],
          ["C3", 2],
          ["Ab2", 4],
          ["G2", 6],
        ],
        guitar: ["F3", "Ab3", "C4", "Eb4"],
        choir: ["F3", "Ab3", "C4"],
        lead: [
          ["Ab4", 0, 1, 0],
          ["G4", 1, 1, 0],
          ["F4", 2, 2, 0],
          ["Ab4", 4, 1, 0],
          ["G4", 5, 1, 0],
          ["F4", 6, 2, 0],
        ],
      }),
      makeBar({
        bass: [
          ["G2", 0],
          ["B2", 2],
          ["D3", 4],
          ["G2", 6],
        ],
        guitar: ["G3", "B3", "D4", "F4"],
        choir: ["G3", "B3", "D4"],
        lead: [
          ["B4", 0, 1, 0],
          ["Bb4", 1, 1, 0],
          ["Ab4", 2, 2, 0],
          ["B4", 4, 1, 0],
          ["Bb4", 5, 1, 0],
          ["Ab4", 6, 2, 0],
        ],
      }),
      // "In this town we call home, everyone hail to the pumpkin song!"
      makeBar({
        bass: [
          ["C2", 0],
          ["G2", 2],
          ["Ab2", 4],
          ["G2", 6],
        ],
        guitar: ["C3", "Eb3", "G3", "C4"],
        choir: ["C4", "Eb4", "G4"],
        lead: [
          ["B4", 0, 1, 0],
          ["B4", 1, 1, 0],
          ["C5", 2, 2, 0],
          ["B4", 4, 1, 0],
          ["B4", 5, 1, 0],
          ["C5", 6, 2, 0],
        ],
      }),
      makeBar({
        bass: [
          ["F2", 0],
          ["G2", 4],
          ["C2", 6],
        ],
        guitar: ["F3", "Ab3", "G3", "C4"],
        choir: ["C4", "Eb4", "G4"],
        lead: [
          ["B4", 0, 1, 0],
          ["C5", 1, 1, 0],
          ["Bb4", 2, 1, 0],
          ["Ab4", 3, 1, 0],
          ["G4", 4, 1, 0],
          ["C5", 5, 2, -0.3],
          ["C4", 7, 1, 0],
        ],
      }),
    ],
  },
];

const ELVIS_VALENTINE = [
  // 1. No Doubt — "Don't Speak" (1995, C minor verse -> F minor chorus, 76 BPM)
  {
    title: "Don't Speak",
    style: "rock",
    stepSec: 0.197,
    stepsPerBar: 8,
    brush: [0, 2, 4, 6],
    backbeat: [2, 6],
    bars: [
      // Verse: "You and me" (Cm: F G F)
      makeBar({
        bass: [
          ["C3", 0],
          ["G2", 4],
        ],
        guitar: ["C3", "G3", "C4", "Eb4"],
        choir: ["G3", "C4", "Eb4"],
        lead: [
          ["F4", 0, 3, -0.3],
          ["G4", 3, 2, -0.2],
          ["F4", 5, 3, 0],
        ],
      }),
      // "We used to be together" (Gm: Eb F G F Eb G C)
      makeBar({
        bass: [
          ["G2", 0],
          ["D3", 4],
        ],
        guitar: ["G3", "Bb3", "D4", "G4"],
        choir: ["G3", "Bb3", "D4"],
        lead: [
          ["Eb4", 0, 1, 0],
          ["F4", 1, 1, 0],
          ["G4", 2, 2, -0.25],
          ["F4", 4, 1, 0],
          ["Eb4", 5, 1, 0],
          ["G4", 6, 1, 0],
          ["C4", 7, 1, 0],
        ],
      }),
      // "Everyday together, always" (Fm -> Bb: F G F Eb G C G F)
      makeBar({
        bass: [
          ["F2", 0],
          ["Bb2", 4],
        ],
        guitar: ["F3", "Ab3", "C4", "F4"],
        choir: ["F3", "Ab3", "C4"],
        lead: [
          ["F4", 0, 1, 0],
          ["G4", 1, 1, 0],
          ["F4", 2, 1, 0],
          ["Eb4", 3, 1, 0],
          ["G4", 4, 1, 0],
          ["C4", 5, 1, 0],
          ["G4", 6, 1, 0],
          ["F4", 7, 1, 0],
        ],
      }),
      // "And if it's real, well I don't want to know..." (Ab -> G7 -> C7)
      makeBar({
        bass: [
          ["Ab2", 0],
          ["G2", 4],
          ["C3", 6],
        ],
        guitar: ["Eb3", "Ab3", "C4", "G4"],
        choir: ["G3", "Bb3", "E4"],
        lead: [
          ["G4", 0, 1, 0],
          ["F4", 1, 1, 0],
          ["Eb4", 2, 1, 0],
          ["Db4", 3, 1, 0],
          ["F4", 4, 2, -0.2],
          ["E4", 6, 2, 0],
        ],
      }),
      // Chorus: "Don't speak" (Fm -> Bbm: F4 ---- Ab4)
      makeBar({
        bass: [
          ["F2", 0],
          ["C3", 2],
          ["Bb2", 4],
          ["F2", 6],
        ],
        guitar: ["F3", "Ab3", "C4", "F4"],
        choir: ["F3", "Ab3", "C4"],
        lead: [
          ["F4", 0, 3, -0.4],
          ["Ab4", 3, 5, -0.35],
        ],
      }),
      // "I know just what you're sayin'" (Eb -> C: C Db F G F Ab G)
      makeBar({
        bass: [
          ["Eb2", 0],
          ["Bb2", 2],
          ["C3", 4],
          ["G2", 6],
        ],
        guitar: ["Eb3", "G3", "Bb3", "Eb4"],
        choir: ["G3", "Bb3", "Eb4"],
        lead: [
          ["C4", 0, 1, 0],
          ["Db4", 1, 1, 0],
          ["F4", 2, 1, 0],
          ["G4", 3, 2, -0.25],
          ["F4", 5, 1, 0],
          ["Ab4", 6, 1, 0],
          ["G4", 7, 1, 0],
        ],
      }),
      // "So please stop explainin'" (Bbm -> C: C F G F G Ab)
      makeBar({
        bass: [
          ["Bb2", 0],
          ["F2", 2],
          ["C3", 4],
          ["G2", 6],
        ],
        guitar: ["Bb3", "Db4", "F4", "Bb4"],
        choir: ["F3", "Bb3", "Db4"],
        lead: [
          ["C4", 0, 2, 0],
          ["F4", 2, 1, 0],
          ["G4", 3, 2, -0.25],
          ["F4", 5, 1, 0],
          ["G4", 6, 1, 0],
          ["Ab4", 7, 1, 0],
        ],
      }),
      // "Don't tell me 'cause it hurts" (C -> Fm: C C E G E F)
      makeBar({
        bass: [
          ["C3", 0],
          ["G2", 2],
          ["F2", 4],
          ["C3", 6],
        ],
        guitar: ["C3", "E3", "G3", "C4"],
        choir: ["E3", "G3", "C4"],
        lead: [
          ["C4", 0, 1, 0],
          ["C4", 1, 1, 0],
          ["E4", 2, 1, 0],
          ["G4", 3, 1, 0],
          ["E4", 4, 1, 0],
          ["F4", 5, 3, -0.3],
        ],
      }),
      // Chorus 2: "Don't speak" (Fm -> Bbm: F4 ---- Ab4)
      makeBar({
        bass: [
          ["F2", 0],
          ["C3", 2],
          ["Bb2", 4],
          ["F2", 6],
        ],
        guitar: ["F3", "Ab3", "C4", "F4"],
        choir: ["F3", "Ab3", "C4"],
        lead: [
          ["F4", 0, 3, -0.4],
          ["Ab4", 3, 5, -0.35],
        ],
      }),
      // "I know what you're thinkin'" (Eb -> C: F F G F Ab G)
      makeBar({
        bass: [
          ["Eb2", 0],
          ["Bb2", 2],
          ["C3", 4],
          ["G2", 6],
        ],
        guitar: ["Eb3", "G3", "Bb3", "Eb4"],
        choir: ["G3", "Bb3", "Eb4"],
        lead: [
          ["F4", 1, 1, 0],
          ["F4", 2, 1, 0],
          ["G4", 3, 2, -0.25],
          ["F4", 5, 1, 0],
          ["Ab4", 6, 1, 0],
          ["G4", 7, 1, 0],
        ],
      }),
      // "I don't need your reasons" (Bbm -> C: C F G Ab G Ab)
      makeBar({
        bass: [
          ["Bb2", 0],
          ["F2", 2],
          ["C3", 4],
          ["G2", 6],
        ],
        guitar: ["Bb3", "Db4", "F4", "Bb4"],
        choir: ["F3", "Bb3", "Db4"],
        lead: [
          ["C4", 0, 2, 0],
          ["F4", 2, 1, 0],
          ["G4", 3, 1, 0],
          ["Ab4", 4, 2, -0.25],
          ["G4", 6, 1, 0],
          ["Ab4", 7, 1, 0],
        ],
      }),
      // "Don't tell me 'cause it hurts!" (Bbm -> C -> Fm: C5 C5 Bb4 Bb4 Ab4 Ab4 -> F4)
      makeBar({
        bass: [
          ["Bb2", 0],
          ["C3", 3],
          ["F2", 6],
        ],
        guitar: ["F3", "Ab3", "C4", "F4"],
        choir: ["F3", "Ab3", "C4"],
        lead: [
          ["C5", 0, 1, 0],
          ["C5", 1, 1, 0],
          ["Bb4", 2, 1, 0],
          ["Bb4", 3, 1, 0],
          ["Ab4", 4, 2, -0.3],
          ["F4", 6, 2, -0.25],
        ],
      }),
    ],
  },
  // 2. The Black Keys — "Weight of Love" (2014, E minor Dorian: Em -> A vamp into Em -> G -> D -> C)
  {
    title: "Weight of Love",
    style: "rock",
    stepSec: 0.2,
    stepsPerBar: 12,
    brush: [0, 3, 6, 9],
    backbeat: [3, 9],
    bars: [
      // Hypnotic Em -> A (Asus4 -> A) Dorian intro + soaring pentatonic guitar lead
      makeBar({
        bass: [
          ["E2", 0],
          ["E2", 6],
          ["B2", 9],
        ],
        guitar: ["E3", "G3", "B3", "E4"],
        choir: ["G3", "B3", "E4"],
        lead: [
          ["B4", 0, 6, -0.8],
          ["A4", 6, 3, 0],
          ["G4", 9, 3, -0.3],
        ],
      }),
      makeBar({
        bass: [
          ["A2", 0],
          ["A2", 6],
          ["E2", 9],
        ],
        guitar: ["E3", "A3", "D4", "C#4"],
        choir: ["A3", "C#4", "E4"],
        lead: [
          ["E4", 0, 5, -0.4],
          ["G4", 5, 1, 0],
          ["A4", 6, 6, -0.6],
        ],
      }),
      makeBar({
        bass: [
          ["E2", 0],
          ["G2", 6],
          ["B2", 9],
        ],
        guitar: ["E3", "G3", "B3", "E4"],
        choir: ["G3", "B3", "E4"],
        lead: [
          ["D5", 0, 5, -1.0],
          ["E5", 5, 4, -0.4],
          ["D5", 9, 3, 0],
        ],
      }),
      makeBar({
        bass: [
          ["A2", 0],
          ["A2", 6],
          ["G2", 9],
        ],
        guitar: ["E3", "A3", "D4", "C#4"],
        choir: ["A3", "C#4", "E4"],
        lead: [
          ["B4", 0, 4, -0.5],
          ["A4", 4, 2, 0],
          ["G4", 6, 3, -0.4],
          ["E4", 9, 3, 0],
        ],
      }),
      // Break & Chorus: "Don't give yourself away to the weight of love" (Em -> G -> D -> C)
      makeBar({
        bass: [
          ["E2", 0],
          ["B2", 6],
          ["E2", 9],
        ],
        guitar: ["E3", "G3", "B3", "E4"],
        choir: ["G3", "B3", "E4"],
        lead: [
          ["E4", 0, 2, 0],
          ["G4", 2, 2, -0.3],
          ["B4", 4, 4, -0.5],
          ["A4", 8, 2, 0],
          ["G4", 10, 2, 0],
        ],
      }),
      makeBar({
        bass: [
          ["G2", 0],
          ["D3", 6],
          ["G2", 9],
        ],
        guitar: ["G3", "B3", "D4", "G4"],
        choir: ["G3", "B3", "D4"],
        lead: [
          ["B4", 0, 5, -0.4],
          ["A4", 5, 1, 0],
          ["G4", 6, 3, 0],
          ["E4", 9, 3, 0],
        ],
      }),
      makeBar({
        bass: [
          ["D2", 0],
          ["A2", 6],
          ["D2", 9],
        ],
        guitar: ["D3", "A3", "D4", "F#4"],
        choir: ["F#3", "A3", "D4"],
        lead: [
          ["F#4", 0, 4, -0.4],
          ["G4", 4, 2, 0],
          ["A4", 6, 3, -0.3],
          ["F#4", 9, 3, 0],
        ],
      }),
      makeBar({
        bass: [
          ["C3", 0],
          ["G2", 6],
          ["B2", 9],
        ],
        guitar: ["C3", "G3", "C4", "E4"],
        choir: ["E3", "G3", "C4"],
        lead: [
          ["G4", 0, 4, -0.4],
          ["E4", 4, 2, 0],
          ["D4", 6, 3, 0],
          ["E4", 9, 3, -0.3],
        ],
      }),
    ],
  },
];

const ELVIS_SUMMER = [
  // John Philip Sousa — "The Stars and Stripes Forever" (1896, Ab major Grand Trio March)
  {
    title: "Stars and Stripes Forever",
    style: "march",
    stepSec: 0.125,
    stepsPerBar: 8,
    brush: [0, 2, 4, 6],
    backbeat: [2, 6],
    bars: [
      // "Hur-rah for" (C5 half | Bb4 q Ab4 q)
      makeBar({
        bass: [
          ["Ab2", 0],
          ["Eb2", 4],
        ],
        guitar: ["Ab3", "C4", "Eb4", "Ab4"],
        choir: ["Ab3", "C4", "Eb4"],
        lead: [
          ["C5", 0, 4, 0],
          ["Bb4", 4, 2, 0],
          ["Ab4", 6, 2, 0],
        ],
      }),
      // "the flag of" (Ab4 half | G4 q Ab4 q)
      makeBar({
        bass: [
          ["Ab2", 0],
          ["Eb2", 4],
        ],
        guitar: ["Ab3", "C4", "Eb4", "Ab4"],
        choir: ["Ab3", "C4", "Eb4"],
        lead: [
          ["Ab4", 0, 4, 0],
          ["G4", 4, 2, 0],
          ["Ab4", 6, 2, 0],
        ],
      }),
      // "the free!" (Ab4 half | G4 q Ab4 q)
      makeBar({
        bass: [
          ["Ab2", 0],
          ["Eb2", 4],
        ],
        guitar: ["Ab3", "C4", "Eb4", "Ab4"],
        choir: ["Ab3", "C4", "Eb4"],
        lead: [
          ["Ab4", 0, 4, 0],
          ["G4", 4, 2, 0],
          ["Ab4", 6, 2, 0],
        ],
      }),
      // "May it wave" (Bb4 half | Ab4 q F4 q)
      makeBar({
        bass: [
          ["Db2", 0],
          ["Ab2", 4],
        ],
        guitar: ["F3", "Ab3", "Db4", "F4"],
        choir: ["F3", "Ab3", "Db4"],
        lead: [
          ["Bb4", 0, 4, 0],
          ["Ab4", 4, 2, 0],
          ["F4", 6, 2, 0],
        ],
      }),
      // "as our stan-" (F4 half | E4 q F4 q)
      makeBar({
        bass: [
          ["Db2", 0],
          ["F2", 4],
        ],
        guitar: ["F3", "Ab3", "Db4", "F4"],
        choir: ["F3", "Ab3", "Db4"],
        lead: [
          ["F4", 0, 4, 0],
          ["E4", 4, 2, 0],
          ["F4", 6, 2, 0],
        ],
      }),
      // "-dard for-ev-" (Ab4 half | F4 q E4 q)
      makeBar({
        bass: [
          ["Ab2", 0],
          ["F2", 4],
        ],
        guitar: ["Ab3", "C4", "Eb4", "Ab4"],
        choir: ["Ab3", "C4", "Eb4"],
        lead: [
          ["Ab4", 0, 4, 0],
          ["F4", 4, 2, 0],
          ["E4", 6, 2, 0],
        ],
      }),
      // "-er!" (Eb4 half | Eb4 q D4 q)
      makeBar({
        bass: [
          ["Eb2", 0],
          ["Bb2", 4],
        ],
        guitar: ["G3", "Bb3", "Eb4", "G4"],
        choir: ["G3", "Bb3", "Eb4"],
        lead: [
          ["Eb4", 0, 4, 0],
          ["Eb4", 4, 2, 0],
          ["D4", 6, 2, 0],
        ],
      }),
      makeBar({
        bass: [
          ["Eb2", 0],
          ["Bb2", 4],
        ],
        guitar: ["G3", "Bb3", "Db4", "Eb4"],
        choir: ["G3", "Bb3", "Db4"],
        lead: [["Eb4", 0, 7, 0]],
      }),
      // "The gem of the land and the sea,"
      makeBar({
        bass: [
          ["Ab2", 0],
          ["Eb2", 4],
        ],
        guitar: ["Ab3", "C4", "Eb4", "Ab4"],
        choir: ["Ab3", "C4", "Eb4"],
        lead: [
          ["C5", 0, 4, 0],
          ["Bb4", 4, 2, 0],
          ["Ab4", 6, 2, 0],
        ],
      }),
      makeBar({
        bass: [
          ["Ab2", 0],
          ["Eb2", 4],
        ],
        guitar: ["Ab3", "C4", "Eb4", "Ab4"],
        choir: ["Ab3", "C4", "Eb4"],
        lead: [
          ["Ab4", 0, 4, 0],
          ["G4", 4, 2, 0],
          ["Ab4", 6, 2, 0],
        ],
      }),
      makeBar({
        bass: [
          ["C2", 0],
          ["G2", 4],
        ],
        guitar: ["G3", "C4", "Eb4", "G4"],
        choir: ["G3", "C4", "Eb4"],
        lead: [
          ["C5", 0, 4, 0],
          ["Bb4", 4, 2, 0],
          ["G4", 6, 2, 0],
        ],
      }),
      // "The banner of the right!"
      makeBar({
        bass: [
          ["Bb2", 0],
          ["F2", 4],
        ],
        guitar: ["F3", "Bb3", "D4", "Ab4"],
        choir: ["F3", "Bb3", "D4"],
        lead: [
          ["G4", 0, 4, 0],
          ["F#4", 4, 2, 0],
          ["G4", 6, 2, 0],
        ],
      }),
      makeBar({
        bass: [
          ["Bb2", 0],
          ["F2", 4],
        ],
        guitar: ["F3", "Bb3", "D4", "Ab4"],
        choir: ["F3", "Bb3", "D4"],
        lead: [
          ["Bb4", 0, 4, 0],
          ["G4", 4, 2, 0],
          ["F4", 6, 2, 0],
        ],
      }),
      makeBar({
        bass: [
          ["Eb2", 0],
          ["Bb2", 4],
        ],
        guitar: ["G3", "Bb3", "Db4", "Eb4"],
        choir: ["G3", "Bb3", "Db4"],
        lead: [
          ["Eb4", 0, 6, 0],
          ["Eb5", 6, 2, 0],
        ],
      }),
      // Grand finale: "That by their might and by their right, it waves forever!"
      makeBar({
        bass: [
          ["Ab2", 0],
          ["Db2", 4],
        ],
        guitar: ["Ab3", "C4", "Eb4", "Ab4"],
        choir: ["Ab3", "C4", "Eb4"],
        lead: [
          ["Db5", 0, 2, 0],
          ["C5", 2, 2, 0],
          ["Bb4", 4, 2, 0],
          ["C5", 6, 2, 0],
        ],
      }),
      makeBar({
        bass: [
          ["Eb2", 0],
          ["Ab2", 4],
        ],
        guitar: ["Ab3", "C4", "Eb4", "Ab4"],
        choir: ["Ab3", "C4", "Eb4"],
        lead: [
          ["Bb4", 0, 2, 0],
          ["G4", 2, 2, 0],
          ["Ab4", 4, 4, 0],
        ],
      }),
    ],
  },
];

// ============================================================================
// 2. FIREBOX ZONE SUITES (energetic rockabilly / driving seasonal renders)
// ============================================================================

const FIRE_BY_HOLIDAY = {
  dec: [
    // Bobby Helms — "Jingle Bell Rock" (1957, D major rockabilly)
    {
      title: "Jingle Bell Rock",
      style: "fire",
      stepSec: 0.14,
      stepsPerBar: 8,
      brush: [0, 2, 4, 6],
      backbeat: [2, 6],
      bars: [
        // "Jingle bell, jingle bell, jingle bell rock" (eighth, eighth, quarter)
        makeBar({
          bass: [
            ["D2", 0],
            ["F#2", 2],
            ["A2", 4],
            ["B2", 6],
          ],
          guitar: ["D3", "F#3", "A3", "D4"],
          lead: [
            ["D5", 0, 1, 0],
            ["D5", 1, 1, 0],
            ["D5", 2, 2, -0.25],
            ["C#5", 4, 1, 0],
            ["C#5", 5, 1, 0],
            ["C#5", 6, 2, -0.25],
          ],
        }),
        makeBar({
          bass: [
            ["B2", 0],
            ["F#2", 2],
            ["A2", 4],
            ["B2", 6],
          ],
          guitar: ["D3", "F#3", "B3", "D4"],
          lead: [
            ["B4", 0, 1, 0],
            ["C#5", 1, 1, 0],
            ["B4", 2, 2, -0.2],
            ["F#4", 4, 4, -0.3],
          ],
        }),
        // "Jingle bells swing and jingle bells ring" (B C# B F# A | B C# B G)
        makeBar({
          bass: [
            ["E2", 0],
            ["G2", 2],
            ["B2", 4],
            ["G2", 6],
          ],
          guitar: ["E3", "G3", "B3", "D4"],
          lead: [
            ["B4", 0, 1, 0],
            ["C#5", 1, 1, 0],
            ["B4", 2, 1, 0],
            ["F#4", 3, 1, 0],
            ["A4", 4, 4, -0.3],
          ],
        }),
        makeBar({
          bass: [
            ["A2", 0],
            ["C#3", 2],
            ["E3", 4],
            ["G2", 6],
          ],
          guitar: ["E3", "A3", "C#4", "G4"],
          lead: [
            ["B4", 0, 1, 0],
            ["C#5", 1, 1, 0],
            ["B4", 2, 1, 0],
            ["G4", 3, 5, -0.3],
          ],
        }),
        // "Snowing and blowing up bushels of fun" (E F# F# A B A | E F# G A)
        makeBar({
          bass: [
            ["E2", 0],
            ["G2", 2],
            ["B2", 4],
            ["E2", 6],
          ],
          guitar: ["E3", "G3", "B3", "E4"],
          lead: [
            ["E4", 0, 1, 0],
            ["F#4", 1, 1, 0],
            ["F#4", 2, 1, 0],
            ["A4", 3, 1, 0],
            ["B4", 4, 2, -0.3],
            ["A4", 6, 2, 0],
          ],
        }),
        makeBar({
          bass: [
            ["A2", 0],
            ["C#3", 2],
            ["E3", 4],
            ["A2", 6],
          ],
          guitar: ["E3", "A3", "C#4", "G4"],
          lead: [
            ["E4", 0, 2, 0],
            ["F#4", 2, 2, 0],
            ["G4", 4, 2, 0],
            ["A4", 6, 2, 0],
          ],
        }),
        // "Now the jingle hop has begun!" (B A B A B B E E -> D)
        makeBar({
          bass: [
            ["E2", 0],
            ["G#2", 2],
            ["A2", 4],
            ["E2", 6],
          ],
          guitar: ["E3", "A3", "C#4", "E4"],
          lead: [
            ["B4", 0, 1, 0],
            ["A4", 1, 1, 0],
            ["B4", 2, 1, 0],
            ["A4", 3, 1, 0],
            ["B4", 4, 1, 0],
            ["B4", 5, 1, 0],
            ["E4", 6, 2, 0],
          ],
        }),
        makeBar({
          bass: [
            ["D2", 0],
            ["A2", 4],
            ["D2", 6],
          ],
          guitar: ["D3", "F#3", "A3", "D4"],
          lead: [
            ["E4", 0, 2, 0],
            ["D4", 2, 6, -0.3],
          ],
        }),
      ],
    },
  ],
  oct: [
    // Edvard Grieg — "In the Hall of the Mountain King" (A minor driving firebox stomp)
    {
      title: "Hall of the Mountain King",
      style: "fire",
      stepSec: 0.145,
      stepsPerBar: 8,
      brush: [0, 2, 4, 6],
      backbeat: [2, 6],
      bars: [
        // A B C D E C E
        makeBar({
          bass: [
            ["A2", 0],
            ["E2", 4],
          ],
          guitar: ["A3", "C4", "E4", "A4"],
          lead: [
            ["A4", 0, 1, 0],
            ["B4", 1, 1, 0],
            ["C5", 2, 1, 0],
            ["D5", 3, 1, 0],
            ["E5", 4, 1, 0],
            ["C5", 5, 1, 0],
            ["E5", 6, 2, 0],
          ],
        }),
        // Eb B Eb | D Bb D
        makeBar({
          bass: [
            ["F2", 0],
            ["E2", 4],
          ],
          guitar: ["A3", "B3", "Eb4", "F4"],
          lead: [
            ["Eb5", 0, 1, 0],
            ["B4", 1, 1, 0],
            ["Eb5", 2, 2, 0],
            ["D5", 4, 1, 0],
            ["Bb4", 5, 1, 0],
            ["D5", 6, 2, 0],
          ],
        }),
        // A B C D E C E A
        makeBar({
          bass: [
            ["A2", 0],
            ["E2", 4],
          ],
          guitar: ["A3", "C4", "E4", "A4"],
          lead: [
            ["A4", 0, 1, 0],
            ["B4", 1, 1, 0],
            ["C5", 2, 1, 0],
            ["D5", 3, 1, 0],
            ["E5", 4, 1, 0],
            ["C5", 5, 1, 0],
            ["E5", 6, 1, 0],
            ["A5", 7, 1, 0],
          ],
        }),
        // G E C E G
        makeBar({
          bass: [
            ["C3", 0],
            ["G2", 4],
          ],
          guitar: ["C4", "E4", "G4", "C5"],
          lead: [
            ["G5", 0, 1, 0],
            ["E5", 1, 1, 0],
            ["C5", 2, 1, 0],
            ["E5", 3, 1, 0],
            ["G5", 4, 4, 0],
          ],
        }),
        // B section: E F# G# A B G# B | C A C | B G# B
        makeBar({
          bass: [
            ["E2", 0],
            ["B2", 4],
          ],
          guitar: ["E3", "G#3", "B3", "E4"],
          lead: [
            ["E4", 0, 1, 0],
            ["F#4", 1, 1, 0],
            ["G#4", 2, 1, 0],
            ["A4", 3, 1, 0],
            ["B4", 4, 1, 0],
            ["G#4", 5, 1, 0],
            ["B4", 6, 2, 0],
          ],
        }),
        makeBar({
          bass: [
            ["F2", 0],
            ["E2", 4],
          ],
          guitar: ["E3", "A3", "C4", "E4"],
          lead: [
            ["C5", 0, 1, 0],
            ["A4", 1, 1, 0],
            ["C5", 2, 2, 0],
            ["B4", 4, 1, 0],
            ["G#4", 5, 1, 0],
            ["B4", 6, 2, 0],
          ],
        }),
        // Driving return to A minor
        makeBar({
          bass: [
            ["E2", 0],
            ["G#2", 2],
            ["B2", 4],
            ["E2", 6],
          ],
          guitar: ["E3", "G#3", "B3", "E4"],
          lead: [
            ["E4", 0, 1, 0],
            ["F#4", 1, 1, 0],
            ["G#4", 2, 1, 0],
            ["A4", 3, 1, 0],
            ["B4", 4, 1, 0],
            ["G#4", 5, 1, 0],
            ["B4", 6, 2, 0],
          ],
        }),
        makeBar({
          bass: [
            ["A2", 0],
            ["E2", 4],
            ["A2", 6],
          ],
          guitar: ["A3", "C4", "E4", "A4"],
          lead: [
            ["C5", 0, 1, 0],
            ["A4", 1, 1, 0],
            ["C5", 2, 2, 0],
            ["A4", 4, 4, 0],
          ],
        }),
      ],
    },
  ],
  feb: [
    // Elvis Presley — "Burning Love" (1972, D major rockabilly stomp: D -> G -> A -> D)
    {
      title: "Burning Love",
      style: "fire",
      stepSec: 0.138,
      stepsPerBar: 8,
      brush: [0, 2, 4, 6],
      backbeat: [2, 6],
      bars: [
        // Iconic opening D -> C/D -> G/D guitar riff + "Lord almighty!"
        makeBar({
          bass: [
            ["D2", 0],
            ["D2", 3],
            ["G2", 4],
            ["A2", 6],
          ],
          guitar: ["D3", "F#3", "A3", "D4"],
          lead: [
            ["F#4", 0, 2, -0.4],
            ["F#4", 2, 1, 0],
            ["E4", 3, 1, 0],
            ["D4", 4, 2, 0],
            ["B3", 6, 2, 0],
          ],
        }),
        // "I feel my temperature rising"
        makeBar({
          bass: [
            ["D2", 0],
            ["F#2", 2],
            ["G2", 4],
            ["A2", 6],
          ],
          guitar: ["D3", "G3", "B3", "D4"],
          lead: [
            ["D4", 0, 1, 0],
            ["E4", 1, 1, 0],
            ["F#4", 2, 1, 0],
            ["F#4", 3, 1, 0],
            ["F#4", 4, 1, 0],
            ["E4", 5, 1, 0],
            ["D4", 6, 2, -0.3],
          ],
        }),
        // "Higher, higher, it's burning through to my soul!"
        makeBar({
          bass: [
            ["B2", 0],
            ["B2", 2],
            ["A2", 4],
            ["G2", 6],
          ],
          guitar: ["D3", "F#3", "B3", "D4"],
          lead: [
            ["A4", 0, 2, -0.4],
            ["F#4", 2, 2, 0],
            ["A4", 4, 2, -0.4],
            ["F#4", 6, 2, 0],
          ],
        }),
        makeBar({
          bass: [
            ["G2", 0],
            ["G2", 2],
            ["A2", 4],
            ["A2", 6],
          ],
          guitar: ["G3", "B3", "D4", "G4"],
          lead: [
            ["G4", 0, 1, 0],
            ["A4", 1, 1, 0],
            ["B4", 2, 2, -0.3],
            ["A4", 4, 2, 0],
            ["F#4", 6, 2, 0],
          ],
        }),
        // Chorus: "Just a hunk, a hunk of burning love!"
        makeBar({
          bass: [
            ["G2", 0],
            ["A2", 2],
            ["D2", 4],
            ["D2", 6],
          ],
          guitar: ["G3", "B3", "A3", "D4"],
          lead: [
            ["D4", 0, 1, 0],
            ["E4", 1, 1, 0],
            ["F#4", 2, 2, -0.4],
            ["E4", 4, 1, 0],
            ["F#4", 5, 1, 0],
            ["A4", 6, 2, -0.4],
          ],
        }),
        makeBar({
          bass: [
            ["G2", 0],
            ["A2", 4],
            ["D2", 6],
          ],
          guitar: ["D3", "F#3", "A3", "D4"],
          lead: [
            ["B4", 0, 2, -0.4],
            ["A4", 2, 2, 0],
            ["F#4", 4, 1, 0],
            ["D4", 5, 3, -0.3],
          ],
        }),
      ],
    },
  ],
  jul: [
    // Traditional — "Yankee Doodle" (G major lively rockabilly march)
    {
      title: "Yankee Doodle",
      style: "fire",
      stepSec: 0.135,
      stepsPerBar: 8,
      brush: [0, 2, 4, 6],
      backbeat: [2, 6],
      bars: [
        // G G A B | G B A (D)
        makeBar({
          bass: [
            ["G2", 0],
            ["D2", 4],
          ],
          guitar: ["G3", "B3", "D4", "G4"],
          lead: [
            ["G4", 0, 2, 0],
            ["G4", 2, 2, 0],
            ["A4", 4, 2, 0],
            ["B4", 6, 2, 0],
          ],
        }),
        makeBar({
          bass: [
            ["G2", 0],
            ["D2", 4],
          ],
          guitar: ["G3", "B3", "D4", "F#4"],
          lead: [
            ["G4", 0, 2, 0],
            ["B4", 2, 2, 0],
            ["A4", 4, 4, 0],
          ],
        }),
        // G G A B | G F#
        makeBar({
          bass: [
            ["G2", 0],
            ["D2", 4],
          ],
          guitar: ["G3", "B3", "D4", "G4"],
          lead: [
            ["G4", 0, 2, 0],
            ["G4", 2, 2, 0],
            ["A4", 4, 2, 0],
            ["B4", 6, 2, 0],
          ],
        }),
        makeBar({
          bass: [
            ["G2", 0],
            ["D2", 4],
          ],
          guitar: ["D3", "F#3", "A3", "D4"],
          lead: [
            ["G4", 0, 4, 0],
            ["F#4", 4, 4, 0],
          ],
        }),
        // G G A B | C B A G | F# D E F# | G G
        makeBar({
          bass: [
            ["G2", 0],
            ["C3", 4],
          ],
          guitar: ["G3", "B3", "D4", "G4"],
          lead: [
            ["G4", 0, 2, 0],
            ["G4", 2, 2, 0],
            ["A4", 4, 2, 0],
            ["B4", 6, 2, 0],
          ],
        }),
        makeBar({
          bass: [
            ["C3", 0],
            ["G2", 4],
          ],
          guitar: ["C3", "E3", "G3", "C4"],
          lead: [
            ["C5", 0, 2, 0],
            ["B4", 2, 2, 0],
            ["A4", 4, 2, 0],
            ["G4", 6, 2, 0],
          ],
        }),
        makeBar({
          bass: [
            ["D2", 0],
            ["A2", 4],
          ],
          guitar: ["D3", "F#3", "A3", "C4"],
          lead: [
            ["F#4", 0, 2, 0],
            ["D4", 2, 2, 0],
            ["E4", 4, 2, 0],
            ["F#4", 6, 2, 0],
          ],
        }),
        makeBar({
          bass: [
            ["G2", 0],
            ["D2", 4],
          ],
          guitar: ["G3", "B3", "D4", "G4"],
          lead: [
            ["G4", 0, 4, 0],
            ["G4", 4, 4, 0],
          ],
        }),
        // Chorus: "Yankee Doodle keep it up!" (E. F# E D | E F# G | D. E D C | B D)
        makeBar({
          bass: [
            ["C3", 0],
            ["G2", 4],
          ],
          guitar: ["C3", "E3", "G3", "C4"],
          lead: [
            ["E4", 0, 3, 0],
            ["F#4", 3, 1, 0],
            ["E4", 4, 2, 0],
            ["D4", 6, 2, 0],
          ],
        }),
        makeBar({
          bass: [
            ["C3", 0],
            ["G2", 4],
          ],
          guitar: ["C3", "E3", "G3", "C4"],
          lead: [
            ["E4", 0, 2, 0],
            ["F#4", 2, 2, 0],
            ["G4", 4, 4, 0],
          ],
        }),
        makeBar({
          bass: [
            ["D2", 0],
            ["G2", 4],
          ],
          guitar: ["D3", "F#3", "A3", "C4"],
          lead: [
            ["D4", 0, 3, 0],
            ["E4", 3, 1, 0],
            ["D4", 4, 2, 0],
            ["C4", 6, 2, 0],
          ],
        }),
        makeBar({
          bass: [
            ["G2", 0],
            ["D2", 4],
          ],
          guitar: ["G3", "B3", "D4", "G4"],
          lead: [
            ["B3", 0, 4, 0],
            ["D4", 4, 4, 0],
          ],
        }),
        // "Mind the music and the step, and with the girls be handy!"
        makeBar({
          bass: [
            ["C3", 0],
            ["G2", 4],
          ],
          guitar: ["C3", "E3", "G3", "C4"],
          lead: [
            ["E4", 0, 3, 0],
            ["F#4", 3, 1, 0],
            ["E4", 4, 2, 0],
            ["D4", 6, 2, 0],
          ],
        }),
        makeBar({
          bass: [
            ["C3", 0],
            ["E2", 4],
          ],
          guitar: ["C3", "E3", "G3", "C4"],
          lead: [
            ["E4", 0, 2, 0],
            ["F#4", 2, 2, 0],
            ["G4", 4, 2, 0],
            ["E4", 6, 2, 0],
          ],
        }),
        makeBar({
          bass: [
            ["D2", 0],
            ["A2", 4],
          ],
          guitar: ["D3", "F#3", "A3", "C4"],
          lead: [
            ["D4", 0, 2, 0],
            ["G4", 2, 2, 0],
            ["F#4", 4, 2, 0],
            ["A4", 6, 2, 0],
          ],
        }),
        makeBar({
          bass: [
            ["G2", 0],
            ["D2", 4],
          ],
          guitar: ["G3", "B3", "D4", "G4"],
          lead: [
            ["G4", 0, 4, 0],
            ["G4", 4, 4, 0],
          ],
        }),
      ],
    },
  ],
};

// ============================================================================
// 3. WINDOW-SIDE CHAMBER CLASSICAL SUITES
// ============================================================================

const CLASSICAL_BY_HOLIDAY = {
  dec: [
    // Mykola Leontovych — "Carol of the Bells" (E minor, 3/4 iconic 4-note ostinato)
    {
      title: "Carol of the Bells",
      style: "classical",
      stepSec: 0.165,
      stepsPerBar: 6,
      bars: [
        // 4 bars of iconic G-F#-G-E ostinato over descending Em -> D -> C -> B7 bass
        makeBar({
          bass: [["E3", 0]],
          guitar: ["E3", "B3", "E4", "G4"],
          choir: ["E4", "G4", "B4"],
          lead: [
            ["G4", 0, 2, 0],
            ["F#4", 2, 1, 0],
            ["G4", 3, 1, 0],
            ["E4", 4, 2, 0],
          ],
        }),
        makeBar({
          bass: [["D3", 0]],
          guitar: ["D3", "B3", "D4", "G4"],
          choir: ["D4", "G4", "B4"],
          lead: [
            ["G4", 0, 2, 0],
            ["F#4", 2, 1, 0],
            ["G4", 3, 1, 0],
            ["E4", 4, 2, 0],
          ],
        }),
        makeBar({
          bass: [["C3", 0]],
          guitar: ["C3", "G3", "C4", "E4"],
          choir: ["C4", "E4", "G4"],
          lead: [
            ["G4", 0, 2, 0],
            ["F#4", 2, 1, 0],
            ["G4", 3, 1, 0],
            ["E4", 4, 2, 0],
          ],
        }),
        makeBar({
          bass: [["B2", 0]],
          guitar: ["B2", "F#3", "B3", "D#4"],
          choir: ["B3", "D#4", "F#4"],
          lead: [
            ["G4", 0, 2, 0],
            ["F#4", 2, 1, 0],
            ["G4", 3, 1, 0],
            ["E4", 4, 2, 0],
          ],
        }),
        // Rising theme: B-A-B-G -> E5-D5-C5-B4 -> A4-A4-B4-A4-G4
        makeBar({
          bass: [["E3", 0]],
          guitar: ["E3", "B3", "E4", "G4"],
          choir: ["G4", "B4", "E5"],
          lead: [
            ["B4", 0, 2, 0],
            ["A4", 2, 1, 0],
            ["B4", 3, 1, 0],
            ["G4", 4, 2, 0],
          ],
        }),
        makeBar({
          bass: [["D3", 0]],
          guitar: ["D3", "A3", "D4", "F#4"],
          choir: ["F#4", "A4", "D5"],
          lead: [
            ["B4", 0, 2, 0],
            ["A4", 2, 1, 0],
            ["B4", 3, 1, 0],
            ["G4", 4, 2, 0],
          ],
        }),
        makeBar({
          bass: [["C3", 0]],
          guitar: ["C3", "G3", "C4", "E4"],
          choir: ["E4", "G4", "C5"],
          lead: [
            ["E5", 0, 2, 0],
            ["D5", 2, 1, 0],
            ["C5", 3, 1, 0],
            ["B4", 4, 2, 0],
          ],
        }),
        makeBar({
          bass: [["B2", 0]],
          guitar: ["B2", "F#3", "B3", "D#4"],
          choir: ["B3", "D#4", "F#4"],
          lead: [
            ["A4", 0, 1, 0],
            ["A4", 1, 1, 0],
            ["B4", 2, 1, 0],
            ["A4", 3, 1, 0],
            ["G4", 4, 2, 0],
          ],
        }),
        // "Merry, merry, merry, merry Christmas!" (B3 C#4 D#4 E4 F#4 G4 -> A4 B4 A4 G4)
        makeBar({
          bass: [["B2", 0]],
          guitar: ["B2", "F#3", "B3", "E4"],
          choir: ["B3", "E4", "G4"],
          lead: [
            ["B3", 0, 1, 0],
            ["C#4", 1, 1, 0],
            ["D#4", 2, 1, 0],
            ["E4", 3, 1, 0],
            ["F#4", 4, 1, 0],
            ["G4", 5, 1, 0],
          ],
        }),
        makeBar({
          bass: [["E2", 0]],
          guitar: ["E3", "B3", "E4", "G4"],
          choir: ["E4", "G4", "B4"],
          lead: [
            ["A4", 0, 2, 0],
            ["B4", 2, 1, 0],
            ["A4", 3, 1, 0],
            ["G4", 4, 2, 0],
          ],
        }),
        makeBar({
          bass: [["B2", 0]],
          guitar: ["B2", "F#3", "B3", "D#4"],
          choir: ["B3", "D#4", "F#4"],
          lead: [
            ["F#4", 0, 2, 0],
            ["E4", 2, 2, 0],
            ["D#4", 4, 2, 0],
          ],
        }),
        makeBar({
          bass: [["E2", 0]],
          guitar: ["E3", "B3", "E4", "G4"],
          choir: ["E4", "G4", "B4"],
          lead: [["E4", 0, 6, 0]],
        }),
      ],
    },
  ],
  oct: [
    // The Blasting Company — "Into the Unknown" (Over the Garden Wall, C# minor wistful 3/4 parlour waltz)
    {
      title: "Into the Unknown (OTGW)",
      style: "classical",
      stepSec: 0.22,
      stepsPerBar: 6,
      bars: [
        // Piano intro motif: G#5 B5 A5 G#5 G5 G#5 | C#6 E6 A5 G#5 A5 G#5 | D#6 C6 C#6
        makeBar({
          bass: [["C#3", 0]],
          guitar: ["C#4", "E4", "G#4", "C#5"],
          choir: ["C#4", "E4", "G#4"],
          lead: [
            ["G#5", 0, 1, 0],
            ["B5", 1, 1, 0],
            ["A5", 2, 1, 0],
            ["G#5", 3, 1, 0],
            ["G5", 4, 1, 0],
            ["G#5", 5, 1, 0],
          ],
        }),
        makeBar({
          bass: [["G#2", 0]],
          guitar: ["G#3", "C4", "D#4", "G#4"],
          choir: ["C4", "D#4", "G#4"],
          lead: [
            ["C#6", 0, 1, 0],
            ["E6", 1, 1, 0],
            ["D#6", 2, 2, 0],
            ["C6", 4, 1, 0],
            ["C#6", 5, 1, 0],
          ],
        }),
        // "Led through the mist," (C#m -> B6: E4 G#4 G#4 | G#4 F#4)
        makeBar({
          bass: [["C#3", 0]],
          guitar: ["C#3", "G#3", "C#4", "E4"],
          choir: ["C#4", "E4", "G#4"],
          lead: [
            ["E4", 0, 2, 0],
            ["G#4", 2, 2, 0],
            ["G#4", 4, 2, 0],
          ],
        }),
        makeBar({
          bass: [["B2", 0]],
          guitar: ["B2", "F#3", "B3", "D#4"],
          choir: ["D#4", "F#4", "G#4"],
          lead: [
            ["G#4", 0, 3, 0],
            ["G#4", 3, 1, 0],
            ["F#4", 4, 2, 0],
          ],
        }),
        // "by the milk-light of moon," (A#dim -> F#m: G#4 F#4 F#4 E4 D#4)
        makeBar({
          bass: [["A#2", 0]],
          guitar: ["A#2", "F#3", "C#4", "F#4"],
          choir: ["C#4", "E4", "G#4"],
          lead: [
            ["G#4", 0, 2, 0],
            ["F#4", 2, 2, 0],
            ["F#4", 4, 2, 0],
          ],
        }),
        makeBar({
          bass: [["F#2", 0]],
          guitar: ["F#3", "A3", "C#4", "F#4"],
          choir: ["A3", "C#4", "F#4"],
          lead: [
            ["E4", 0, 3, 0],
            ["D#4", 3, 3, 0],
          ],
        }),
        // "All that was lost, is revealed." (C#m/G# -> Cdim -> C#m -> G#7)
        makeBar({
          bass: [["G#2", 0]],
          guitar: ["G#3", "C#4", "E4", "G#4"],
          choir: ["C#4", "E4", "G#4"],
          lead: [
            ["E4", 0, 2, 0],
            ["G#4", 2, 2, 0],
            ["D#4", 4, 2, 0],
          ],
        }),
        makeBar({
          bass: [["G#2", 0]],
          guitar: ["G#3", "C4", "D#4", "F#4"],
          choir: ["C4", "D#4", "G#4"],
          lead: [
            ["C#4", 0, 4, 0],
            ["C4", 4, 2, 0],
          ],
        }),
        // "Our long bygone burdens, mere echoes of the spring," (C#m -> B6 -> A -> G#)
        makeBar({
          bass: [["C#3", 0]],
          guitar: ["C#3", "G#3", "C#4", "E4"],
          choir: ["C#4", "E4", "G#4"],
          lead: [
            ["E4", 0, 2, 0],
            ["G#4", 2, 2, 0],
            ["G#4", 4, 2, 0],
          ],
        }),
        makeBar({
          bass: [["A2", 0]],
          guitar: ["A3", "C#4", "E4", "A4"],
          choir: ["A3", "C#4", "E4"],
          lead: [
            ["C#5", 0, 2, 0],
            ["C5", 2, 1, 0],
            ["C#5", 3, 1, 0],
            ["D#5", 4, 2, 0],
          ],
        }),
        // "If dreams can't come true, then why not pretend?" (F#m -> G#7 -> C#m)
        makeBar({
          bass: [["F#2", 0]],
          guitar: ["F#3", "A3", "C#4", "F#4"],
          choir: ["A3", "C#4", "F#4"],
          lead: [
            ["E4", 0, 2, 0],
            ["F#4", 2, 2, 0],
            ["D#4", 4, 2, 0],
          ],
        }),
        makeBar({
          bass: [
            ["G#2", 0],
            ["C#3", 4],
          ],
          guitar: ["G#3", "C4", "D#4", "C#4"],
          choir: ["C#4", "E4", "G#4"],
          lead: [
            ["C4", 0, 2, 0],
            ["D#4", 2, 2, 0],
            ["C#4", 4, 2, 0],
          ],
        }),
      ],
    },
  ],
  feb: [
    // Claude Debussy — "Clair de Lune" (transposed to C major, luminous 9/8 nocturne)
    {
      title: "Clair de Lune",
      style: "classical",
      stepSec: 0.27,
      stepsPerBar: 9,
      bars: [
        // Bar 1-2: glowing E5 -> C5 -> E5 -> C5 B4 C5 B4 G4 B4
        makeBar({
          bass: [["C3", 0]],
          guitar: ["C4", "E4", "G4", "C5"],
          choir: ["E4", "G4", "C5"],
          lead: [
            ["E5", 2, 4, 0],
            ["C5", 6, 3, 0],
          ],
        }),
        makeBar({
          bass: [["E3", 0]],
          guitar: ["E4", "G4", "B4", "E5"],
          choir: ["E4", "G4", "B4"],
          lead: [
            ["C5", 0, 2, 0],
            ["B4", 2, 2, 0],
            ["C5", 4, 1, 0],
            ["B4", 5, 4, 0],
          ],
        }),
        makeBar({
          bass: [["D3", 0]],
          guitar: ["D4", "F4", "A4", "C5"],
          choir: ["D4", "F4", "A4"],
          lead: [
            ["B4", 0, 2, 0],
            ["A4", 2, 2, 0],
            ["B4", 4, 1, 0],
            ["A4", 5, 4, 0],
          ],
        }),
        makeBar({
          bass: [["G2", 0]],
          guitar: ["D4", "F4", "G4", "B4"],
          choir: ["D4", "F4", "G4"],
          lead: [
            ["A4", 0, 2, 0],
            ["G4", 2, 2, 0],
            ["A4", 4, 1, 0],
            ["G4", 5, 4, 0],
          ],
        }),
        // Descending sigh: F4 E4 F4 E4 D4 -> C4
        makeBar({
          bass: [["A2", 0]],
          guitar: ["C4", "E4", "G4", "A4"],
          choir: ["C4", "E4", "G4"],
          lead: [
            ["G4", 0, 2, 0],
            ["F4", 2, 2, 0],
            ["E4", 4, 2, 0],
            ["F4", 6, 3, 0],
          ],
        }),
        makeBar({
          bass: [["F2", 0]],
          guitar: ["C4", "F4", "A4", "C5"],
          choir: ["C4", "F4", "A4"],
          lead: [
            ["E4", 0, 3, 0],
            ["D4", 3, 3, 0],
            ["E4", 6, 3, 0],
          ],
        }),
        makeBar({
          bass: [["G2", 0]],
          guitar: ["B3", "D4", "F4", "G4"],
          choir: ["B3", "D4", "G4"],
          lead: [
            ["D4", 0, 5, 0],
            ["C4", 5, 4, 0],
          ],
        }),
        makeBar({
          bass: [["C3", 0]],
          guitar: ["C4", "E4", "G4", "C5"],
          choir: ["E4", "G4", "C5"],
          lead: [["E4", 0, 9, 0]],
        }),
      ],
    },
  ],
  jul: [
    // Samuel A. Ward — "America the Beautiful" (C major noble chamber strings)
    {
      title: "America the Beautiful",
      style: "classical",
      stepSec: 0.22,
      stepsPerBar: 8,
      bars: [
        // Pickup G4 | "O beautiful for spacious skies" (G. E E G | G. D D E)
        makeBar({
          bass: [["C3", 0]],
          guitar: ["C4", "E4", "G4", "C5"],
          choir: ["C4", "E4", "G4"],
          lead: [
            ["G4", 0, 3, 0],
            ["E4", 3, 1, 0],
            ["E4", 4, 2, 0],
            ["G4", 6, 2, 0],
          ],
        }),
        makeBar({
          bass: [["G2", 0]],
          guitar: ["G3", "B3", "D4", "G4"],
          choir: ["G3", "B3", "D4"],
          lead: [
            ["G4", 0, 3, 0],
            ["D4", 3, 1, 0],
            ["D4", 4, 2, 0],
            ["E4", 6, 2, 0],
          ],
        }),
        // "For amber waves of grain" (F G A B | G)
        makeBar({
          bass: [
            ["F2", 0],
            ["G2", 4],
          ],
          guitar: ["F3", "A3", "D4", "F4"],
          choir: ["F3", "A3", "D4"],
          lead: [
            ["F4", 0, 2, 0],
            ["G4", 2, 2, 0],
            ["A4", 4, 2, 0],
            ["B4", 6, 2, 0],
          ],
        }),
        makeBar({
          bass: [["C3", 0]],
          guitar: ["C4", "E4", "G4", "C5"],
          choir: ["C4", "E4", "G4"],
          lead: [
            ["G4", 0, 6, 0],
            ["G4", 6, 2, 0],
          ],
        }),
        // "For purple mountain majesties" (G. E E G | G. D D D5)
        makeBar({
          bass: [["C3", 0]],
          guitar: ["C4", "E4", "G4", "C5"],
          choir: ["C4", "E4", "G4"],
          lead: [
            ["G4", 0, 3, 0],
            ["E4", 3, 1, 0],
            ["E4", 4, 2, 0],
            ["G4", 6, 2, 0],
          ],
        }),
        makeBar({
          bass: [["G2", 0]],
          guitar: ["G3", "B3", "D4", "G4"],
          choir: ["G3", "B3", "D4"],
          lead: [
            ["G4", 0, 3, 0],
            ["D4", 3, 1, 0],
            ["D4", 4, 2, 0],
            ["D5", 6, 2, 0],
          ],
        }),
        // "Above the fruited plain!" (C#5 D5 E5 A4 | D5 -> G4)
        makeBar({
          bass: [["D3", 0]],
          guitar: ["D3", "F#3", "A3", "D4"],
          choir: ["F#3", "A3", "D4"],
          lead: [
            ["C#5", 0, 2, 0],
            ["D5", 2, 2, 0],
            ["E5", 4, 2, 0],
            ["A4", 6, 2, 0],
          ],
        }),
        makeBar({
          bass: [["G2", 0]],
          guitar: ["G3", "B3", "D4", "G4"],
          choir: ["G3", "B3", "D4"],
          lead: [
            ["D5", 0, 6, 0],
            ["G4", 6, 2, 0],
          ],
        }),
        // "America! America! God shed His grace on thee" (E5. E5 D5 C5 | C5. B4 B4 C5 | D5 B4 A4 G4 | C5)
        makeBar({
          bass: [["C3", 0]],
          guitar: ["C4", "E4", "G4", "C5"],
          choir: ["E4", "G4", "C5"],
          lead: [
            ["E5", 0, 3, 0],
            ["E5", 3, 1, 0],
            ["D5", 4, 2, 0],
            ["C5", 6, 2, 0],
          ],
        }),
        makeBar({
          bass: [["G2", 0]],
          guitar: ["G3", "B3", "D4", "G4"],
          choir: ["G3", "B3", "D4"],
          lead: [
            ["C5", 0, 3, 0],
            ["B4", 3, 1, 0],
            ["B4", 4, 2, 0],
            ["C5", 6, 2, 0],
          ],
        }),
        makeBar({
          bass: [
            ["F2", 0],
            ["G2", 4],
          ],
          guitar: ["F3", "A3", "C4", "F4"],
          choir: ["F3", "A3", "C4"],
          lead: [
            ["D5", 0, 2, 0],
            ["B4", 2, 2, 0],
            ["A4", 4, 2, 0],
            ["G4", 6, 2, 0],
          ],
        }),
        makeBar({
          bass: [["C3", 0]],
          guitar: ["C4", "E4", "G4", "C5"],
          choir: ["C4", "E4", "G4"],
          lead: [["C5", 0, 8, 0]],
        }),
      ],
    },
  ],
};

// ============================================================================
// 4. LEFT CORNER MUSIC-BOX LULLABY SUITES
// ============================================================================

const LULLABY_BY_HOLIDAY = {
  dec: [
    // Traditional — "Greensleeves / What Child Is This" (D minor 6/8 celesta music box)
    {
      title: "Greensleeves",
      style: "lullaby",
      stepSec: 0.24,
      stepsPerBar: 6,
      bars: [
        makeBar({
          guitar: ["D3", "A3", "D4"],
          lead: [
            ["F4", 0, 2, 0],
            ["G4", 2, 1, 0],
            ["A4", 3, 1.5, 0],
            ["B4", 4.5, 0.5, 0],
            ["A4", 5, 1, 0],
          ],
        }),
        makeBar({
          guitar: ["C3", "G3", "C4"],
          lead: [
            ["G4", 0, 2, 0],
            ["E4", 2, 1, 0],
            ["C4", 3, 1.5, 0],
            ["D4", 4.5, 0.5, 0],
            ["E4", 5, 1, 0],
          ],
        }),
        makeBar({
          guitar: ["D3", "A3", "D4"],
          lead: [
            ["F4", 0, 2, 0],
            ["D4", 2, 1, 0],
            ["D4", 3, 1.5, 0],
            ["C#4", 4.5, 0.5, 0],
            ["D4", 5, 1, 0],
          ],
        }),
        makeBar({
          guitar: ["A2", "E3", "A3"],
          lead: [
            ["E4", 0, 2, 0],
            ["C#4", 2, 1, 0],
            ["A3", 3, 2, 0],
            ["D4", 5, 1, 0],
          ],
        }),
        makeBar({
          guitar: ["F3", "C4", "F4"],
          lead: [
            ["C5", 0, 3, 0],
            ["C5", 3, 1.5, 0],
            ["B4", 4.5, 0.5, 0],
            ["A4", 5, 1, 0],
          ],
        }),
        makeBar({
          guitar: ["C3", "G3", "C4"],
          lead: [
            ["G4", 0, 2, 0],
            ["E4", 2, 1, 0],
            ["C4", 3, 1.5, 0],
            ["D4", 4.5, 0.5, 0],
            ["E4", 5, 1, 0],
          ],
        }),
        makeBar({
          guitar: ["A2", "E3", "A3"],
          lead: [
            ["F4", 0, 1.5, 0],
            ["E4", 1.5, 0.5, 0],
            ["D4", 2, 1, 0],
            ["C#4", 3, 1.5, 0],
            ["B3", 4.5, 0.5, 0],
            ["C#4", 5, 1, 0],
          ],
        }),
        makeBar({
          guitar: ["D3", "A3", "D4"],
          lead: [
            ["D4", 0, 5, 0],
            ["D4", 5, 1, 0],
          ],
        }),
      ],
    },
  ],
  oct: [
    // Camille Saint-Saëns — "Danse Macabre" (G minor 3/4 eerie music box waltz)
    {
      title: "Danse Macabre",
      style: "lullaby",
      stepSec: 0.195,
      stepsPerBar: 6,
      bars: [
        // Midnight chime + iconic tritone open-string tuning (A4 - Eb5)
        makeBar({
          guitar: ["G3", "D4", "G4"],
          lead: [
            ["D5", 0, 2, 0],
            ["D5", 2, 2, 0],
            ["D5", 4, 2, 0],
          ],
        }),
        makeBar({
          guitar: ["A3", "Eb4", "A4"],
          lead: [
            ["A4", 0, 3, 0],
            ["Eb5", 3, 3, 0],
          ],
        }),
        // Main leaping waltz melody: D5 D5 D5 D5 Bb4 A4 | G4 F#4 G4 A4 Bb4 A4 | G4
        makeBar({
          guitar: ["G3", "Bb3", "D4"],
          lead: [
            ["D5", 0, 1, 0],
            ["D5", 1, 1, 0],
            ["D5", 2, 1, 0],
            ["D5", 3, 1, 0],
            ["Bb4", 4, 1, 0],
            ["A4", 5, 1, 0],
          ],
        }),
        makeBar({
          guitar: ["D3", "F#3", "A3"],
          lead: [
            ["G4", 0, 1, 0],
            ["F#4", 1, 1, 0],
            ["G4", 2, 1, 0],
            ["A4", 3, 1, 0],
            ["Bb4", 4, 1, 0],
            ["A4", 5, 1, 0],
          ],
        }),
        makeBar({
          guitar: ["G3", "Bb3", "D4"],
          lead: [
            ["G4", 0, 2, 0],
            ["D5", 2, 2, 0],
            ["Eb5", 4, 2, 0],
          ],
        }),
        makeBar({
          guitar: ["C3", "Eb3", "G3"],
          lead: [
            ["D5", 0, 2, 0],
            ["C5", 2, 2, 0],
            ["Bb4", 4, 2, 0],
          ],
        }),
        makeBar({
          guitar: ["D3", "F#3", "A3"],
          lead: [
            ["A4", 0, 2, 0],
            ["G4", 2, 2, 0],
            ["F#4", 4, 2, 0],
          ],
        }),
        makeBar({
          guitar: ["G3", "Bb3", "D4"],
          lead: [["G4", 0, 6, 0]],
        }),
      ],
    },
  ],
  feb: [
    // Elvis Presley — "Can't Help Falling in Love" (1961, F major 12/8 music box lullaby)
    {
      title: "Can't Help Falling in Love",
      style: "lullaby",
      stepSec: 0.175,
      stepsPerBar: 12,
      bars: [
        // "Wise (6) men (6)"
        makeBar({
          guitar: ["F3", "A3", "C4"],
          lead: [
            ["F4", 0, 6, 0],
            ["C5", 6, 6, 0],
          ],
        }),
        // "say (6) on-(3) ly(3)"
        makeBar({
          guitar: ["A3", "C4", "E4"],
          lead: [
            ["F4", 0, 6, 0],
            ["G4", 6, 3, 0],
            ["A4", 9, 3, 0],
          ],
        }),
        // "fools (6) rush (6)"
        makeBar({
          guitar: ["Bb3", "D4", "F4"],
          lead: [
            ["Bb4", 0, 6, 0],
            ["A4", 6, 6, 0],
          ],
        }),
        // "in (11)"
        makeBar({
          guitar: ["C3", "G3", "C4"],
          lead: [["G4", 0, 11, 0]],
        }),
        // "but (3) I (3) can't (3) help (3)"
        makeBar({
          guitar: ["Bb3", "D4", "F4"],
          lead: [
            ["C4", 0, 3, 0],
            ["D4", 3, 3, 0],
            ["E4", 6, 3, 0],
            ["F4", 9, 3, 0],
          ],
        }),
        // "fall-(6) ing(3) in(3)"
        makeBar({
          guitar: ["F3", "A3", "C4"],
          lead: [
            ["G4", 0, 6, 0],
            ["A4", 6, 3, 0],
            ["Bb4", 9, 3, 0],
          ],
        }),
        // "love (6) with (6)"
        makeBar({
          guitar: ["C3", "G3", "Bb3"],
          lead: [
            ["A4", 0, 6, 0],
            ["G4", 6, 6, 0],
          ],
        }),
        // "you (11)"
        makeBar({
          guitar: ["F3", "A3", "C4"],
          lead: [["F4", 0, 11, 0]],
        }),
      ],
    },
  ],
  jul: [
    // Traditional American Folk — "Shenandoah" (G major gentle river music box)
    {
      title: "Shenandoah",
      style: "lullaby",
      stepSec: 0.24,
      stepsPerBar: 8,
      bars: [
        // "Oh Shenandoah, I long to hear you" (D4 | G4 G4 G4 A4 B4 C5 D5)
        makeBar({
          guitar: ["G3", "B3", "D4"],
          lead: [
            ["D4", 0, 2, 0],
            ["G4", 2, 3, 0],
            ["G4", 5, 1, 0],
            ["G4", 6, 2, 0],
          ],
        }),
        makeBar({
          guitar: ["C3", "E3", "G3"],
          lead: [
            ["A4", 0, 2, 0],
            ["B4", 2, 2, 0],
            ["C5", 4, 2, 0],
            ["D5", 6, 2, 0],
          ],
        }),
        // "Away, you rolling river" (B4 A4 G4 | A4 B4 A4 G4 E4)
        makeBar({
          guitar: ["G3", "B3", "D4"],
          lead: [
            ["B4", 0, 3, 0],
            ["A4", 3, 1, 0],
            ["G4", 4, 4, 0],
          ],
        }),
        makeBar({
          guitar: ["E3", "G3", "B3"],
          lead: [
            ["A4", 0, 2, 0],
            ["B4", 2, 2, 0],
            ["A4", 4, 2, 0],
            ["G4", 6, 2, 0],
          ],
        }),
        // "Oh Shenandoah, I long to see you" (E4 D4 | G4 G4 B4 D5 C5 B4)
        makeBar({
          guitar: ["G3", "B3", "D4"],
          lead: [
            ["E4", 0, 2, 0],
            ["D4", 2, 2, 0],
            ["G4", 4, 2, 0],
            ["B4", 6, 2, 0],
          ],
        }),
        makeBar({
          guitar: ["C3", "E3", "G3"],
          lead: [
            ["D5", 0, 4, 0],
            ["C5", 4, 2, 0],
            ["B4", 6, 2, 0],
          ],
        }),
        // "Away, we're bound away, 'cross the wide Missouri"
        makeBar({
          guitar: ["D3", "F#3", "A3"],
          lead: [
            ["A4", 0, 2, 0],
            ["G4", 2, 2, 0],
            ["E4", 4, 2, 0],
            ["F#4", 6, 2, 0],
          ],
        }),
        makeBar({
          guitar: ["G3", "B3", "D4"],
          lead: [["G4", 0, 8, 0]],
        }),
      ],
    },
  ],
};

export function getRadioSuite(zone, holiday) {
  if (zone === "fire") return FIRE_BY_HOLIDAY[holiday] || FIRE_BY_HOLIDAY.dec;
  if (zone === "classical") return CLASSICAL_BY_HOLIDAY[holiday] || CLASSICAL_BY_HOLIDAY.dec;
  if (zone === "lullaby") return LULLABY_BY_HOLIDAY[holiday] || LULLABY_BY_HOLIDAY.dec;
  if (holiday === "oct") return ELVIS_HALLOWEEN;
  if (holiday === "feb") return ELVIS_VALENTINE;
  if (holiday === "jul") return ELVIS_SUMMER;
  return ELVIS_CHRISTMAS;
}

const getSuite = getRadioSuite;

// Individually decorated cassette tapes per season and song — each maps directly
// to one piece in the radio suites and carries its own shell, label, stripe, and motif.
export const CASSETTES = Object.freeze([
  // --- DEC 25 · Christmas (5 tapes) ---
  {
    id: "dec-blue-christmas",
    holiday: "dec",
    title: "Blue Christmas",
    zone: "elvis",
    pieceIndex: 0,
    shell: [66, 98, 138],
    label: [232, 238, 244],
    stripe: [58, 114, 168],
    accent: [242, 206, 108],
    pattern: "stripes",
    motif: "snowflake",
  },
  {
    id: "dec-silent-night",
    holiday: "dec",
    title: "Silent Night",
    zone: "elvis",
    pieceIndex: 1,
    shell: [44, 78, 52],
    label: [240, 232, 210],
    stripe: [34, 58, 92],
    accent: [246, 214, 118],
    pattern: "stars",
    motif: "star",
  },
  {
    id: "dec-jingle-bell-rock",
    holiday: "dec",
    title: "Jingle Bell Rock",
    zone: "fire",
    pieceIndex: 0,
    shell: [164, 52, 40],
    label: [246, 224, 174],
    stripe: [224, 116, 38],
    accent: [255, 224, 102],
    pattern: "chevron",
    motif: "flame",
  },
  {
    id: "dec-carol-of-the-bells",
    holiday: "dec",
    title: "Carol of the Bells",
    zone: "classical",
    pieceIndex: 0,
    shell: [86, 106, 132],
    label: [238, 234, 222],
    stripe: [128, 156, 186],
    accent: [64, 92, 132],
    pattern: "plaid",
    motif: "icicle",
  },
  {
    id: "dec-greensleeves",
    holiday: "dec",
    title: "Greensleeves",
    zone: "lullaby",
    pieceIndex: 0,
    shell: [204, 190, 160],
    label: [244, 236, 218],
    stripe: [56, 98, 58],
    accent: [192, 54, 48],
    pattern: "dots",
    motif: "holly",
  },

  // --- OCT 31 · Halloween (4 tapes) ---
  {
    id: "oct-this-is-halloween",
    holiday: "oct",
    title: "This Is Halloween",
    zone: "elvis",
    pieceIndex: 0,
    shell: [84, 54, 112],
    label: [234, 224, 206],
    stripe: [54, 36, 78],
    accent: [246, 204, 104],
    pattern: "stripes",
    motif: "pumpkin",
  },
  {
    id: "oct-mountain-king",
    holiday: "oct",
    title: "Hall of the Mountain King",
    zone: "fire",
    pieceIndex: 0,
    shell: [204, 98, 30],
    label: [52, 40, 48],
    stripe: [236, 132, 38],
    accent: [255, 220, 96],
    pattern: "chevron",
    motif: "lightning",
  },
  {
    id: "oct-into-the-unknown",
    holiday: "oct",
    title: "Into the Unknown (OTGW)",
    zone: "classical",
    pieceIndex: 0,
    shell: [132, 74, 42],
    label: [238, 222, 192],
    stripe: [76, 96, 62],
    accent: [212, 92, 42],
    pattern: "plaid",
    motif: "leaf",
  },
  {
    id: "oct-danse-macabre",
    holiday: "oct",
    title: "Danse Macabre",
    zone: "lullaby",
    pieceIndex: 0,
    shell: [216, 202, 174],
    label: [66, 46, 86],
    stripe: [122, 86, 152],
    accent: [255, 214, 96],
    pattern: "stars",
    motif: "moon",
  },

  // --- FEB 14 · Valentine's Day (5 tapes) ---
  {
    id: "feb-dont-speak",
    holiday: "feb",
    title: "Don't Speak",
    zone: "elvis",
    pieceIndex: 0,
    shell: [68, 56, 108],
    label: [244, 228, 224],
    stripe: [188, 86, 112],
    accent: [198, 52, 76],
    pattern: "diagonal",
    motif: "cracked",
  },
  {
    id: "feb-weight-of-love",
    holiday: "feb",
    title: "Weight of Love",
    zone: "elvis",
    pieceIndex: 1,
    shell: [152, 54, 76],
    label: [244, 232, 214],
    stripe: [118, 36, 56],
    accent: [224, 62, 86],
    pattern: "stripes",
    motif: "heart",
  },
  {
    id: "feb-burning-love",
    holiday: "feb",
    title: "Burning Love",
    zone: "fire",
    pieceIndex: 0,
    shell: [188, 46, 54],
    label: [248, 226, 182],
    stripe: [232, 112, 42],
    accent: [255, 214, 92],
    pattern: "chevron",
    motif: "fireheart",
  },
  {
    id: "feb-clair-de-lune",
    holiday: "feb",
    title: "Clair de Lune",
    zone: "classical",
    pieceIndex: 0,
    shell: [206, 146, 162],
    label: [242, 234, 236],
    stripe: [108, 72, 132],
    accent: [246, 226, 152],
    pattern: "stars",
    motif: "crescent",
  },
  {
    id: "feb-cant-help-falling",
    holiday: "feb",
    title: "Can't Help Falling in Love",
    zone: "lullaby",
    pieceIndex: 0,
    shell: [126, 68, 52],
    label: [246, 224, 226],
    stripe: [184, 72, 92],
    accent: [76, 128, 72],
    pattern: "dots",
    motif: "rose",
  },

  // --- JUL 04 · 4th of July (4 tapes) ---
  {
    id: "jul-stars-and-stripes",
    holiday: "jul",
    title: "Stars and Stripes Forever",
    zone: "elvis",
    pieceIndex: 0,
    shell: [42, 68, 124],
    label: [244, 238, 222],
    stripe: [184, 48, 44],
    accent: [248, 212, 98],
    pattern: "stripes",
    motif: "star",
  },
  {
    id: "jul-yankee-doodle",
    holiday: "jul",
    title: "Yankee Doodle",
    zone: "fire",
    pieceIndex: 0,
    shell: [194, 142, 56],
    label: [244, 236, 218],
    stripe: [192, 52, 46],
    accent: [44, 76, 138],
    pattern: "stars",
    motif: "burst",
  },
  {
    id: "jul-america-beautiful",
    holiday: "jul",
    title: "America the Beautiful",
    zone: "classical",
    pieceIndex: 0,
    shell: [84, 114, 146],
    label: [242, 236, 216],
    stripe: [198, 152, 66],
    accent: [250, 224, 132],
    pattern: "plaid",
    motif: "sun",
  },
  {
    id: "jul-shenandoah",
    holiday: "jul",
    title: "Shenandoah",
    zone: "lullaby",
    pieceIndex: 0,
    shell: [148, 102, 54],
    label: [44, 68, 50],
    stripe: [76, 112, 74],
    accent: [255, 232, 118],
    pattern: "dots",
    motif: "wave",
  },
]);

export function getCassettesForHoliday(holiday) {
  const list = CASSETTES.filter((tape) => tape.holiday === holiday);
  return list.length ? list : CASSETTES.filter((tape) => tape.holiday === "dec");
}

export function getCassetteById(id) {
  if (!id) return null;
  return CASSETTES.find((tape) => tape.id === id) || null;
}

export function getCassettePiece(id) {
  const tape = getCassetteById(id);
  if (!tape) return null;
  const suite = getRadioSuite(tape.zone, tape.holiday);
  return suite[tape.pieceIndex] || suite[0] || null;
}

function makeTubeCurve(drive = 1.45) {
  const n = 256;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = Math.tanh(x * drive);
  }
  return curve;
}

export function createHearthSound() {
  let ctx,
    noise,
    mix,
    roar,
    musicBus,
    musicDryOut,
    musicGain,
    musicPanner,
    delayNodes = [],
    nextCrackle = 0,
    musicOn = true,
    radioPan = 0,
    radioZone = "elvis",
    radioHoliday = "dec",
    activeTapeId = null,
    pieceIndex = 0,
    barIndex = 0,
    stepInBar = 0,
    nextStepTime = 0,
    lastBeatAt = 0,
    beatStrength = 0;
  const last = new Map();
  const activeVoices = new Set();

  function registerVoice(sources, env, nodes, startTime = 0) {
    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      activeVoices.delete(voice);
      for (const node of nodes) {
        try {
          node.disconnect();
        } catch {
          /* Ignore already-disconnected nodes. */
        }
      }
    };
    const voice = {
      stop(now, fadeSec = 0.015) {
        if (cleaned) return;
        activeVoices.delete(voice);
        const notStartedYet = startTime > now;
        const stopAt = notStartedYet ? now : now + fadeSec + 0.004;
        if (env && env.gain) {
          try {
            if (typeof env.gain.cancelScheduledValues === "function") env.gain.cancelScheduledValues(now);
            if (notStartedYet) {
              env.gain.setValueAtTime(0.00001, now);
            } else {
              const cur = Math.max(0.00001, Number.isFinite(env.gain.value) ? env.gain.value : 0.00001);
              env.gain.setValueAtTime(cur, now);
              env.gain.linearRampToValueAtTime(0.00001, now + fadeSec);
            }
          } catch {
            /* Ignore param ramp errors on ended voices. */
          }
        }
        for (const src of sources) {
          if (!src) continue;
          try {
            src.stop(stopAt);
          } catch {
            /* Ignore already-stopped sources. */
          }
        }
        if (notStartedYet) cleanup();
      },
    };
    activeVoices.add(voice);
    if (sources[0]) sources[0].onended = cleanup;
    return voice;
  }

  function clearDelays() {
    for (const node of delayNodes) {
      try {
        node.disconnect();
      } catch {
        /* Ignore already-disconnected nodes. */
      }
    }
    delayNodes = [];
  }

  function ensureDelays() {
    if (delayNodes.length || !ctx || !musicDryOut || !musicGain || typeof ctx.createDelay !== "function") return;
    // Subtle vintage room & slapback sheen — low enough that individual note lengths stay crisp.
    const slap = ctx.createDelay(0.5);
    slap.delayTime.value = 0.118;
    const slapFilter = ctx.createBiquadFilter();
    slapFilter.type = "lowpass";
    slapFilter.frequency.value = 1400;
    const slapFeedback = ctx.createGain();
    slapFeedback.gain.value = 0.06;
    const slapWet = ctx.createGain();
    slapWet.gain.value = 0.08;
    musicDryOut.connect(slap);
    slap.connect(slapFilter);
    slapFilter.connect(slapFeedback);
    slapFeedback.connect(slap);
    slapFilter.connect(slapWet);
    slapWet.connect(musicGain);

    const room = ctx.createDelay(0.6);
    room.delayTime.value = 0.285;
    const roomFilter = ctx.createBiquadFilter();
    roomFilter.type = "lowpass";
    roomFilter.frequency.value = 920;
    const roomFeedback = ctx.createGain();
    roomFeedback.gain.value = 0.05;
    const roomWet = ctx.createGain();
    roomWet.gain.value = 0.07;
    musicDryOut.connect(room);
    room.connect(roomFilter);
    roomFilter.connect(roomFeedback);
    roomFeedback.connect(room);
    roomFilter.connect(roomWet);
    roomWet.connect(musicGain);

    delayNodes = [slap, slapFilter, slapFeedback, slapWet, room, roomFilter, roomFeedback, roomWet];
  }

  function stopMusicVoices(fadeSec = 0.015) {
    lastBeatAt = 0;
    beatStrength = 0;
    nextStepTime = 0;
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const voice of [...activeVoices]) voice.stop(now, fadeSec);
    activeVoices.clear();
    clearDelays();
    if (musicGain && musicGain.gain) {
      if (typeof musicGain.gain.cancelScheduledValues === "function") musicGain.gain.cancelScheduledValues(now);
      const cur = Number.isFinite(musicGain.gain.value) ? musicGain.gain.value : 0;
      musicGain.gain.setValueAtTime(cur, now);
      musicGain.gain.linearRampToValueAtTime(0, now + fadeSec);
    }
  }

  function setupMusicBus() {
    musicGain = ctx.createGain();
    musicGain.gain.value = musicOn ? 0.21 : 0;

    musicBus = ctx.createBiquadFilter();
    musicBus.type = "lowpass";
    musicBus.frequency.value = 2850;
    musicBus.Q.value = 0.6;

    let dryOut = musicBus;
    if (typeof ctx.createWaveShaper === "function") {
      const shaper = ctx.createWaveShaper();
      shaper.curve = makeTubeCurve(1.45);
      musicBus.connect(shaper);
      dryOut = shaper;
    }
    musicDryOut = dryOut;

    // Spatial L/R stereo panner tracks where the vintage radio sits in the room!
    let finalOut = mix;
    if (typeof ctx.createStereoPanner === "function") {
      musicPanner = ctx.createStereoPanner();
      musicPanner.pan.value = radioPan;
      musicPanner.connect(mix);
      finalOut = musicPanner;
    }
    dryOut.connect(musicGain).connect(finalOut);
    if (musicOn) ensureDelays();
  }

  function scheduleCrooner(midi, startTime, duration, level, scoopSemi = -0.35, hot = false) {
    if (!musicBus || !ctx) return;
    const gate = Math.max(0.035, duration * 0.94);
    const attack = Math.min(hot ? 0.015 : 0.026, gate * 0.22);
    const release = Math.min(0.055, Math.max(0.016, gate * 0.16));
    const sustainEnd = Math.max(startTime + attack + 0.004, startTime + gate - release);
    const endTime = startTime + gate;

    const targetHz = MIDI_TO_HZ(midi);
    const startHz = MIDI_TO_HZ(midi + scoopSemi);
    const scoopEnd = startTime + Math.min(hot ? 0.038 : 0.068, gate * 0.22);

    const main = ctx.createOscillator();
    const chest = ctx.createOscillator();
    const formant = ctx.createBiquadFilter();
    const env = ctx.createGain();

    main.type = hot ? "sawtooth" : "triangle";
    chest.type = "sawtooth";
    main.frequency.setValueAtTime(startHz, startTime);
    main.frequency.exponentialRampToValueAtTime(targetHz, scoopEnd);
    chest.frequency.setValueAtTime(startHz * 0.5, startTime);
    chest.frequency.exponentialRampToValueAtTime(targetHz * 0.5, scoopEnd);

    const chestGain = ctx.createGain();
    chestGain.gain.value = hot ? 0.22 : 0.24;

    formant.type = "lowpass";
    formant.frequency.value = hot ? 2250 : 1480;
    formant.Q.value = hot ? 1.8 : 1.3;

    let vib = null,
      vibGain = null;
    if (gate > 0.36) {
      vib = ctx.createOscillator();
      vibGain = ctx.createGain();
      vib.frequency.value = hot ? 6.1 : 5.3;
      vibGain.gain.setValueAtTime(0, startTime);
      vibGain.gain.linearRampToValueAtTime(targetHz * (hot ? 0.008 : 0.011), startTime + Math.min(0.26, gate * 0.45));
      vib.connect(vibGain);
      vibGain.connect(main.frequency);
    }

    env.gain.setValueAtTime(0.00001, startTime);
    env.gain.linearRampToValueAtTime(level, startTime + attack);
    env.gain.linearRampToValueAtTime(level * 0.88, sustainEnd);
    env.gain.exponentialRampToValueAtTime(0.00001, endTime);

    main.connect(formant);
    chest.connect(chestGain).connect(formant);
    formant.connect(env).connect(musicBus);

    const sources = vib ? [main, chest, vib] : [main, chest];
    const nodes = vib ? [main, chest, chestGain, formant, env, vib, vibGain] : [main, chest, chestGain, formant, env];
    registerVoice(sources, env, nodes, startTime);

    main.start(startTime);
    chest.start(startTime);
    if (vib) vib.start(startTime);
    main.stop(endTime + 0.01);
    chest.stop(endTime + 0.01);
    if (vib) vib.stop(endTime + 0.01);
  }

  function scheduleBrassLead(midi, startTime, duration, level) {
    if (!musicBus || !ctx) return;
    const hz = MIDI_TO_HZ(midi);
    const gate = Math.max(0.035, duration * 0.88);
    const attack = Math.min(0.015, gate * 0.2);
    const release = Math.min(0.04, Math.max(0.014, gate * 0.16));
    const sustainEnd = Math.max(startTime + attack + 0.004, startTime + gate - release);
    const endTime = startTime + gate;

    const osc = ctx.createOscillator();
    const pic = ctx.createOscillator();
    const picGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(hz, startTime);
    pic.type = "sine";
    pic.frequency.setValueAtTime(hz * 2, startTime);
    picGain.gain.value = 0.22;

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(950, startTime);
    filter.frequency.linearRampToValueAtTime(2400, startTime + Math.min(0.032, gate * 0.3));
    filter.frequency.exponentialRampToValueAtTime(1600, endTime);
    filter.Q.value = 1.6;

    env.gain.setValueAtTime(0.00001, startTime);
    env.gain.linearRampToValueAtTime(level, startTime + attack);
    env.gain.linearRampToValueAtTime(level * 0.86, sustainEnd);
    env.gain.exponentialRampToValueAtTime(0.00001, endTime);

    osc.connect(filter);
    pic.connect(picGain).connect(filter);
    filter.connect(env).connect(musicBus);

    registerVoice([osc, pic], env, [osc, pic, picGain, filter, env], startTime);

    osc.start(startTime);
    pic.start(startTime);
    osc.stop(endTime + 0.01);
    pic.stop(endTime + 0.01);
  }

  function scheduleStringLead(midi, startTime, duration, level) {
    if (!musicBus || !ctx) return;
    const hz = MIDI_TO_HZ(midi);
    const gate = Math.max(0.04, duration * 0.96);
    const attack = Math.min(0.038, gate * 0.22);
    const release = Math.min(0.065, Math.max(0.018, gate * 0.18));
    const sustainEnd = Math.max(startTime + attack + 0.004, startTime + gate - release);
    const endTime = startTime + gate;

    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const env = ctx.createGain();
    o1.type = "sawtooth";
    o2.type = "triangle";
    o1.frequency.setValueAtTime(hz * 0.9985, startTime);
    o2.frequency.setValueAtTime(hz * 1.0018, startTime);
    lp.type = "lowpass";
    lp.frequency.value = 1750;
    lp.Q.value = 1.1;

    env.gain.setValueAtTime(0.00001, startTime);
    env.gain.linearRampToValueAtTime(level, startTime + attack);
    env.gain.linearRampToValueAtTime(level * 0.88, sustainEnd);
    env.gain.exponentialRampToValueAtTime(0.00001, endTime);

    o1.connect(lp);
    o2.connect(lp);
    lp.connect(env).connect(musicBus);

    registerVoice([o1, o2], env, [o1, o2, lp, env], startTime);

    o1.start(startTime);
    o2.start(startTime);
    o1.stop(endTime + 0.01);
    o2.stop(endTime + 0.01);
  }

  function scheduleBell(midi, startTime, duration, level) {
    if (!musicBus || !ctx) return;
    const hz = MIDI_TO_HZ(midi);
    const gate = Math.max(0.045, duration * 0.96);
    const attack = 0.006;
    const release = Math.min(0.08, Math.max(0.022, gate * 0.2));
    const sustainEnd = Math.max(startTime + attack + 0.008, startTime + gate - release);
    const endTime = startTime + gate;

    const osc = ctx.createOscillator();
    const over = ctx.createOscillator();
    const overGain = ctx.createGain();
    const env = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(hz, startTime);
    over.type = "sine";
    over.frequency.setValueAtTime(hz * 3.0, startTime);
    overGain.gain.value = 0.14;

    env.gain.setValueAtTime(0.00001, startTime);
    env.gain.linearRampToValueAtTime(level, startTime + attack);
    env.gain.exponentialRampToValueAtTime(level * 0.44, sustainEnd);
    env.gain.exponentialRampToValueAtTime(0.00001, endTime);

    osc.connect(env);
    over.connect(overGain).connect(env);
    env.connect(musicBus);

    registerVoice([osc, over], env, [osc, over, overGain, env], startTime);

    osc.start(startTime);
    over.start(startTime);
    osc.stop(endTime + 0.01);
    over.stop(Math.min(endTime, startTime + Math.min(0.32, gate * 0.6)) + 0.01);
  }

  function scheduleGuitar(midi, startTime, duration, level, twang = false) {
    if (!musicBus || !ctx) return;
    const hz = MIDI_TO_HZ(midi);
    const gate = Math.max(0.04, Math.min(duration * 0.9, 0.34));
    const endTime = startTime + gate;
    const osc = ctx.createOscillator();
    const body = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = twang ? "sawtooth" : "triangle";
    osc.frequency.setValueAtTime(hz, startTime);
    body.type = "lowpass";
    body.frequency.setValueAtTime(twang ? 2600 : 1950, startTime);
    body.frequency.exponentialRampToValueAtTime(twang ? 980 : 760, endTime);
    body.Q.value = twang ? 1.8 : 1.1;

    env.gain.setValueAtTime(0.00001, startTime);
    env.gain.linearRampToValueAtTime(level, startTime + 0.008);
    env.gain.exponentialRampToValueAtTime(level * 0.38, startTime + Math.min(0.11, gate * 0.5));
    env.gain.exponentialRampToValueAtTime(0.00001, endTime);

    osc.connect(body).connect(env).connect(musicBus);
    registerVoice([osc], env, [osc, body, env], startTime);

    osc.start(startTime);
    osc.stop(endTime + 0.01);
  }

  function scheduleBass(midi, startTime, duration, level, slap = false) {
    if (!musicBus || !ctx) return;
    const hz = MIDI_TO_HZ(midi);
    const gate = Math.max(0.05, duration * 0.88);
    const endTime = startTime + gate;
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(hz * (slap ? 1.04 : 1.015), startTime);
    osc.frequency.exponentialRampToValueAtTime(hz, startTime + Math.min(0.024, gate * 0.3));
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(slap ? 620 : 420, startTime);
    lp.frequency.exponentialRampToValueAtTime(190, endTime);

    env.gain.setValueAtTime(0.00001, startTime);
    env.gain.linearRampToValueAtTime(level, startTime + 0.01);
    env.gain.exponentialRampToValueAtTime(level * 0.48, startTime + Math.min(0.11, gate * 0.45));
    env.gain.exponentialRampToValueAtTime(0.00001, endTime);

    osc.connect(lp).connect(env).connect(musicBus);
    registerVoice([osc], env, [osc, lp, env], startTime);

    osc.start(startTime);
    osc.stop(endTime + 0.01);
  }

  function schedulePad(chord, startTime, duration, level, strings = false) {
    if (!musicBus || !ctx || !chord || !chord.length) return;
    const gate = Math.max(0.08, duration);
    const attack = Math.min(0.22, gate * 0.22);
    const release = Math.min(0.16, gate * 0.16);
    const sustainEnd = Math.max(startTime + attack + 0.01, startTime + gate - release);
    const endTime = startTime + gate;

    for (let i = 0; i < chord.length; i++) {
      const hz = MIDI_TO_HZ(chord[i]);
      const osc = ctx.createOscillator();
      const vowel = ctx.createBiquadFilter();
      const env = ctx.createGain();
      osc.type = strings ? "triangle" : "sine";
      osc.frequency.setValueAtTime(hz * (1 + (i - 1) * 0.0024), startTime);
      vowel.type = "lowpass";
      vowel.frequency.value = strings ? 1150 : 860;
      const voiceLevel = level / chord.length;
      env.gain.setValueAtTime(0.00001, startTime);
      env.gain.linearRampToValueAtTime(voiceLevel, startTime + attack);
      env.gain.linearRampToValueAtTime(voiceLevel * 0.85, sustainEnd);
      env.gain.exponentialRampToValueAtTime(0.00001, endTime);
      osc.connect(vowel).connect(env).connect(musicBus);
      registerVoice([osc], env, [osc, vowel, env], startTime);
      osc.start(startTime);
      osc.stop(endTime + 0.01);
    }
  }

  function scheduleBrush(startTime, backbeat, hot = false) {
    if (!musicBus || !ctx || !noise) return;
    const src = ctx.createBufferSource();
    const bp = ctx.createBiquadFilter();
    const env = ctx.createGain();
    const dur = backbeat ? (hot ? 0.11 : 0.14) : 0.06;
    src.buffer = noise;
    bp.type = "bandpass";
    bp.frequency.value = backbeat ? (hot ? 1850 : 1550) : 2850;
    bp.Q.value = backbeat ? 0.9 : 1.5;
    const peak = backbeat ? (hot ? 0.095 : 0.055) : hot ? 0.036 : 0.022;
    env.gain.setValueAtTime(0.00001, startTime);
    env.gain.linearRampToValueAtTime(peak, startTime + 0.01);
    env.gain.exponentialRampToValueAtTime(0.00001, startTime + dur);
    src.connect(bp).connect(env).connect(musicBus);
    registerVoice([src], env, [src, bp, env], startTime);
    src.start(startTime, Math.random());
    src.stop(startTime + dur + 0.01);
  }

  function stepMusic() {
    if (!ctx || !musicBus || ctx.state !== "running" || !musicOn) return;
    const now = ctx.currentTime;
    if (nextStepTime < now - 0.1 || nextStepTime === 0) nextStepTime = now + 0.04;
    while (nextStepTime < now + 0.18) {
      const tapePiece = activeTapeId ? getCassettePiece(activeTapeId) : null;
      const suite = tapePiece ? [tapePiece] : getSuite(radioZone, radioHoliday);
      if (pieceIndex >= suite.length) pieceIndex = 0;
      const piece = suite[pieceIndex];
      if (barIndex >= piece.bars.length) barIndex = 0;
      const bar = piece.bars[barIndex];
      const stepSec = piece.stepSec;
      const t = nextStepTime;
      const hot = piece.style === "fire";
      const march = piece.style === "march";
      const rock = piece.style === "rock";
      const classical = piece.style === "classical";
      const lullaby = piece.style === "lullaby";

      // Record visual beat energy so the vintage radio visibly shakes in time with the groove!
      const beatMod = piece.stepsPerBar === 8 || piece.stepsPerBar === 6 ? 2 : 3;
      if (stepInBar % beatMod === 0) {
        lastBeatAt = t;
        beatStrength = hot || march ? 0.96 : stepInBar === 0 ? 0.85 : 0.62;
      }

      if (bar.guitar && bar.guitar.length) {
        const pattern = [0, 1, 2, 3, 2, 1];
        const idx = pattern[stepInBar % pattern.length] % bar.guitar.length;
        const accent = stepInBar % beatMod === 0 ? (hot || march ? 0.13 : 0.105) : hot ? 0.09 : 0.072;
        if (lullaby) {
          if (stepInBar === 0) {
            const chordDur = stepSec * piece.stepsPerBar;
            for (let k = 0; k < bar.guitar.length; k++) {
              scheduleBell(bar.guitar[k], t + k * 0.03, Math.max(stepSec * 2, chordDur - k * 0.03), 0.085);
            }
          }
        } else {
          scheduleGuitar(bar.guitar[idx], t, stepSec * (classical ? 1.8 : 1.4), classical ? accent * 0.72 : accent, hot || rock);
        }
      }

      if (bar.bass) {
        for (let bi = 0; bi < bar.bass.length; bi++) {
          const [bMidi, bStep] = bar.bass[bi];
          const baseStep = Math.floor(bStep);
          if (baseStep === stepInBar) {
            const nextStep = bi + 1 < bar.bass.length ? bar.bass[bi + 1][1] : piece.stepsPerBar;
            const bassDur = Math.max(1, nextStep - bStep) * stepSec;
            const startAt = t + (bStep - baseStep) * stepSec;
            scheduleBass(bMidi, startAt, bassDur, hot || march ? 0.27 : 0.22, hot || march);
          }
        }
      }

      if (stepInBar === 0 && bar.choir) {
        schedulePad(bar.choir, t + 0.015, stepSec * piece.stepsPerBar - 0.02, classical ? 0.15 : 0.11, classical || march);
      }

      if (piece.backbeat && piece.backbeat.includes(stepInBar)) {
        scheduleBrush(t, true, hot || march);
      } else if (piece.brush && piece.brush.includes(stepInBar)) {
        scheduleBrush(t, false, hot || march);
      }

      if (bar.lead) {
        for (const [lMidi, lStep, lLen, lScoop = -0.25] of bar.lead) {
          const baseStep = Math.floor(lStep);
          if (baseStep === stepInBar) {
            const startAt = t + (lStep - baseStep) * stepSec;
            const dur = lLen * stepSec;
            if (classical) scheduleStringLead(lMidi, startAt, dur, 0.23);
            else if (lullaby) scheduleBell(lMidi, startAt, dur, 0.26);
            else if (march) scheduleBrassLead(lMidi, startAt, dur, 0.24);
            else scheduleCrooner(lMidi, startAt, dur, hot || rock ? 0.25 : 0.26, lScoop, hot || rock);
          }
        }
      }

      nextStepTime += stepSec;
      stepInBar++;
      if (stepInBar >= piece.stepsPerBar) {
        stepInBar = 0;
        barIndex++;
        if (barIndex >= piece.bars.length) {
          barIndex = 0;
          pieceIndex = (pieceIndex + 1) % suite.length;
        }
      }
    }
  }

  function wake() {
    if (!globalThis.AudioContext) return;
    try {
      if (!ctx) {
        ctx = new AudioContext();
        mix = ctx.createDynamicsCompressor();
        mix.connect(ctx.destination);
        noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
        const samples = noise.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
        const bed = ctx.createBufferSource(),
          low = ctx.createBiquadFilter();
        bed.buffer = noise;
        bed.loop = true;
        low.frequency.value = 340;
        roar = ctx.createGain();
        roar.gain.value = 0;
        bed.connect(low).connect(roar).connect(mix);
        bed.start();
        setupMusicBus();
      }
      const wasSuspended = ctx.state !== "running";
      if (wasSuspended) ctx.resume().catch(() => {});
      if (musicOn && musicGain && (wasSuspended || !delayNodes.length)) {
        ensureDelays();
        const now = ctx.currentTime;
        if (typeof musicGain.gain.cancelScheduledValues === "function") musicGain.gain.cancelScheduledValues(now);
        musicGain.gain.setValueAtTime(Number.isFinite(musicGain.gain.value) ? musicGain.gain.value : 0, now);
        musicGain.gain.linearRampToValueAtTime(0.21, now + 0.025);
      }
    } catch {
      /* Audio is optional; the scene still works. */
    }
  }

  function pulse(hz, duration, gain, delay = 0, tone = false, attack = 0.003) {
    const t = ctx.currentTime + delay,
      env = ctx.createGain();
    const source = tone ? ctx.createOscillator() : ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    hz *= 0.87 + Math.random() * 0.26;
    if (tone) {
      source.type = "triangle";
      source.frequency.setValueAtTime(hz, t);
      source.frequency.exponentialRampToValueAtTime(hz * 0.58, t + duration);
    } else source.buffer = noise;
    filter.type = tone ? "lowpass" : "bandpass";
    filter.frequency.value = tone ? hz * 4 : hz;
    env.gain.setValueAtTime(0.00001, t);
    env.gain.exponentialRampToValueAtTime(gain, t + attack);
    env.gain.exponentialRampToValueAtTime(0.00001, t + duration);
    source.connect(filter).connect(env).connect(mix);
    source.onended = () => {
      source.disconnect();
      filter.disconnect();
      env.disconnect();
    };
    if (tone) source.start(t);
    else source.start(t, Math.random());
    source.stop(t + duration);
  }

  function play(type) {
    if (!mix || ctx.state !== "running") return;
    const t = ctx.currentTime;
    if (t - (last.get(type) ?? -Infinity) < (type === "hiss" ? 0.55 : 0.14)) return;
    last.set(type, t);
    switch (type) {
      case "impact":
        pulse(115, 0.21, 0.23, 0, true);
        pulse(780, 0.06, 0.16);
        break;
      case "split":
        pulse(2200, 0.035, 0.32);
        pulse(170, 0.15, 0.21, 0.04, true);
        break;
      case "hiss":
        pulse(3900, 0.78, 0.24, 0, false, 0.045);
        break;
      case "boil":
        for (let i = 0; i < 6; i++) pulse(720 + i * 80, 0.07, 0.065, i * 0.09, true);
        break;
      case "strike":
        pulse(3100, 0.13, 0.23);
        pulse(770, 0.2, 0.14, 0.08);
        break;
      case "ignite":
      case "floor":
        pulse(510, 0.45, 0.25, 0, false, 0.045);
        break;
      case "fling":
        pulse(820, 0.23, 0.14, 0, false, 0.055);
        break;
      case "bark":
        for (let i = 0; i < 4; i++) pulse(3300, 0.035, 0.13, i * 0.045 * Math.random());
        break;
      case "wood":
        pulse(1100, 0.06, 0.15);
        pulse(350, 0.08, 0.08, 0.03, true);
        break;
      case "pour":
        pulse(1450, 0.35, 0.1, 0, false, 0.035);
        break;
      case "tune":
        // Authentic vintage AM dial tuning static burst when the radio moves into a new zone.
        pulse(1900, 0.09, 0.12, 0, false, 0.01);
        pulse(3400, 0.07, 0.07, 0.04, false, 0.01);
        break;
      case "page":
        // Crisp paper wall-calendar page flip.
        pulse(2400, 0.08, 0.11, 0, false, 0.008);
        break;
      case "cassette_in":
        // Mechanical cassette deck latch click + solid plastic seat clunk.
        pulse(1950, 0.04, 0.18, 0, false, 0.004);
        pulse(280, 0.09, 0.2, 0.045, true, 0.005);
        pulse(1350, 0.05, 0.14, 0.065, false, 0.004);
        break;
      case "cassette_out":
        // Spring-loaded cassette eject pop.
        pulse(420, 0.06, 0.16, 0, true, 0.004);
        pulse(2350, 0.05, 0.13, 0.03, false, 0.004);
        break;
    }
  }

  function setMusicEnabled(enabled) {
    const next = Boolean(enabled);
    musicOn = next;
    if (!next) {
      stopMusicVoices(0.015);
    } else if (musicGain && ctx) {
      ensureDelays();
      const now = ctx.currentTime;
      if (typeof musicGain.gain.cancelScheduledValues === "function") musicGain.gain.cancelScheduledValues(now);
      const cur = Number.isFinite(musicGain.gain.value) ? musicGain.gain.value : 0;
      musicGain.gain.setValueAtTime(cur, now);
      musicGain.gain.linearRampToValueAtTime(0.21, now + 0.025);
      if (ctx.state === "running") {
        nextStepTime = Math.max(nextStepTime, now + 0.03);
        stepMusic();
      }
    }
    return musicOn;
  }

  function currentStationLabel() {
    if (activeTapeId) {
      const tape = getCassetteById(activeTapeId);
      if (tape) return `Tape: ${tape.title}`;
    }
    return (STATION_LABELS[radioZone] && STATION_LABELS[radioZone][radioHoliday]) || "Blue Christmas · Silent Night";
  }

  function setRadioState({ pan, zone, holiday, tapeId } = {}) {
    if (typeof pan === "number" && Number.isFinite(pan)) {
      radioPan = Math.max(-0.95, Math.min(0.95, pan));
      if (musicPanner && ctx) {
        musicPanner.pan.setTargetAtTime(radioPan, ctx.currentTime, 0.05);
      }
    }
    let changed = false;
    let tapeChanged = false;
    if (zone && STATION_LABELS[zone] && zone !== radioZone) {
      radioZone = zone;
      if (!activeTapeId) changed = true;
    }
    if (holiday && STATION_LABELS.elvis[holiday] && holiday !== radioHoliday) {
      radioHoliday = holiday;
      const loaded = getCassetteById(activeTapeId);
      if (loaded && loaded.holiday !== holiday) activeTapeId = null;
      changed = true;
    }
    if (tapeId !== undefined) {
      const nextId = tapeId ? getCassetteById(tapeId)?.id || null : null;
      if (nextId !== activeTapeId) {
        activeTapeId = nextId;
        changed = true;
        tapeChanged = true;
      }
    }
    if (changed) {
      pieceIndex = 0;
      barIndex = 0;
      stepInBar = 0;
      stopMusicVoices(0.015);
      if (musicOn && musicGain && ctx) {
        ensureDelays();
        const now = ctx.currentTime;
        musicGain.gain.setValueAtTime(0, now + 0.016);
        musicGain.gain.linearRampToValueAtTime(0.21, now + 0.04);
        if (ctx.state === "running") {
          nextStepTime = now + 0.05;
          if (!tapeChanged) play("tune");
        }
      }
    }
    return currentStationLabel();
  }

  function musicPulse() {
    if (!musicOn) return 0;
    if (ctx && ctx.state === "running") {
      const elapsed = Math.max(0, ctx.currentTime - lastBeatAt);
      return Math.max(0, beatStrength * Math.exp(-elapsed * 8.5));
    }
    return 0;
  }

  return {
    wake,
    play,
    pause() {
      stopMusicVoices(0.01);
      if (ctx) ctx.suspend().catch(() => {});
    },
    musicEnabled: () => musicOn,
    setMusicEnabled,
    setRadioState,
    activeTapeId: () => activeTapeId,
    radioStationLabel: currentStationLabel,
    musicPulse,
    isRunning: () => Boolean(ctx && ctx.state === "running"),
    tick(events, state) {
      if (!roar || ctx.state !== "running") return;
      const intensity = state.burning || state.floor ? Math.min(1, state.output + state.floor * 0.06) : 0;
      roar.gain.setTargetAtTime(0.36 * intensity, ctx.currentTime, 0.18);
      for (const event of events) play(event.type);
      if (intensity > 0.015 && ctx.currentTime >= nextCrackle) {
        play(state.barkBurning && Math.random() < 0.7 ? "bark" : "wood");
        nextCrackle = ctx.currentTime + (0.25 + Math.random() * 0.8) / Math.max(0.25, intensity);
      }
      stepMusic();
    },
  };
}
