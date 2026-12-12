/* Libertango bayan study: harmonic form, Stradella geometry, 4-3 bass fingering, and MusicXML left-hand drill generator. */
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

  var MINOR_PREFERS_FLATS = { 0: true, 2: true, 3: true, 5: true, 7: true, 8: true, 10: true };
  function spellInMinorKey(pc, tonicPc, preferSharp) {
    var p = ((pc % 12) + 12) % 12;
    if (preferSharp === true) return SHARP_NAMES[p];
    if (preferSharp === false) return FLAT_NAMES[p];
    return MINOR_PREFERS_FLATS[((tonicPc % 12) + 12) % 12] ? FLAT_NAMES[p] : SHARP_NAMES[p];
  }

  var BUTTON_OFFSETS = {
    M: [0, 4, 7],
    m: [0, 3, 7],
    7: [0, 4, 10],
    d7: [0, 3, 9],
  };

  var WINDOW_MIN = -5;
  var WINDOW_MAX = 2;

  // Standard 4-3 Stradella fingering (2 = index, 3 = middle, 4 = ring, 5 = pinky).
  // 24-bar harmonic structure of Libertango in semitone/fifths offsets from tonic minor.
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
      bassFinger: 4,
      chordFinger: 3,
      bellows: "Open",
      tip: "Lock the 3+3+2 pulse on tonic bass (4) and minor chord (3).",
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
      bassFinger: 4,
      chordFinger: 3,
      bellows: "Open",
      tip: "Keep 4 planted on the tonic bass; poise index (2) two columns up for bar 3.",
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
      bassFinger: 4,
      chordFinger: 2,
      bellows: "Close",
      tip: "Anchor 4 on the tonic bass pedal while reaching 2 two columns up to the dominant-7 button.",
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
      bassFinger: 4,
      chordFinger: 2,
      bellows: "Close",
      tip: "Accent the raised 4th tension with the bellows; prepare to swap tonic bass to 2 for bar 5.",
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
      bassFinger: 2,
      chordFinger: 3,
      bellows: "Open",
      tip: "Index (2) takes the tonic bass pedal while middle (3) drops one column down to iv minor without crossing.",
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
      bassFinger: 2,
      chordFinger: 3,
      bellows: "Open",
      tip: "Two adjacent columns keep the hand compact; roll back to 4+3 on tonic in bar 7.",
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
      bassFinger: 4,
      chordFinger: 3,
      bellows: "Close",
      tip: "Return cleanly to the 4+3 home grip; set up the descending bass line in bar 9.",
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
      bassFinger: 4,
      chordFinger: 3,
      bellows: "Close",
      tip: "Finish the pedal phrase; drop 4 two columns down on bar 9 while 2 takes the tonic minor chord.",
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
      bassFinger: 4,
      chordFinger: 2,
      bellows: "Open",
      tip: "Same 4+2 hand shape as bars 3\u20134, shifted two columns down: 4 on \u266D7 bass, 2 on tonic minor chord.",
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
      bassFinger: 4,
      chordFinger: 2,
      bellows: "Open",
      tip: "Feel 4 ready to step one column up and inward to the counterbass row in bar 11.",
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
      bassFinger: 4,
      chordFinger: 2,
      bellows: "Close",
      tip: "Ring (4) steps inward onto the iv counterbass while index (2) slides outward onto the tonic d7 button.",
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
      bassFinger: 4,
      chordFinger: 2,
      bellows: "Close",
      tip: "Symmetrical tonic d7 matches \u266Fvi\u00B07 with zero jump; prepare pinky (5) to drop down to \u266D6 bass.",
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
      bassFinger: 5,
      chordFinger: 2,
      bellows: "Open",
      tip: "Pinky (5) reaches down to \u266D6 bass while index (2) drops one column to iv d7 (alt: 4 on \u266D6 + 2 on iv minor).",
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
      bassFinger: 5,
      chordFinger: 2,
      bellows: "Open",
      tip: "Release beat 4 & lightly so the whole hand leaps cleanly up to the dominant column on bar 15.",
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
      bassFinger: 4,
      chordFinger: 2,
      bellows: "Close",
      tip: "Land squarely on the dominant column with standard 4+2 dom7 grip (4 on V bass, 2 on V7).",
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
      bassFinger: 4,
      chordFinger: 2,
      bellows: "Close",
      tip: "Build intensity; one single column slide down returns 4+3 to tonic in bar 1.",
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
      bassFinger: 4,
      chordFinger: 3,
      bellows: "Open",
      tip: "Standard 4+3 grip two columns below tonic; optional V-column d7 button adds the 6th.",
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
      bassFinger: 4,
      chordFinger: 2,
      bellows: "Open",
      tip: "Shift two columns up to tonic with 4+2 dom7 grip to pull cleanly into iv minor.",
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
      bassFinger: 4,
      chordFinger: 3,
      bellows: "Close",
      tip: "Slide one column down to iv minor with a relaxed 4+3 grip.",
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
      bassFinger: 4,
      chordFinger: 3,
      bellows: "Close",
      tip: "Hold steady through bar 20 before shifting down three columns to \u266D6 in bar 21.",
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
      bassFinger: 4,
      chordFinger: 3,
      bellows: "Open",
      tip: "Same 4+3 grip shifted down to \u266D6; keep the wrist loose on the slide.",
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
      bassFinger: 4,
      chordFinger: 2,
      bellows: "Open",
      tip: "Slide two columns up into 4+2 dom7 resolving cleanly down one column to III.",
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
      bassFinger: 4,
      chordFinger: 3,
      bellows: "Close",
      tip: "Drop one column down to III major (4+3), then spot the dominant column early for bar 24.",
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
      bassFinger: 4,
      chordFinger: 2,
      bellows: "Close",
      tip: "Strong 4+2 dominant turnaround; slide one column down into bar 1.",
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
      bassFinger: barSpec.bassFinger,
      chordRootPc: chordRootPc,
      chordCol: chordCol,
      chordColDelta: barSpec.chordColDelta,
      chordQual: barSpec.chordQual,
      chordFinger: barSpec.chordFinger,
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

  function colStepsText(diff) {
    var abs = Math.abs(diff);
    if (abs === 0) return "same column";
    var dir = diff > 0 ? "up" : "down";
    return abs + (abs === 1 ? " col " : " cols ") + dir;
  }

  // Describe the ergonomic Stradella finger transition from currBar to nextBar in any key.
  function describeTransition(currBar, nextBar) {
    if (!currBar || !nextBar) return "";
    var sameBass = currBar.bassColDelta === nextBar.bassColDelta && currBar.bassRow === nextBar.bassRow;
    var sameChord = currBar.chordColDelta === nextBar.chordColDelta && currBar.chordQual === nextBar.chordQual;
    if (sameBass && sameChord) {
      return (
        "Hold " +
        currBar.bassFinger +
        " on " +
        currBar.bassName +
        " + " +
        currBar.chordFinger +
        " on " +
        currBar.chordButtonLabel +
        " through bar " +
        nextBar.bar +
        "."
      );
    }

    var bassDiff = nextBar.bassColDelta - currBar.bassColDelta;
    var chordDiff = nextBar.chordColDelta - currBar.chordColDelta;

    // Pedal bass stays on the exact same button (A1 bars 1-8).
    if (sameBass) {
      if (currBar.bassFinger === nextBar.bassFinger) {
        return (
          "Keep " +
          currBar.bassFinger +
          " planted on " +
          currBar.bassName +
          " bass; move finger " +
          nextBar.chordFinger +
          " (" +
          colStepsText(chordDiff) +
          ") to " +
          nextBar.chordButtonLabel +
          "."
        );
      }
      return (
        "Swap " +
        currBar.bassName +
        " bass " +
        currBar.bassFinger +
        " \u2192 " +
        nextBar.bassFinger +
        " and place finger " +
        nextBar.chordFinger +
        " on " +
        nextBar.chordButtonLabel +
        " (" +
        colStepsText(chordDiff) +
        ", no finger crossing)."
      );
    }

    // Chord button stays identical while bass moves (e.g. bar 8 Am -> bar 9 Am7/G).
    if (sameChord) {
      return (
        "Drop finger " +
        nextBar.bassFinger +
        " (" +
        colStepsText(bassDiff) +
        ") to " +
        nextBar.bassName +
        " bass while finger " +
        nextBar.chordFinger +
        " takes " +
        nextBar.chordButtonLabel +
        " (same 4\u20132 shape as bar 3)."
      );
    }

    // Counterbass entry (e.g. bar 10 Am7/G -> bar 11 F#dim7).
    if (nextBar.bassRow === "cb" && currBar.chordColDelta === nextBar.chordColDelta) {
      return (
        "Step finger " +
        nextBar.bassFinger +
        " (" +
        colStepsText(bassDiff) +
        ") inward to " +
        nextBar.bassLabel +
        "; slide finger " +
        nextBar.chordFinger +
        " outward from " +
        currBar.chordButtonLabel +
        " to " +
        nextBar.chordButtonLabel +
        " in the same column."
      );
    }

    // Big leap (>= 4 columns, e.g. bar 14 Fdim7 -> bar 15 E7 or bar 23 C -> bar 24 E7).
    if (Math.abs(bassDiff) >= 4) {
      return (
        "Release beat 4 & early and shift the whole hand " +
        colStepsText(bassDiff) +
        " to " +
        nextBar.bassName +
        " (" +
        nextBar.bassFinger +
        ") + " +
        nextBar.chordButtonLabel +
        " (" +
        nextBar.chordFinger +
        ")."
      );
    }

    // Stretched drop into bar 13 (Fdim7: pinky 5 on b6 bass + index 2 on iv d7).
    if (nextBar.bassFinger === 5) {
      return (
        "Reach pinky (5) " +
        colStepsText(bassDiff) +
        " to " +
        nextBar.bassName +
        " bass and drop index (2) " +
        colStepsText(chordDiff) +
        " to " +
        nextBar.chordButtonLabel +
        "."
      );
    }

    // General smooth column slide.
    return (
      "Slide " +
      colStepsText(bassDiff) +
      ": " +
      nextBar.bassFinger +
      " onto " +
      nextBar.bassLabel +
      ", " +
      nextBar.chordFinger +
      " onto " +
      nextBar.chordButtonLabel +
      "."
    );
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

  var MINOR_KEY_FIFTHS = {
    9: 0,
    4: 1,
    11: 2,
    6: 3,
    1: 4,
    8: 5,
    3: -6,
    10: -5,
    5: -4,
    0: -3,
    7: -2,
    2: -1,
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

  function generatePracticeMusicXml(options) {
    var opts = options || {};
    var tonicPc = opts.tonicPc == null ? 9 : ((opts.tonicPc % 12) + 12) % 12;
    var sectionId = opts.sectionId || "a";
    var bpm = Math.max(40, Math.min(180, Math.round(Number(opts.bpm) || 84)));
    var bars = resolveSection(sectionId, tonicPc);
    var fifths = MINOR_KEY_FIFTHS[tonicPc];
    var useFlats = fifths < 0;
    var tonicName = spellInMinorKey(tonicPc, tonicPc);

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

      if (b.bellows !== prevBellows) {
        prevBellows = b.bellows;
        lines.push('      <direction placement="above">');
        lines.push("        <direction-type><words>" + xmlEscape("Bellows: " + b.bellows) + "</words></direction-type>");
        lines.push("        <staff>1</staff>");
        lines.push("      </direction>");
      }

      var guidePitch = pcToXmlPitch(b.chordRootPc, 4, useFlats);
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
    describeTransition: describeTransition,
    stradellaColumns: stradellaColumns,
    generatePracticeMusicXml: generatePracticeMusicXml,
  };
});
