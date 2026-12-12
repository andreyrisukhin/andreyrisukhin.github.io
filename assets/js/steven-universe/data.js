/* Steven Universe ("We Are the Crystal Gems") bayan study: harmonic form, Stradella geometry, and MusicXML left-hand drill generator. */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.StevenUniverseData = api;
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

  function fifthsPc(col) {
    return (((col * 7) % 12) + 12) % 12;
  }

  function spellColumn(col) {
    var pc = fifthsPc(col);
    return col < -1 ? FLAT_NAMES[pc] : SHARP_NAMES[pc];
  }

  function spellCounterbass(col) {
    var cbCol = col + 4;
    var pc = fifthsPc(cbCol);
    return cbCol <= -2 ? FLAT_NAMES[pc] : SHARP_NAMES[pc];
  }

  // Spell any pitch class in the context of a major tonic key.
  var MAJOR_PREFERS_FLATS = { 1: true, 3: true, 5: true, 8: true, 10: true };
  function spellInMajorKey(pc, tonicPc, preferSharp) {
    var p = ((pc % 12) + 12) % 12;
    if (preferSharp === true) return SHARP_NAMES[p];
    if (preferSharp === false) return FLAT_NAMES[p];
    return MAJOR_PREFERS_FLATS[((tonicPc % 12) + 12) % 12] ? FLAT_NAMES[p] : SHARP_NAMES[p];
  }

  // Stradella chord button semitone intervals (matching _data/music/stradella_buttons.yml).
  var BUTTON_OFFSETS = {
    M: [0, 4, 7],
    m: [0, 3, 7],
    7: [0, 4, 10],
    d7: [0, 3, 9],
  };

  // 8-column Stradella window around the major tonic column: bIII (-3) through III (+4).
  // In G major: Bb (-3), F (-2), C (-1), G (0), D (+1), A (+2), E (+3), B (+4).
  var WINDOW_MIN = -3;
  var WINDOW_MAX = 4;

  // 20-bar harmonic study of "We Are the Crystal Gems" in semitone/fifths offsets from tonic major.
  // Theme  (bars 1-8):  Iconic TV theme I -> III7 -> IV -> iv loop (twice).
  // Bridge (bars 9-16): Extended theme bridge ("If you could only know...") modulating back to I.
  // Coda   (bars 17-20): Hero tag using Stradella ii7, iii7, iv, and Imaj7 combo voicings.
  var BARS = [
    // TV Theme / Chorus (bars 1-8)
    {
      bar: 1,
      section: "theme",
      roman: "I",
      rootOffset: 0,
      suffix: "",
      bassOffset: 0,
      bassColDelta: 0,
      bassRow: "fund",
      chordColDelta: 0,
      chordQual: "M",
      bellows: "Open",
      tip: "Bright tonic launch on the island strum; keep the bass buoyant and short.",
    },
    {
      bar: 2,
      section: "theme",
      roman: "III7",
      rootOffset: 4,
      suffix: "7",
      bassOffset: 4,
      bassColDelta: 4,
      bassRow: "fund",
      chordColDelta: 4,
      chordQual: "7",
      bellows: "Open",
      tip: "Chromatic III7 lift four columns above tonic; for a smoother bass connect, test the tonic counterbass.",
    },
    {
      bar: 3,
      section: "theme",
      roman: "IV",
      rootOffset: 5,
      suffix: "",
      bassOffset: 5,
      bassColDelta: -1,
      bassRow: "fund",
      chordColDelta: -1,
      chordQual: "M",
      bellows: "Close",
      tip: "Drop cleanly one column below tonic to IV major on the bellows close.",
    },
    {
      bar: 4,
      section: "theme",
      roman: "iv",
      rootOffset: 5,
      suffix: "m",
      bassOffset: 5,
      bassColDelta: -1,
      bassRow: "fund",
      chordColDelta: -1,
      chordQual: "m",
      bellows: "Close",
      tip: "Signature borrowed minor iv: stay on the same bass column and slide one button from Major to Minor.",
    },
    {
      bar: 5,
      section: "theme",
      roman: "I",
      rootOffset: 0,
      suffix: "",
      bassOffset: 0,
      bassColDelta: 0,
      bassRow: "fund",
      chordColDelta: 0,
      chordQual: "M",
      bellows: "Open",
      tip: "Resolve the chromatic b6 -> 5 voice-leading pull cleanly back to tonic I.",
    },
    {
      bar: 6,
      section: "theme",
      roman: "III7",
      rootOffset: 4,
      suffix: "7",
      bassOffset: 4,
      bassColDelta: 4,
      bassRow: "fund",
      chordColDelta: 4,
      chordQual: "7",
      bellows: "Open",
      tip: "Spot the III column early during beat 4 of bar 5 so the jump lands cleanly on beat 1.",
    },
    {
      bar: 7,
      section: "theme",
      roman: "IV",
      rootOffset: 5,
      suffix: "",
      bassOffset: 5,
      bassColDelta: -1,
      bassRow: "fund",
      chordColDelta: -1,
      chordQual: "M",
      bellows: "Close",
      tip: "Return to IV major one column below tonic; keep the syncopated & of 3 chord crisp.",
    },
    {
      bar: 8,
      section: "theme",
      roman: "iv",
      rootOffset: 5,
      suffix: "m",
      bassOffset: 5,
      bassColDelta: -1,
      bassRow: "fund",
      chordColDelta: -1,
      chordQual: "m",
      bellows: "Close",
      tip: "Hold the bittersweet minor-iv shimmer before looping to I or launching the Hero Tag.",
    },

    // Extended Bridge ("If you could only know...", bars 9-16)
    {
      bar: 9,
      section: "bridge",
      roman: "\u266DVII",
      rootOffset: 10,
      suffix: "",
      bassOffset: 10,
      bassColDelta: -2,
      bassRow: "fund",
      chordColDelta: -2,
      chordQual: "M",
      preferSharpRoot: false,
      bellows: "Open",
      tip: "Step two columns below tonic to \u266DVII major; open the bellows smoothly for the lyrical bridge.",
    },
    {
      bar: 10,
      section: "bridge",
      roman: "V7/ii",
      rootOffset: 9,
      suffix: "7",
      bassOffset: 9,
      bassColDelta: 3,
      bassRow: "fund",
      chordColDelta: 3,
      chordQual: "7",
      bellows: "Open",
      tip: "Secondary dominant three columns above tonic pulling directly down one column to ii minor.",
    },
    {
      bar: 11,
      section: "bridge",
      roman: "ii",
      rootOffset: 2,
      suffix: "m",
      bassOffset: 2,
      bassColDelta: 2,
      bassRow: "fund",
      chordColDelta: 2,
      chordQual: "m",
      bellows: "Close",
      tip: "Slide down a single column from V7/ii into ii minor.",
    },
    {
      bar: 12,
      section: "bridge",
      roman: "IV",
      rootOffset: 5,
      suffix: "",
      bassOffset: 5,
      bassColDelta: -1,
      bassRow: "fund",
      chordColDelta: -1,
      chordQual: "M",
      bellows: "Close",
      tip: "Land on IV major; your finger is already next to \u266DVII (one column down) for bar 13.",
    },
    {
      bar: 13,
      section: "bridge",
      roman: "\u266DVII",
      rootOffset: 10,
      suffix: "",
      bassOffset: 10,
      bassColDelta: -2,
      bassRow: "fund",
      chordColDelta: -2,
      chordQual: "M",
      preferSharpRoot: false,
      bellows: "Open",
      tip: "Second half of the bridge builds intensity; broaden the chord length slightly.",
    },
    {
      bar: 14,
      section: "bridge",
      roman: "V7/ii",
      rootOffset: 9,
      suffix: "7",
      bassOffset: 9,
      bassColDelta: 3,
      bassRow: "fund",
      chordColDelta: 3,
      chordQual: "7",
      bellows: "Open",
      tip: "Repeat V7/ii three columns above tonic, then step down the circle of fifths.",
    },
    {
      bar: 15,
      section: "bridge",
      roman: "V7/V",
      rootOffset: 2,
      suffix: "7",
      bassOffset: 2,
      bassColDelta: 2,
      bassRow: "fund",
      chordColDelta: 2,
      chordQual: "7",
      bellows: "Close",
      tip: "Turn ii into V7/V (dominant-7 button) to ignite the circle-of-fifths climb back home.",
    },
    {
      bar: 16,
      section: "bridge",
      roman: "V7",
      rootOffset: 7,
      suffix: "7",
      bassOffset: 7,
      bassColDelta: 1,
      bassRow: "fund",
      chordColDelta: 1,
      chordQual: "7",
      bellows: "Close",
      tip: "One column down to V7; crescendo with the bellows straight into the final chorus.",
    },

    // Hero Tag / Stradella Color Voicings (bars 17-20)
    {
      bar: 17,
      section: "coda",
      roman: "ii7",
      rootOffset: 2,
      suffix: "m7",
      bassOffset: 2,
      bassColDelta: 2,
      bassRow: "fund",
      chordColDelta: -1,
      chordQual: "M",
      bellows: "Open",
      tip: "Stradella ii7 shortcut: ii fundamental bass + IV major chord button produces a full minor-7th voicing.",
    },
    {
      bar: 18,
      section: "coda",
      roman: "iii7",
      rootOffset: 4,
      suffix: "m7",
      bassOffset: 4,
      bassColDelta: 0,
      bassRow: "cb",
      chordColDelta: 1,
      chordQual: "M",
      bellows: "Open",
      tip: "Zero-jump iii7 combo: tonic counterbass (scale degree 3) + adjacent V major chord button.",
    },
    {
      bar: 19,
      section: "coda",
      roman: "iv",
      rootOffset: 5,
      suffix: "m",
      bassOffset: 5,
      bassColDelta: -1,
      bassRow: "fund",
      chordColDelta: -1,
      chordQual: "m",
      bellows: "Close",
      tip: "Final minor-iv sigh before the bright Imaj7 resolution on the closing word.",
    },
    {
      bar: 20,
      section: "coda",
      roman: "Imaj7",
      rootOffset: 0,
      suffix: "maj7",
      bassOffset: 0,
      bassColDelta: 0,
      bassRow: "fund",
      chordColDelta: 4,
      chordQual: "m",
      bellows: "Close",
      tip: "Classic Stradella Imaj7 sparkle: tonic bass + iii minor chord button (adds the major 7th on top).",
    },
  ];

  var SECTIONS = [
    { id: "theme", label: "TV Theme (8 bars)", filter: ["theme"] },
    { id: "bridge", label: "Extended Bridge (8)", filter: ["bridge"] },
    { id: "coda", label: "Hero Tag (4)", filter: ["coda"] },
    { id: "full", label: "Full Study (20)", filter: ["theme", "bridge", "coda"] },
  ];

  // 8 eighth-note slots per 4/4 bar: 1 & 2 & | 3 & 4 &
  // Island strum accents land on 1, 2, & of 3, and 4 (D - D U - U D U).
  var RHYTHM_SLOTS = [
    { slot: 0, group: 0, count: "1", beat: "Down", accent: true },
    { slot: 1, group: 0, count: "&", beat: "Rest", accent: false },
    { slot: 2, group: 0, count: "2", beat: "Down", accent: true },
    { slot: 3, group: 0, count: "&", beat: "Up", accent: false },
    { slot: 4, group: 1, count: "3", beat: "Tie", accent: false },
    { slot: 5, group: 1, count: "&", beat: "Up", accent: true },
    { slot: 6, group: 1, count: "4", beat: "Down", accent: true },
    { slot: 7, group: 1, count: "&", beat: "Up", accent: false },
  ];

  var GROOVES = {
    island: {
      id: "island",
      label: "Island strum",
      // Classic uke D - D U - U D U mapped to Stradella bass + chord
      slots: ["B", "", "C", "C", "", "C", "B", "C"],
    },
    oompah: {
      id: "oompah",
      label: "Bouncy 4/4",
      slots: ["B", "", "C", "", "B", "", "C", ""],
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

    var rootName = spellInMajorKey(rootPc, t, barSpec.preferSharpRoot);
    var bassName = barSpec.bassRow === "cb" ? spellCounterbass(bassCol) : spellColumn(bassCol);
    var chordColName = spellColumn(chordCol);
    var slashNeeded = bassPc !== rootPc;
    var displayChord = rootName + barSpec.suffix + (slashNeeded ? "/" + bassName : "");
    var bassLabel = barSpec.bassRow === "cb" ? bassName + " (c.b. " + spellColumn(bassCol) + ")" : bassName;
    var chordButtonLabel = chordColName + barSpec.chordQual;
    var buttonIntervals = BUTTON_OFFSETS[barSpec.chordQual] || BUTTON_OFFSETS.M;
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

  // Key signature fifths for major keys.
  var MAJOR_KEY_FIFTHS = {
    0: 0, // C
    7: 1, // G
    2: 2, // D
    9: 3, // A
    4: 4, // E
    11: 5, // B
    6: 6, // F#
    1: -5, // Db
    8: -4, // Ab
    3: -3, // Eb
    10: -2, // Bb
    5: -1, // F
  };

  function pcToXmlPitch(pc, octave, useFlats) {
    var p = ((pc % 12) + 12) % 12;
    var pair = useFlats ? FLAT_XML[p] : SHARP_XML[p];
    var alterXml = pair[1] !== 0 ? "<alter>" + pair[1] + "</alter>" : "";
    return "<pitch><step>" + pair[0] + "</step>" + alterXml + "<octave>" + octave + "</octave></pitch>";
  }

  function stradellaBassOctave() {
    return 2;
  }

  function stradellaChordOctave(pc) {
    var p = ((pc % 12) + 12) % 12;
    return p >= 2 ? 3 : 4;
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

  // Generate a beat-validated MusicXML 4.0 left-hand island-strum Stradella drill (no copyrighted melody).
  // Upper staff: neutral island-strum rhythmic guide on chord root (2+1+2+1+1+1 = 8 divisions).
  // Lower staff: Stradella bass (< D3) and chord buttons (>= D3) in D - D U - U D U groove (8 divisions).
  function generatePracticeMusicXml(options) {
    var opts = options || {};
    var tonicPc = opts.tonicPc == null ? 7 : ((opts.tonicPc % 12) + 12) % 12;
    var sectionId = opts.sectionId || "theme";
    var bpm = Math.max(48, Math.min(160, Math.round(Number(opts.bpm) || 88)));
    var bars = resolveSection(sectionId, tonicPc);
    var fifths = MAJOR_KEY_FIFTHS[tonicPc];
    var useFlats = fifths < 0;
    var tonicName = spellInMajorKey(tonicPc, tonicPc);

    // 2 divisions per quarter note -> 8 divisions per 4/4 measure.
    var lines = [];
    lines.push('<?xml version="1.0" encoding="UTF-8"?>');
    lines.push('<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">');
    lines.push('<score-partwise version="4.0">');
    lines.push("  <work><work-title>" + xmlEscape("Crystal Gems Left-Hand Study (" + tonicName + " major)") + "</work-title></work>");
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
        lines.push("        <key><fifths>" + fifths + "</fifths><mode>major</mode></key>");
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

      if (b.bellows !== prevBellows) {
        prevBellows = b.bellows;
        lines.push('      <direction placement="above">');
        lines.push("        <direction-type><words>" + xmlEscape("Bellows: " + b.bellows) + "</words></direction-type>");
        lines.push("        <staff>1</staff>");
        lines.push("      </direction>");
      }

      // Upper staff (voice 1, staff 1): neutral island-strum guide (quarter=2, eighth=1, quarter=2, eighth=1, quarter=2 -> total 8).
      var guidePitch = pcToXmlPitch(b.rootPc, 4, useFlats);
      var rhPattern = [
        { dur: 2, type: "quarter", accent: true },
        { dur: 1, type: "eighth", accent: true },
        { dur: 2, type: "quarter", accent: false },
        { dur: 1, type: "eighth", accent: true },
        { dur: 2, type: "quarter", accent: true },
      ];
      rhPattern.forEach(function (item) {
        lines.push("      <note>");
        lines.push("        " + guidePitch);
        lines.push("        <duration>" + item.dur + "</duration>");
        lines.push("        <voice>1</voice>");
        lines.push("        <type>" + item.type + "</type>");
        lines.push("        <staff>1</staff>");
        if (item.accent) lines.push("        <notations><articulations><accent/></articulations></notations>");
        lines.push("      </note>");
      });

      lines.push("      <backup><duration>8</duration></backup>");

      // Lower staff (voice 5, staff 2): Stradella island groove:
      // Beat 1: B (quarter, dur 2) | Beat 2: C C (2 eighths, dur 1+1) | Beat 3: rest (eighth, 1) + C (eighth, 1) | Beat 4: B C (2 eighths, 1+1) = 8!
      var cWord = stradellaWord(b.chordRootPc, b.chordQual, useFlats);
      var bassPitch = pcToXmlPitch(b.bassPc, stradellaBassOctave(), useFlats);
      var chordPitch = pcToXmlPitch(b.chordRootPc, stradellaChordOctave(b.chordRootPc), useFlats);
      var lhEvents = [
        { kind: "B", dur: 2, type: "quarter", accent: true },
        { kind: "C", dur: 1, type: "eighth", accent: true, beam: "begin" },
        { kind: "C", dur: 1, type: "eighth", accent: false, beam: "end" },
        { kind: "R", dur: 1, type: "eighth", accent: false },
        { kind: "C", dur: 1, type: "eighth", accent: true },
        { kind: "B", dur: 1, type: "eighth", accent: true, beam: "begin" },
        { kind: "C", dur: 1, type: "eighth", accent: false, beam: "end" },
      ];
      var chordCueEmitted = false;
      lhEvents.forEach(function (ev) {
        if (ev.kind === "C" && !chordCueEmitted && cWord !== prevChordWord) {
          chordCueEmitted = true;
          prevChordWord = cWord;
          lines.push('      <direction placement="above">');
          lines.push("        <direction-type><words>" + xmlEscape(cWord) + "</words></direction-type>");
          lines.push("        <staff>2</staff>");
          lines.push("      </direction>");
        }
        lines.push("      <note>");
        if (ev.kind === "R") {
          lines.push("        <rest/>");
        } else {
          lines.push("        " + (ev.kind === "B" ? bassPitch : chordPitch));
        }
        lines.push("        <duration>" + ev.dur + "</duration>");
        lines.push("        <voice>5</voice>");
        lines.push("        <type>" + ev.type + "</type>");
        lines.push("        <staff>2</staff>");
        if (ev.beam) lines.push('        <beam number="1">' + ev.beam + "</beam>");
        if (ev.kind !== "R") {
          lines.push("        <notations><articulations>" + (ev.accent ? "<accent/>" : "") + "<staccato/></articulations></notations>");
        }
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
    spellInMajorKey: spellInMajorKey,
    resolveBar: resolveBar,
    resolveSection: resolveSection,
    stradellaColumns: stradellaColumns,
    generatePracticeMusicXml: generatePracticeMusicXml,
  };
});
