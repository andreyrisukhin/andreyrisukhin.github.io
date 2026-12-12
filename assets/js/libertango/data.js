/* Libertango bayan study: harmonic form, Stradella geometry, and MusicXML left-hand drill generator. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.LibertangoData = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var SHARP_NAMES = ["C", "C\u266F", "D", "D\u266F", "E", "F", "F\u266F", "G", "G\u266F", "A", "A\u266F", "B"];
  var FLAT_NAMES = ["C", "D\u266D", "D", "E\u266D", "E", "F", "G\u266D", "G", "A\u266D", "A", "B\u266D", "B"];

  // Circle-of-fifths column index for each pitch class (C = 0, G = 1, D = 2, A = 3, ...).
  var PC_TO_FIFTHS = {
    0: 0,
    7: 1,
    2: 2,
    9: 3,
    4: 4,
    11: 5,
    6: 6,
    1: -5,
    8: -4,
    3: -3,
    10: -2,
    5: -1,
  };

  // Prefer sharp or flat spelling based on the circle-of-fifths column position.
  function fifthsPc(col) {
    return (((col * 7) % 12) + 12) % 12;
  }

  function spellColumn(col) {
    var pc = fifthsPc(col);
    return col < -1 ? FLAT_NAMES[pc] : SHARP_NAMES[pc];
  }

  function spellCounterbass(col) {
    // Counterbass is a major third (+4 semitones = +4 fifths) above the column fundamental.
    var cbCol = col + 4;
    var pc = fifthsPc(cbCol);
    return cbCol <= -2 ? FLAT_NAMES[pc] : SHARP_NAMES[pc];
  }

  // Spell any pitch class in the context of a minor tonic key.
  var MINOR_PREFERS_FLATS = { 0: true, 2: true, 3: true, 5: true, 7: true, 8: true, 10: true };
  function spellInMinorKey(pc, tonicPc, preferSharp) {
    var p = ((pc % 12) + 12) % 12;
    if (preferSharp === true) return SHARP_NAMES[p];
    if (preferSharp === false) return FLAT_NAMES[p];
    return MINOR_PREFERS_FLATS[((tonicPc % 12) + 12) % 12] ? FLAT_NAMES[p] : SHARP_NAMES[p];
  }

  // Stradella chord button semitone intervals (matching _data/music/stradella_buttons.yml).
  var BUTTON_OFFSETS = {
    M: [0, 4, 7],
    m: [0, 3, 7],
    7: [0, 4, 10],
    d7: [0, 3, 9],
  };

  // 8-column Stradella window around the tonic column (inclusive).
  var WINDOW_MIN = -5;
  var WINDOW_MAX = 2;

  // 24-bar harmonic structure of Libertango in semitone/fifths offsets from tonic minor.
  // A1 (bars 1-8): pedal tonic bass with chromatic upper-voice pull.
  // A2 (bars 9-16): chromatic descending bass (b7 -> #6 -> b6 -> 5).
  // B  (bars 17-24): descending sequence through iv and III back to V7.
  var BARS = [
    // A1: Pedal bass (bars 1-8)
    {
      bar: 1,
      section: "a1",
      roman: "i",
      rootOffset: 0,
      suffix: "m",
      bassOffset: 0,
      bassColDelta: 0,
      bassRow: "fund",
      chordColDelta: 0,
      chordQual: "m",
      bellows: "Open",
      tip: "Lock the 3+3+2 pulse on tonic bass and minor chord.",
    },
    {
      bar: 2,
      section: "a1",
      roman: "i",
      rootOffset: 0,
      suffix: "m",
      bassOffset: 0,
      bassColDelta: 0,
      bassRow: "fund",
      chordColDelta: 0,
      chordQual: "m",
      bellows: "Open",
      tip: "Keep bass staccato; prepare the reach two columns up for bar 3.",
    },
    {
      bar: 3,
      section: "a1",
      roman: "II7/i",
      rootOffset: 2,
      suffix: "7",
      bassOffset: 0,
      bassColDelta: 0,
      bassRow: "fund",
      chordColDelta: 2,
      chordQual: "7",
      bellows: "Close",
      tip: "Hold the tonic bass pedal while reaching two columns up to the dominant-7 button.",
    },
    {
      bar: 4,
      section: "a1",
      roman: "II7/i",
      rootOffset: 2,
      suffix: "7",
      bassOffset: 0,
      bassColDelta: 0,
      bassRow: "fund",
      chordColDelta: 2,
      chordQual: "7",
      bellows: "Close",
      tip: "Accent the raised 4th tension with the bellows, not harder finger strikes.",
    },
    {
      bar: 5,
      section: "a1",
      roman: "iv6/i",
      rootOffset: 5,
      suffix: "m6",
      bassOffset: 0,
      bassColDelta: 0,
      bassRow: "fund",
      chordColDelta: -1,
      chordQual: "m",
      bellows: "Open",
      tip: "Keep the tonic bass pedal and shift your chord finger one column down to iv minor.",
    },
    {
      bar: 6,
      section: "a1",
      roman: "iv6/i",
      rootOffset: 5,
      suffix: "m6",
      bassOffset: 0,
      bassColDelta: 0,
      bassRow: "fund",
      chordColDelta: -1,
      chordQual: "m",
      bellows: "Open",
      tip: "Two adjacent columns (tonic bass + iv minor chord) keep the hand compact.",
    },
    {
      bar: 7,
      section: "a1",
      roman: "i",
      rootOffset: 0,
      suffix: "m",
      bassOffset: 0,
      bassColDelta: 0,
      bassRow: "fund",
      chordColDelta: 0,
      chordQual: "m",
      bellows: "Close",
      tip: "Return cleanly to tonic; set up the descending bass line in bar 9.",
    },
    {
      bar: 8,
      section: "a1",
      roman: "i",
      rootOffset: 0,
      suffix: "m",
      bassOffset: 0,
      bassColDelta: 0,
      bassRow: "fund",
      chordColDelta: 0,
      chordQual: "m",
      bellows: "Close",
      tip: "Finish the pedal phrase; shift bass two columns down on the downbeat of bar 9.",
    },

    // A2: Chromatic descending bass (bars 9-16)
    {
      bar: 9,
      section: "a2",
      roman: "i7/\u266D7",
      rootOffset: 0,
      suffix: "m7",
      bassOffset: 10,
      bassColDelta: -2,
      bassRow: "fund",
      chordColDelta: 0,
      chordQual: "m",
      bellows: "Open",
      tip: "Bass steps down to \u266D7 (two columns below tonic); keep tonic minor chord button.",
    },
    {
      bar: 10,
      section: "a2",
      roman: "i7/\u266D7",
      rootOffset: 0,
      suffix: "m7",
      bassOffset: 10,
      bassColDelta: -2,
      bassRow: "fund",
      chordColDelta: 0,
      chordQual: "m",
      bellows: "Open",
      tip: "Feel the bass drop toward the counterbass in bar 11.",
    },
    {
      bar: 11,
      section: "a2",
      roman: "\u266Fvi\u00B07",
      rootOffset: 9,
      suffix: "dim7",
      bassOffset: 9,
      bassColDelta: -1,
      bassRow: "cb",
      chordColDelta: 0,
      chordQual: "d7",
      preferSharpRoot: true,
      bellows: "Close",
      tip: "Counterbass above iv (one column below tonic) + tonic d7 button: symmetrical voicing, zero jump.",
    },
    {
      bar: 12,
      section: "a2",
      roman: "\u266Fvi\u00B07",
      rootOffset: 9,
      suffix: "dim7",
      bassOffset: 9,
      bassColDelta: -1,
      bassRow: "cb",
      chordColDelta: 0,
      chordQual: "d7",
      preferSharpRoot: true,
      bellows: "Close",
      tip: "Because diminished 7ths are symmetrical, the tonic-column d7 button matches \u266Fvi\u00B07 exactly.",
    },
    {
      bar: 13,
      section: "a2",
      roman: "\u266DVI\u00B07",
      rootOffset: 8,
      suffix: "dim7",
      bassOffset: 8,
      bassColDelta: -4,
      bassRow: "fund",
      chordColDelta: -1,
      chordQual: "d7",
      bellows: "Open",
      tip: "Step bass down a half step to \u266D6; pair with the iv-column d7 button (same pitches as \u266DVI\u00B07).",
    },
    {
      bar: 14,
      section: "a2",
      roman: "\u266DVI\u00B07",
      rootOffset: 8,
      suffix: "dim7",
      bassOffset: 8,
      bassColDelta: -4,
      bassRow: "fund",
      chordColDelta: -1,
      chordQual: "d7",
      bellows: "Open",
      tip: "Alternative: press iv minor chord over \u266D6 bass for a warmer iv/\u266D6 color.",
    },
    {
      bar: 15,
      section: "a2",
      roman: "V7",
      rootOffset: 7,
      suffix: "7",
      bassOffset: 7,
      bassColDelta: 1,
      bassRow: "fund",
      chordColDelta: 1,
      chordQual: "7",
      bellows: "Close",
      tip: "Land squarely on the dominant column (one column above tonic) for V7.",
    },
    {
      bar: 16,
      section: "a2",
      roman: "V7",
      rootOffset: 7,
      suffix: "7",
      bassOffset: 7,
      bassColDelta: 1,
      bassRow: "fund",
      chordColDelta: 1,
      chordQual: "7",
      bellows: "Close",
      tip: "Build intensity into the repeat of A1 or the Bridge.",
    },

    // Bridge B: Sequence through iv and III (bars 17-24)
    {
      bar: 17,
      section: "b",
      roman: "iv/iv",
      rootOffset: 10,
      suffix: "m6",
      bassOffset: 10,
      bassColDelta: -2,
      bassRow: "fund",
      chordColDelta: -2,
      chordQual: "m",
      bellows: "Open",
      tip: "Bridge shifts to a lyrical sequence toward iv; optional V-column d7 button adds the 6th.",
    },
    {
      bar: 18,
      section: "b",
      roman: "V7/iv",
      rootOffset: 0,
      suffix: "7",
      bassOffset: 0,
      bassColDelta: 0,
      bassRow: "fund",
      chordColDelta: 0,
      chordQual: "7",
      bellows: "Open",
      tip: "Turn tonic into a dominant 7th to pull cleanly into iv minor.",
    },
    {
      bar: 19,
      section: "b",
      roman: "iv",
      rootOffset: 5,
      suffix: "m",
      bassOffset: 5,
      bassColDelta: -1,
      bassRow: "fund",
      chordColDelta: -1,
      chordQual: "m",
      bellows: "Close",
      tip: "Arrive on iv minor; let the right-hand melody sing over a steady pulse.",
    },
    {
      bar: 20,
      section: "b",
      roman: "iv",
      rootOffset: 5,
      suffix: "m",
      bassOffset: 5,
      bassColDelta: -1,
      bassRow: "fund",
      chordColDelta: -1,
      chordQual: "m",
      bellows: "Close",
      tip: "Hold steady through bar 20 before stepping down a whole step.",
    },
    {
      bar: 21,
      section: "b",
      roman: "iv/III",
      rootOffset: 8,
      suffix: "m6",
      bassOffset: 8,
      bassColDelta: -4,
      bassRow: "fund",
      chordColDelta: -4,
      chordQual: "m",
      bellows: "Open",
      tip: "Repeat the same minor-6 to dominant sequence one whole step lower.",
    },
    {
      bar: 22,
      section: "b",
      roman: "V7/III",
      rootOffset: 10,
      suffix: "7",
      bassOffset: 10,
      bassColDelta: -2,
      bassRow: "fund",
      chordColDelta: -2,
      chordQual: "7",
      bellows: "Open",
      tip: "Dominant 7th resolving into the relative major (III).",
    },
    {
      bar: 23,
      section: "b",
      roman: "III",
      rootOffset: 3,
      suffix: "",
      bassOffset: 3,
      bassColDelta: -3,
      bassRow: "fund",
      chordColDelta: -3,
      chordQual: "M",
      bellows: "Close",
      tip: "Brief major arrival on III before turning back to minor.",
    },
    {
      bar: 24,
      section: "b",
      roman: "V7",
      rootOffset: 7,
      suffix: "7",
      bassOffset: 7,
      bassColDelta: 1,
      bassRow: "fund",
      chordColDelta: 1,
      chordQual: "7",
      bellows: "Close",
      tip: "Strong dominant turnaround back into A1.",
    },
  ];

  var SECTIONS = [
    { id: "a", label: "Main A (16 bars)", filter: ["a1", "a2"] },
    { id: "a1", label: "A1: Pedal (8)", filter: ["a1"] },
    { id: "a2", label: "A2: Descent (8)", filter: ["a2"] },
    { id: "b", label: "Bridge (8)", filter: ["b"] },
    { id: "full", label: "Full A + B (24)", filter: ["a1", "a2", "b"] },
  ];

  // 8 eighth-note slots per 4/4 bar: [1 2 3] [1 2 3] [1 2]
  var RHYTHM_SLOTS = [
    { slot: 0, group: 0, count: "1", beat: "1", accent: true },
    { slot: 1, group: 0, count: "2", beat: "&", accent: false },
    { slot: 2, group: 0, count: "3", beat: "2", accent: false },
    { slot: 3, group: 1, count: "1", beat: "&", accent: true },
    { slot: 4, group: 1, count: "2", beat: "3", accent: false },
    { slot: 5, group: 1, count: "3", beat: "&", accent: false },
    { slot: 6, group: 2, count: "1", beat: "4", accent: true },
    { slot: 7, group: 2, count: "2", beat: "&", accent: false },
  ];

  var GROOVES = {
    ostinato: {
      id: "ostinato",
      label: "3+3+2 Tango",
      // Each slot: "B" = bass, "C" = chord, "BC" = both, "" = rest
      slots: ["B", "C", "C", "B", "C", "C", "B", "C"],
    },
    marcato: {
      id: "marcato",
      label: "Accent stabs",
      slots: ["BC", "", "", "BC", "", "", "C", ""],
    },
    pulse: {
      id: "pulse",
      label: "Pulse only",
      slots: ["", "", "", "", "", "", "", ""],
    },
  };

  function resolveBar(barSpec, tonicPc) {
    var t = ((tonicPc % 12) + 12) % 12;
    var c0 = PC_TO_FIFTHS[t];
    var bassCol = c0 + barSpec.bassColDelta;
    var chordCol = c0 + barSpec.chordColDelta;
    var bassPc = (fifthsPc(bassCol) + (barSpec.bassRow === "cb" ? 4 : 0)) % 12;
    var chordRootPc = fifthsPc(chordCol);
    var rootPc = (t + barSpec.rootOffset) % 12;

    var rootName = spellInMinorKey(rootPc, t, barSpec.preferSharpRoot);
    var bassName = barSpec.bassRow === "cb" ? spellCounterbass(bassCol) : spellColumn(bassCol);
    var chordColName = spellColumn(chordCol);
    var slashNeeded = bassPc !== rootPc;
    var displayChord = rootName + barSpec.suffix + (slashNeeded ? "/" + bassName : "");
    var bassLabel = barSpec.bassRow === "cb" ? bassName + " (c.b. " + spellColumn(bassCol) + ")" : bassName;
    var chordButtonLabel = chordColName + barSpec.chordQual;
    var buttonIntervals = BUTTON_OFFSETS[barSpec.chordQual] || BUTTON_OFFSETS.m;
    var chordPcs = buttonIntervals.map(function (iv) {
      return (chordRootPc + iv) % 12;
    });

    return {
      bar: barSpec.bar,
      section: barSpec.section,
      roman: barSpec.roman,
      displayChord: displayChord,
      rootPc: rootPc,
      bassPc: bassPc,
      bassName: bassName,
      bassLabel: bassLabel,
      bassCol: bassCol,
      bassColDelta: barSpec.bassColDelta,
      bassRow: barSpec.bassRow,
      chordRootPc: chordRootPc,
      chordCol: chordCol,
      chordColDelta: barSpec.chordColDelta,
      chordQual: barSpec.chordQual,
      chordButtonLabel: chordButtonLabel,
      chordPcs: chordPcs,
      bellows: barSpec.bellows,
      tip: barSpec.tip,
    };
  }

  function resolveSection(sectionId, tonicPc) {
    var sec =
      SECTIONS.find(function (s) {
        return s.id === sectionId;
      }) || SECTIONS[0];
    return BARS.filter(function (b) {
      return sec.filter.indexOf(b.section) !== -1;
    }).map(function (b) {
      return resolveBar(b, tonicPc);
    });
  }

  function stradellaColumns(tonicPc) {
    var t = ((tonicPc % 12) + 12) % 12;
    var c0 = PC_TO_FIFTHS[t];
    var cols = [];
    for (var delta = WINDOW_MIN; delta <= WINDOW_MAX; delta++) {
      var col = c0 + delta;
      cols.push({
        delta: delta,
        col: col,
        isTonic: delta === 0,
        fundPc: fifthsPc(col),
        cbPc: (fifthsPc(col) + 4) % 12,
        fundName: spellColumn(col),
        cbName: spellCounterbass(col),
      });
    }
    return cols;
  }

  // Convert pitch class to MusicXML step/alter in sharp or flat spelling.
  var SHARP_XML = [
    ["C", 0],
    ["C", 1],
    ["D", 0],
    ["D", 1],
    ["E", 0],
    ["F", 0],
    ["F", 1],
    ["G", 0],
    ["G", 1],
    ["A", 0],
    ["A", 1],
    ["B", 0],
  ];
  var FLAT_XML = [
    ["C", 0],
    ["D", -1],
    ["D", 0],
    ["E", -1],
    ["E", 0],
    ["F", 0],
    ["G", -1],
    ["G", 0],
    ["A", -1],
    ["A", 0],
    ["B", -1],
    ["B", 0],
  ];

  // Key signature fifths for minor keys (relative major fifths: tonic + 3 semitones).
  var MINOR_KEY_FIFTHS = {
    9: 0, // A minor
    4: 1, // E minor
    11: 2, // B minor
    6: 3, // F# minor
    1: 4, // C# minor
    8: -4, // Ab / G# minor -> -4 or 5; prefer 5 (G#m) or -4 (Abm); let's use 5 or -5? Actually use -4? Wait: Ab minor is -7, G# minor is +5!
    3: -6, // Eb minor (-6)
    10: -5, // Bb minor (-5)
    5: -4, // F minor (-4)
    0: -3, // C minor (-3)
    7: -2, // G minor (-2)
    2: -1, // D minor (-1)
  };
  // Correct G# minor = +5 fifths (5 sharps).
  MINOR_KEY_FIFTHS[8] = 5;

  function pcToXmlPitch(pc, octave, useFlats) {
    var p = ((pc % 12) + 12) % 12;
    var pair = useFlats ? FLAT_XML[p] : SHARP_XML[p];
    var alterXml = pair[1] !== 0 ? "<alter>" + pair[1] + "</alter>" : "";
    return "<pitch><step>" + pair[0] + "</step>" + alterXml + "<octave>" + octave + "</octave></pitch>";
  }

  // Place Stradella bass note below D3 (MIDI 50): octave 2 (C2..B2 = MIDI 36..47), always < 50.
  // Place Stradella chord-button note at or above D3 (MIDI 50): D3..B3 (50..59) or C4..C#4 (60..61).
  function stradellaBassOctave() {
    return 2;
  }

  function stradellaChordOctave(pc) {
    var p = ((pc % 12) + 12) % 12;
    return p >= 2 ? 3 : 4; // D3 (50) .. B3 (59), C4 (60), C#4/Db4 (61)
  }

  function stradellaWord(chordRootPc, qual, useFlats) {
    var pair = useFlats ? FLAT_XML[chordRootPc] : SHARP_XML[chordRootPc];
    var acc = pair[1] === 1 ? "#" : pair[1] === -1 ? "b" : "";
    var root = pair[0].toLowerCase() + acc;
    if (qual === "M") return root;
    if (qual === "m") return root + "m";
    if (qual === "7") return root + "7";
    if (qual === "d7") return root + "dim7";
    return root;
  }

  function xmlEscape(str) {
    return String(str).replace(/[&<>'"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&apos;", '"': "&quot;" }[c];
    });
  }

  // Generate a beat-validated MusicXML 4.0 left-hand 3+3+2 Stradella study (no copyrighted melody).
  // Upper staff: rhythmic 3+3+2 tonic/fifth guide pulses + bellows cues.
  // Lower staff: Stradella bass (< D3) and chord buttons (>= D3) with chord cues.
  function generatePracticeMusicXml(options) {
    var opts = options || {};
    var tonicPc = opts.tonicPc == null ? 9 : ((opts.tonicPc % 12) + 12) % 12;
    var sectionId = opts.sectionId || "a";
    var bpm = Math.max(40, Math.min(180, Math.round(Number(opts.bpm) || 84)));
    var bars = resolveSection(sectionId, tonicPc);
    var fifths = MINOR_KEY_FIFTHS[tonicPc];
    var useFlats = fifths < 0;
    var tonicName = spellInMinorKey(tonicPc, tonicPc);

    // 2 divisions per quarter note -> 8 divisions per 4/4 measure (each eighth note = duration 1).
    var lines = [];
    lines.push('<?xml version="1.0" encoding="UTF-8"?>');
    lines.push('<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">');
    lines.push('<score-partwise version="4.0">');
    lines.push("  <work><work-title>" + xmlEscape("Libertango 3+3+2 Left-Hand Study (" + tonicName + " minor)") + "</work-title></work>");
    lines.push("  <identification>");
    lines.push('    <creator type="composer">Original Stradella Practice Drill</creator>');
    lines.push("  </identification>");
    lines.push("  <part-list>");
    lines.push('    <score-part id="P1">');
    lines.push("      <part-name>Bayan</part-name>");
    lines.push("      <part-abbreviation>Byn.</part-abbreviation>");
    lines.push('      <midi-instrument id="P1-I1"><midi-channel>1</midi-channel><midi-program>22</midi-program></midi-instrument>');
    lines.push("    </score-part>");
    lines.push("  </part-list>");
    lines.push('  <part id="P1">');

    var prevBellows = "";
    var prevChordWord = "";
    bars.forEach(function (b, idx) {
      var mNum = idx + 1;
      lines.push('    <measure number="' + mNum + '">');
      if (idx === 0) {
        lines.push("      <attributes>");
        lines.push("        <divisions>2</divisions>");
        lines.push("        <key><fifths>" + fifths + "</fifths><mode>minor</mode></key>");
        lines.push("        <time><beats>4</beats><beat-type>4</beat-type></time>");
        lines.push("        <staves>2</staves>");
        lines.push('        <clef number="1"><sign>G</sign><line>2</line></clef>');
        lines.push('        <clef number="2"><sign>F</sign><line>4</line></clef>');
        lines.push("      </attributes>");
        lines.push('      <direction placement="above">');
        lines.push("        <direction-type>");
        lines.push("          <metronome><beat-unit>quarter</beat-unit><per-minute>" + bpm + "</per-minute></metronome>");
        lines.push("        </direction-type>");
        lines.push("        <staff>1</staff>");
        lines.push('        <sound tempo="' + bpm + '"/>');
        lines.push("      </direction>");
      }

      // Bellows cue when direction changes.
      if (b.bellows !== prevBellows) {
        prevBellows = b.bellows;
        lines.push('      <direction placement="above">');
        lines.push("        <direction-type><words>" + xmlEscape("Bellows: " + b.bellows) + "</words></direction-type>");
        lines.push("        <staff>1</staff>");
        lines.push("      </direction>");
      }

      // Upper staff (voice 1, staff 1): neutral 3+3+2 rhythmic guide on chord root (3 eighth + 3 eighth + 2 eighth = 8).
      var guideOct = b.chordRootPc >= 9 ? 4 : 4;
      var guidePitch = pcToXmlPitch(b.chordRootPc, guideOct, useFlats);
      // 3 eighths (dotted quarter, dur=3) + 3 eighths (dotted quarter, dur=3) + 2 eighths (quarter, dur=2) = 8!
      var rhPattern = [
        { dur: 3, type: "quarter", dot: true },
        { dur: 3, type: "quarter", dot: true },
        { dur: 2, type: "quarter", dot: false },
      ];
      rhPattern.forEach(function (item) {
        lines.push("      <note>");
        lines.push("        " + guidePitch);
        lines.push("        <duration>" + item.dur + "</duration>");
        lines.push("        <voice>1</voice>");
        lines.push("        <type>" + item.type + "</type>");
        if (item.dot) lines.push("        <dot/>");
        lines.push("        <staff>1</staff>");
        lines.push("        <notations><articulations><accent/></articulations></notations>");
        lines.push("      </note>");
      });

      lines.push("      <backup><duration>8</duration></backup>");

      // Lower staff (voice 5, staff 2): Stradella 3+3+2 ostinato (B c c | B c c | B c), 8 eighth notes = duration 8.
      var cWord = stradellaWord(b.chordRootPc, b.chordQual, useFlats);
      var bassPitch = pcToXmlPitch(b.bassPc, stradellaBassOctave(), useFlats);
      var chordPitch = pcToXmlPitch(b.chordRootPc, stradellaChordOctave(b.chordRootPc), useFlats);
      var lhSlots = ["B", "C", "C", "B", "C", "C", "B", "C"];
      lhSlots.forEach(function (kind, slotIdx) {
        if (slotIdx === 1 && cWord !== prevChordWord) {
          prevChordWord = cWord;
          lines.push('      <direction placement="above">');
          lines.push("        <direction-type><words>" + xmlEscape(cWord) + "</words></direction-type>");
          lines.push("        <staff>2</staff>");
          lines.push("      </direction>");
        }
        var isAccent = slotIdx === 0 || slotIdx === 3 || slotIdx === 6;
        var beam = slotIdx === 0 || slotIdx === 3 || slotIdx === 6 ? "begin" : slotIdx === 2 || slotIdx === 5 || slotIdx === 7 ? "end" : "continue";
        lines.push("      <note>");
        lines.push("        " + (kind === "B" ? bassPitch : chordPitch));
        lines.push("        <duration>1</duration>");
        lines.push("        <voice>5</voice>");
        lines.push("        <type>eighth</type>");
        lines.push("        <staff>2</staff>");
        lines.push('        <beam number="1">' + beam + "</beam>");
        lines.push("        <notations><articulations>" + (isAccent ? "<accent/>" : "") + "<staccato/></articulations></notations>");
        lines.push("      </note>");
      });

      if (idx === bars.length - 1) {
        lines.push('      <barline location="right"><bar-style>light-heavy</bar-style></barline>');
      }
      lines.push("    </measure>");
    });

    lines.push("  </part>");
    lines.push("</score-partwise>");
    lines.push("");
    return lines.join("\n");
  }

  return {
    BARS: BARS,
    SECTIONS: SECTIONS,
    RHYTHM_SLOTS: RHYTHM_SLOTS,
    GROOVES: GROOVES,
    BUTTON_OFFSETS: BUTTON_OFFSETS,
    WINDOW_MIN: WINDOW_MIN,
    WINDOW_MAX: WINDOW_MAX,
    PC_TO_FIFTHS: PC_TO_FIFTHS,
    fifthsPc: fifthsPc,
    spellColumn: spellColumn,
    spellCounterbass: spellCounterbass,
    spellInMinorKey: spellInMinorKey,
    resolveBar: resolveBar,
    resolveSection: resolveSection,
    stradellaColumns: stradellaColumns,
    generatePracticeMusicXml: generatePracticeMusicXml,
  };
});
