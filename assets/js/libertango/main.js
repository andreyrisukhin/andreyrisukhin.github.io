/* Interactive Libertango bayan study page: 3+3+2 groove trainer, Stradella button map, and MusicXML drill export. */
(function () {
  "use strict";

  var D = window.LibertangoData;
  var M = window.Music;
  if (!D || !M) return;

  var STORAGE_KEY = "music-libertango-v2";
  var DEFAULT_TONIC = 9; // A minor (original key)
  var DEFAULT_BPM = 120; // Official Piazzolla tempo
  var TEMPO_MILESTONES = [60, 80, 100, 120, 136];

  var state = {
    tonicPc: DEFAULT_TONIC,
    sectionId: "full", // Full A + B (24 bars)
    grooveId: "ostinato", // Intended 3+3+2 tango impulse
    bpm: DEFAULT_BPM,
    clickOn: false,
    fingeringOn: true,
    selectedBarIndex: 0,
  };

  var runtime = {
    playing: false,
    barIdx: 0,
    slotIdx: 0,
    loop: null,
    refreshTimer: null,
    accordion: null,
    accordionLoading: null,
    accordionFailed: false,
  };

  var el = {};

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      var saved = JSON.parse(raw);
      if (typeof saved.tonicPc === "number" && saved.tonicPc >= 0 && saved.tonicPc < 12) state.tonicPc = saved.tonicPc;
      if (
        typeof saved.sectionId === "string" &&
        D.SECTIONS.some(function (s) {
          return s.id === saved.sectionId;
        })
      ) {
        state.sectionId = saved.sectionId;
      }
      if (typeof saved.grooveId === "string" && D.GROOVES[saved.grooveId]) state.grooveId = saved.grooveId;
      if (typeof saved.bpm === "number" && saved.bpm >= 45 && saved.bpm <= 160) state.bpm = Math.round(saved.bpm);
      if (typeof saved.clickOn === "boolean") state.clickOn = saved.clickOn;
      if (typeof saved.fingeringOn === "boolean") state.fingeringOn = saved.fingeringOn;
    } catch (_) {
      /* ignore */
    }
  }

  function saveState() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          tonicPc: state.tonicPc,
          sectionId: state.sectionId,
          grooveId: state.grooveId,
          bpm: state.bpm,
          clickOn: state.clickOn,
          fingeringOn: state.fingeringOn,
        })
      );
    } catch (_) {
      /* ignore */
    }
  }

  function currentBars() {
    return D.resolveSection(state.sectionId, state.tonicPc);
  }

  function clampSelectedBar(bars) {
    if (state.selectedBarIndex >= bars.length) state.selectedBarIndex = 0;
    if (state.selectedBarIndex < 0) state.selectedBarIndex = 0;
  }

  // ── Audio via shared Tactus engine ──

  function ensureAudio() {
    var audio = window.Tactus && window.Tactus.audio;
    return audio.unlock ? audio.unlock() : audio.context();
  }

  function loadAccordion() {
    if (runtime.accordion) return Promise.resolve(runtime.accordion);
    if (runtime.accordionFailed) return Promise.resolve(null);
    if (runtime.accordionLoading) return runtime.accordionLoading;
    if (!window.Soundfont) {
      runtime.accordionFailed = true;
      return Promise.resolve(null);
    }
    var settled = false;
    var timeoutId = setTimeout(function () {
      if (settled) return;
      settled = true;
      runtime.accordionLoading = null;
    }, 12000);
    runtime.accordionLoading = window.Tactus.audio
      .soundfont("accordion")
      .then(function (inst) {
        clearTimeout(timeoutId);
        settled = true;
        runtime.accordion = inst;
        runtime.accordionLoading = null;
        // Seamlessly upgrade active background loop to sampled accordion buffers.
        if (runtime.playing && runtime.loop) runtime.loop.refresh(true);
        return inst;
      })
      .catch(function () {
        clearTimeout(timeoutId);
        settled = true;
        runtime.accordionFailed = true;
        runtime.accordionLoading = null;
        return null;
      });
    return runtime.accordionLoading;
  }

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function playReedFallback(midi, when, duration, gainVal) {
    var ctx = ensureAudio();
    var freq = midiToFreq(midi);
    var env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, when);
    env.gain.exponentialRampToValueAtTime(Math.max(gainVal, 0.0002), when + 0.008);
    env.gain.exponentialRampToValueAtTime(Math.max(gainVal * 0.7, 0.0002), when + duration * 0.8);
    env.gain.exponentialRampToValueAtTime(0.0001, when + duration + 0.04);

    var filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = Math.min(freq * 4.5, 2800);
    filter.Q.value = 0.7;

    env.connect(filter);
    filter.connect(window.Tactus.audio.output("synth"));

    var osc1 = ctx.createOscillator();
    osc1.type = "sawtooth";
    osc1.frequency.value = freq;
    var g1 = ctx.createGain();
    g1.gain.value = 0.45;
    osc1.connect(g1);
    g1.connect(env);

    var osc2 = ctx.createOscillator();
    osc2.type = "triangle";
    osc2.frequency.value = freq * 2;
    var g2 = ctx.createGain();
    g2.gain.value = 0.2;
    osc2.connect(g2);
    g2.connect(env);

    var stopAt = when + duration + 0.06;
    osc1.start(when);
    osc1.stop(stopAt);
    osc2.start(when);
    osc2.stop(stopAt);
  }

  function playAccordionNote(midi, when, duration, gainVal) {
    if (runtime.accordion) {
      try {
        runtime.accordion.play(midi, when, { duration: duration, gain: Math.min(1.6, gainVal * 8) });
        return;
      } catch (_) {
        /* fallback */
      }
    }
    playReedFallback(midi, when, duration, gainVal);
  }

  function playClick(when, isAccent, isDownbeat) {
    var ctx = ensureAudio();
    var osc = ctx.createOscillator();
    var env = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.value = isDownbeat ? 1320 : isAccent ? 990 : 620;
    var peak = isDownbeat ? 0.14 : isAccent ? 0.1 : 0.035;
    env.gain.setValueAtTime(0.0001, when);
    env.gain.exponentialRampToValueAtTime(peak, when + 0.003);
    env.gain.exponentialRampToValueAtTime(0.0001, when + 0.045);
    osc.connect(env);
    env.connect(window.Tactus.audio.output("synth"));
    osc.start(when);
    osc.stop(when + 0.055);
  }

  function bassMidi(pc) {
    // Keep Stradella bass in a resonant bayan register: E2 (40) .. Eb3 (51)
    var m = 36 + pc;
    if (m < 40) m += 12;
    return m;
  }

  function chordMidis(pcs) {
    // Keep Stradella chord buttons close-voiced in C4..B4 (MIDI 60..71) so inversions stay smooth.
    return pcs.map(function (pc) {
      return 60 + pc;
    });
  }

  function scheduleLibertangoSlot(_ctx, _dest, bar, slotIdx, when, eighthSec, helpers) {
    var slotMeta = D.RHYTHM_SLOTS[slotIdx];
    var groove = D.GROOVES[state.grooveId] || D.GROOVES.ostinato;
    var action = groove.slots[slotIdx] || "";
    var isAccent = slotMeta.accent;
    var isDownbeat = slotIdx === 0;
    var buffers = runtime.accordion && runtime.accordion.buffers ? runtime.accordion.buffers : null;

    if (state.clickOn || state.grooveId === "pulse") {
      helpers.playClick(when, isAccent, isDownbeat);
    }

    if (action.indexOf("B") !== -1) {
      var bDur = Math.min(eighthSec * (isAccent ? 0.74 : 0.44), 0.24);
      // Pronounced 3+3+2 tango impulse: strong downbeat & syncopated accents on 1, & of 2, 4.
      var bGain = isDownbeat ? 0.17 : isAccent ? 0.15 : 0.08;
      helpers.playNote(bassMidi(bar.bassPc), when, bDur, bGain, buffers);
      helpers.playNote(bassMidi(bar.bassPc) + 12, when, bDur * 0.9, bGain * 0.52, buffers);
    }

    if (action.indexOf("C") !== -1) {
      var cDur = Math.min(eighthSec * (isAccent ? 0.65 : 0.38), 0.2);
      var cGain = isAccent ? 0.095 : 0.055;
      chordMidis(bar.chordPcs).forEach(function (midi) {
        helpers.playNote(midi, when, cDur, cGain, buffers);
      });
    }
  }

  function ensureLoopPlayer() {
    if (runtime.loop) return runtime.loop;
    runtime.loop = window.Tactus.loopPlayer.create({
      getSpec: function () {
        var keyName = D.spellInMinorKey(state.tonicPc, state.tonicPc) + "m";
        return {
          bars: currentBars(),
          slotsPerBar: 8,
          bpm: state.bpm,
          scheduleSlot: scheduleLibertangoSlot,
          metadata: {
            title: "Libertango \u2014 " + keyName + " (" + state.bpm + " BPM)",
            artist: "Bayan Notebook",
            album: "Astor Piazzolla \u00B7 3+3+2 Study",
            artwork: "/assets/img/music/libertango-og.png",
          },
        };
      },
      onPosition: function (barIdx, slotIdx) {
        runtime.barIdx = barIdx;
        runtime.slotIdx = slotIdx;
        state.selectedBarIndex = barIdx;
        updateLiveHighlights(currentBars(), barIdx, slotIdx);
      },
      onStateChange: function (isPlaying) {
        runtime.playing = isPlaying;
        updateTransportUI();
        if (!isPlaying) {
          var bars = currentBars();
          clampSelectedBar(bars);
          updateLiveHighlights(bars, state.selectedBarIndex, -1);
        }
      },
    });
    return runtime.loop;
  }

  function refreshPlayback(preservePosition, debounceMs) {
    if (!runtime.playing || !runtime.loop) return;
    if (runtime.refreshTimer) {
      clearTimeout(runtime.refreshTimer);
      runtime.refreshTimer = null;
    }
    if (debounceMs > 0) {
      runtime.refreshTimer = setTimeout(function () {
        runtime.refreshTimer = null;
        if (runtime.playing && runtime.loop) runtime.loop.refresh(preservePosition);
      }, debounceMs);
    } else {
      runtime.loop.refresh(preservePosition);
    }
  }

  function auditionBar(bar) {
    var ctx = ensureAudio();
    if (!runtime.accordion && !runtime.accordionFailed) loadAccordion();
    var now = Math.max(ctx.currentTime || 0, 0) + 0.02;
    playAccordionNote(bassMidi(bar.bassPc), now, 0.3, 0.13);
    chordMidis(bar.chordPcs).forEach(function (midi) {
      playAccordionNote(midi, now + 0.08, 0.28, 0.075);
    });
  }

  function startPlayback() {
    if (runtime.playing) return;
    ensureAudio();
    if (!runtime.accordion && !runtime.accordionFailed) loadAccordion();

    var bars = currentBars();
    clampSelectedBar(bars);
    runtime.playing = true;
    runtime.barIdx = state.selectedBarIndex;
    runtime.slotIdx = 0;
    updateTransportUI();
    ensureLoopPlayer().start(runtime.barIdx, 0);
  }

  function stopPlayback() {
    if (runtime.refreshTimer) {
      clearTimeout(runtime.refreshTimer);
      runtime.refreshTimer = null;
    }
    runtime.playing = false;
    if (runtime.loop) runtime.loop.stop();
    updateTransportUI();
    var bars = currentBars();
    clampSelectedBar(bars);
    updateLiveHighlights(bars, state.selectedBarIndex, -1);
  }

  // ── Rendering ──

  function renderKeyBar() {
    if (!el.keyBar.children.length) {
      var html = "";
      for (var pc = 0; pc < 12; pc++) {
        var name = D.spellInMinorKey(pc, pc) + "m";
        var isDef = pc === DEFAULT_TONIC;
        html +=
          '<button type="button" class="music-key-btn' +
          (isDef ? " is-default" : "") +
          '" data-tonic="' +
          pc +
          '"' +
          (isDef ? ' data-default="true" title="Original key (A minor)"' : "") +
          ' aria-pressed="false">' +
          M.esc(name) +
          "</button>";
      }
      el.keyBar.innerHTML = html;
    }
    el.keyBar.querySelectorAll("[data-tonic]").forEach(function (btn) {
      var active = parseInt(btn.getAttribute("data-tonic"), 10) === state.tonicPc;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  function renderSectionButtons() {
    if (!el.sections.children.length) {
      var html = "";
      D.SECTIONS.forEach(function (sec) {
        html += '<button type="button" class="music-toggle-btn" data-section="' + sec.id + '" aria-pressed="false">' + M.esc(sec.label) + "</button>";
      });
      el.sections.innerHTML = html;
    }
    el.sections.querySelectorAll("[data-section]").forEach(function (btn) {
      var active = btn.getAttribute("data-section") === state.sectionId;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  function renderGrooveButtons() {
    if (!el.grooves.children.length) {
      var html = "";
      Object.keys(D.GROOVES).forEach(function (id) {
        var g = D.GROOVES[id];
        html += '<button type="button" class="music-toggle-btn" data-groove="' + id + '" aria-pressed="false">' + M.esc(g.label) + "</button>";
      });
      el.grooves.innerHTML = html;
    }
    el.grooves.querySelectorAll("[data-groove]").forEach(function (btn) {
      var active = btn.getAttribute("data-groove") === state.grooveId;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  function renderTempoMilestones() {
    if (!el.milestones.children.length) {
      var html = "";
      TEMPO_MILESTONES.forEach(function (bpm) {
        html += '<button type="button" class="lib-tempo-preset" data-bpm="' + bpm + '">' + bpm + "</button>";
      });
      el.milestones.innerHTML = html;
    }
    el.milestones.querySelectorAll("[data-bpm]").forEach(function (btn) {
      btn.classList.toggle("is-active", parseInt(btn.getAttribute("data-bpm"), 10) === state.bpm);
    });
  }

  function renderRhythmStrip() {
    var groove = D.GROOVES[state.grooveId] || D.GROOVES.ostinato;
    var html = "";
    D.RHYTHM_SLOTS.forEach(function (slot) {
      var role = groove.slots[slot.slot];
      var roleLabel = role === "B" ? "Bass" : role === "C" ? "Chord" : role === "BC" ? "B+C" : "Pulse";
      var cls = "lib-rhythm-cell" + (slot.accent ? " is-accent" : "") + (slot.slot === 3 || slot.slot === 6 ? " is-group-start" : "");
      html +=
        '<div class="' +
        cls +
        '" data-slot="' +
        slot.slot +
        '">' +
        '<span class="lib-rhythm-cell__count">' +
        slot.count +
        "</span>" +
        '<span class="lib-rhythm-cell__beat">' +
        slot.beat +
        "</span>" +
        '<span class="lib-rhythm-cell__role">' +
        roleLabel +
        "</span>" +
        "</div>";
    });
    el.rhythmStrip.innerHTML = html;
  }

  function renderProgressionGrid(bars) {
    var html = "";
    bars.forEach(function (b, idx) {
      var sel = idx === state.selectedBarIndex ? " is-selected" : "";
      html +=
        '<button type="button" class="lib-bar' +
        sel +
        '" data-bar-idx="' +
        idx +
        '">' +
        '<span class="lib-bar__top">' +
        '<span class="lib-bar__num">' +
        b.bar +
        "</span>" +
        '<span class="lib-bar__bellows">' +
        M.esc(b.bellows) +
        "</span>" +
        "</span>" +
        '<span class="lib-bar__chord">' +
        M.esc(b.displayChord) +
        "</span>" +
        '<span class="lib-bar__buttons">' +
        M.esc(
          state.fingeringOn
            ? b.bassName + " (" + b.bassFinger + ") + " + b.chordButtonLabel + " (" + b.chordFinger + ")"
            : b.bassName + " + " + b.chordButtonLabel
        ) +
        "</span>" +
        '<span class="lib-bar__roman">' +
        M.esc(b.roman) +
        "</span>" +
        "</button>";
    });
    el.grid.innerHTML = html;
  }

  function findNextDistinctBar(bars, barIdx) {
    if (!bars || bars.length < 2) return null;
    var curr = bars[barIdx];
    for (var step = 1; step < bars.length; step++) {
      var cand = bars[(barIdx + step) % bars.length];
      if (
        cand.bassColDelta !== curr.bassColDelta ||
        cand.bassRow !== curr.bassRow ||
        cand.chordColDelta !== curr.chordColDelta ||
        cand.chordQual !== curr.chordQual
      ) {
        return cand;
      }
    }
    return null;
  }

  function renderStradellaMap(activeBar, nextBar) {
    var cols = D.stradellaColumns(state.tonicPc);
    var rows = [
      { id: "cb", label: "Counterbass" },
      { id: "fund", label: "Bass" },
      { id: "M", label: "Major" },
      { id: "m", label: "Minor" },
      { id: "7", label: "Dom 7" },
      { id: "d7", label: "Dim 7" },
    ];

    var labelW = 92;
    var colW = 68;
    var rowH = 38;
    var padX = 10;
    var padY = 12;
    var totalW = labelW + cols.length * colW + padX * 2;
    var totalH = rows.length * rowH + padY * 2;

    var parts = [];
    parts.push(
      '<svg class="lib-stradella-svg" viewBox="0 0 ' +
        totalW +
        " " +
        totalH +
        '" role="img" aria-label="Stradella bass button map highlighting ' +
        M.esc(activeBar.bassLabel + " and " + activeBar.chordButtonLabel) +
        '">'
    );

    rows.forEach(function (row, rIdx) {
      var cy = padY + rIdx * rowH + rowH / 2;
      parts.push(
        '<text class="lib-stradella-row-label" x="' +
          (padX + labelW - 10) +
          '" y="' +
          (cy + 4) +
          '" text-anchor="end">' +
          M.esc(row.label) +
          "</text>"
      );

      cols.forEach(function (col, cIdx) {
        var cx = padX + labelW + cIdx * colW + colW / 2;
        var isBassHit = activeBar.bassColDelta === col.delta && activeBar.bassRow === row.id;
        var isChordHit = activeBar.chordColDelta === col.delta && activeBar.chordQual === row.id;
        var isNextBass = state.fingeringOn && nextBar && nextBar.bassColDelta === col.delta && nextBar.bassRow === row.id;
        var isNextChord = state.fingeringOn && nextBar && nextBar.chordColDelta === col.delta && nextBar.chordQual === row.id;
        var isTonicHome = col.isTonic && row.id === "fund";
        var btnText = row.id === "cb" ? col.cbName : row.id === "fund" ? col.fundName : col.fundName + row.id;

        var cls = "lib-btn";
        if (isBassHit) cls += " is-bass";
        else if (isChordHit) cls += " is-chord";
        else if (isNextBass || isNextChord) cls += " is-next";
        else if (isTonicHome) cls += " is-tonic";

        parts.push('<g class="' + cls + '">');
        parts.push('<rect x="' + (cx - 28) + '" y="' + (cy - 14) + '" width="56" height="28" />');
        if (isTonicHome && !isBassHit && !isNextBass) {
          parts.push('<circle class="lib-btn__dimple" cx="' + (cx + 21) + '" cy="' + (cy - 8) + '" r="2.2" />');
        }
        var labelX = state.fingeringOn && (isBassHit || isChordHit || isNextBass || isNextChord) ? cx - 6 : cx;
        parts.push('<text x="' + labelX + '" y="' + (cy + 4) + '" text-anchor="middle">' + M.esc(btnText) + "</text>");
        if (state.fingeringOn && (isBassHit || isChordHit)) {
          var fNum = isBassHit ? activeBar.bassFinger : activeBar.chordFinger;
          parts.push('<rect class="lib-btn__finger-bg" x="' + (cx + 12) + '" y="' + (cy - 11) + '" width="13" height="14" />');
          parts.push('<text class="lib-btn__finger-text" x="' + (cx + 18.5) + '" y="' + (cy - 0.5) + '" text-anchor="middle">' + fNum + "</text>");
        } else if (state.fingeringOn && (isNextBass || isNextChord)) {
          var nfNum = isNextBass ? nextBar.bassFinger : nextBar.chordFinger;
          parts.push('<text class="lib-btn__next-finger" x="' + (cx + 19) + '" y="' + (cy - 1) + '" text-anchor="middle">' + nfNum + "</text>");
        }
        parts.push("</g>");
      });
    });

    parts.push("</svg>");
    el.stradellaMap.innerHTML = parts.join("");

    var bassSpec = state.fingeringOn ? activeBar.bassLabel + " [f." + activeBar.bassFinger + "]" : activeBar.bassLabel;
    var chordSpec = state.fingeringOn ? activeBar.chordButtonLabel + " [f." + activeBar.chordFinger + "]" : activeBar.chordButtonLabel;
    el.activeDetail.innerHTML =
      "<strong>Bar " +
      activeBar.bar +
      " \u2014 " +
      M.esc(activeBar.displayChord) +
      "</strong> (" +
      M.esc(activeBar.roman) +
      "): Bass <code>" +
      M.esc(bassSpec) +
      "</code> + Chord <code>" +
      M.esc(chordSpec) +
      "</code> \u00B7 Bellows: " +
      M.esc(activeBar.bellows) +
      ". " +
      M.esc(activeBar.tip);

    if (el.transitionDetail) {
      if (state.fingeringOn && nextBar) {
        el.transitionDetail.hidden = false;
        el.transitionDetail.innerHTML =
          "<strong>Next move \u2192 Bar " +
          nextBar.bar +
          " (" +
          M.esc(nextBar.displayChord) +
          "):</strong> " +
          M.esc(D.describeTransition(activeBar, nextBar));
      } else {
        el.transitionDetail.hidden = true;
        el.transitionDetail.textContent = "";
      }
    }
    if (el.legendNext) {
      el.legendNext.hidden = !state.fingeringOn;
    }
  }

  function updateLiveHighlights(bars, barIdx, slotIdx) {
    var activeBar = bars[barIdx] || bars[0];
    var nextBar = findNextDistinctBar(bars, barIdx);
    var barBtns = el.grid.querySelectorAll(".lib-bar");
    barBtns.forEach(function (btn, idx) {
      btn.classList.toggle("is-selected", idx === barIdx);
      btn.classList.toggle("is-playing", runtime.playing && idx === barIdx);
    });

    var cells = el.rhythmStrip.querySelectorAll(".lib-rhythm-cell");
    cells.forEach(function (cell) {
      var s = parseInt(cell.getAttribute("data-slot"), 10);
      cell.classList.toggle("is-current", runtime.playing && s === slotIdx);
    });

    if (activeBar) renderStradellaMap(activeBar, nextBar);
  }

  function updateTransportUI(loading) {
    if (loading) {
      el.playBtn.textContent = "\u2026 Loading";
      el.playBtn.disabled = true;
      el.playBtn.setAttribute("aria-pressed", "false");
    } else if (runtime.playing) {
      el.playBtn.textContent = "\u25A0 Stop";
      el.playBtn.disabled = false;
      el.playBtn.setAttribute("aria-pressed", "true");
    } else {
      el.playBtn.textContent = "\u25B6 Play";
      el.playBtn.disabled = false;
      el.playBtn.setAttribute("aria-pressed", "false");
    }
    el.clickBtn.classList.toggle("is-active", state.clickOn);
    el.clickBtn.setAttribute("aria-pressed", state.clickOn ? "true" : "false");
    if (el.fingeringBtn) {
      el.fingeringBtn.classList.toggle("is-active", state.fingeringOn);
      el.fingeringBtn.setAttribute("aria-pressed", state.fingeringOn ? "true" : "false");
    }
    el.bpmSlider.value = String(state.bpm);
    el.bpmNumber.value = String(state.bpm);
    renderTempoMilestones();
  }

  function updateWorkbenchLink() {
    if (!el.workbenchLink) return;
    var base = el.workbenchLink.getAttribute("data-base-url") || "/music/workbench/";
    var keyIdx = state.tonicPc === 2 ? "1" : "0";
    var url = base + "?workspace=setlist&chart=libertango&chartkey=" + keyIdx;
    if (state.sectionId === "a1" || state.sectionId === "a2" || state.sectionId === "b") {
      url += "&section=" + state.sectionId;
    }
    el.workbenchLink.setAttribute("href", url);
  }

  function renderAll() {
    var bars = currentBars();
    clampSelectedBar(bars);
    renderKeyBar();
    renderSectionButtons();
    renderGrooveButtons();
    renderRhythmStrip();
    renderProgressionGrid(bars);
    updateTransportUI();
    updateWorkbenchLink();
    updateLiveHighlights(bars, state.selectedBarIndex, runtime.playing ? runtime.slotIdx : -1);
  }

  function setBpm(next, debounceMs) {
    var clamped = Math.max(45, Math.min(160, Math.round(Number(next) || DEFAULT_BPM)));
    state.bpm = clamped;
    saveState();
    updateTransportUI();
    refreshPlayback(true, debounceMs || 0);
  }

  function downloadDrillXml() {
    var xml = D.generatePracticeMusicXml({
      tonicPc: state.tonicPc,
      sectionId: state.sectionId,
      bpm: state.bpm,
    });
    var keySlug = D.spellInMinorKey(state.tonicPc, state.tonicPc).toLowerCase().replace("\u266F", "s").replace("\u266D", "b");
    var fileName = "libertango-lh-study-" + keySlug + "m-" + state.sectionId + ".musicxml";
    var blob = new Blob([xml], { type: "application/vnd.recordare.musicxml+xml;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
    if (el.status) {
      el.status.textContent = "Downloaded " + fileName + ". Open it in /music/sheet/open/ to practice with scrolling notation.";
    }
  }

  function bindEvents() {
    el.keyBar.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-tonic]");
      if (!btn) return;
      state.tonicPc = parseInt(btn.getAttribute("data-tonic"), 10);
      saveState();
      renderAll();
      refreshPlayback(true, 0);
    });

    el.sections.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-section]");
      if (!btn) return;
      state.sectionId = btn.getAttribute("data-section");
      state.selectedBarIndex = 0;
      runtime.barIdx = 0;
      runtime.slotIdx = 0;
      saveState();
      renderAll();
      refreshPlayback(false, 0);
    });

    el.grooves.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-groove]");
      if (!btn) return;
      state.grooveId = btn.getAttribute("data-groove");
      saveState();
      renderGrooveButtons();
      renderRhythmStrip();
      updateLiveHighlights(currentBars(), state.selectedBarIndex, runtime.playing ? runtime.slotIdx : -1);
      refreshPlayback(true, 0);
    });

    el.playBtn.addEventListener("click", function () {
      if (runtime.playing) stopPlayback();
      else startPlayback();
    });

    el.clickBtn.addEventListener("click", function () {
      state.clickOn = !state.clickOn;
      saveState();
      updateTransportUI();
      refreshPlayback(true, 0);
    });

    if (el.fingeringBtn) {
      el.fingeringBtn.addEventListener("click", function () {
        state.fingeringOn = !state.fingeringOn;
        saveState();
        renderAll();
      });
    }

    el.bpmSlider.addEventListener("input", function () {
      setBpm(el.bpmSlider.value, 140);
    });

    el.bpmNumber.addEventListener("change", function () {
      setBpm(el.bpmNumber.value, 0);
    });

    el.milestones.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-bpm]");
      if (!btn) return;
      setBpm(parseInt(btn.getAttribute("data-bpm"), 10), 0);
    });

    el.grid.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-bar-idx]");
      if (!btn) return;
      var idx = parseInt(btn.getAttribute("data-bar-idx"), 10);
      var bars = currentBars();
      if (!bars[idx]) return;
      state.selectedBarIndex = idx;
      if (runtime.playing && runtime.loop) {
        runtime.barIdx = idx;
        runtime.slotIdx = 0;
        runtime.loop.seekToBar(idx);
      } else {
        updateLiveHighlights(bars, idx, -1);
        auditionBar(bars[idx]);
      }
    });

    el.downloadXml.addEventListener("click", downloadDrillXml);

    document.addEventListener("keydown", function (e) {
      if (e.code !== "Space") return;
      var tag = e.target && e.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "BUTTON" || tag === "A") return;
      e.preventDefault();
      if (runtime.playing || runtime.pendingStart) stopPlayback();
      else startPlayback();
    });
  }

  function init() {
    var rootEl = document.getElementById("libertango-study");
    if (!rootEl) return;
    el.root = rootEl;
    el.keyBar = document.getElementById("lib-key-bar");
    el.sections = document.getElementById("lib-sections");
    el.grooves = document.getElementById("lib-grooves");
    el.playBtn = document.getElementById("lib-play");
    el.clickBtn = document.getElementById("lib-click");
    el.fingeringBtn = document.getElementById("lib-fingering");
    el.bpmSlider = document.getElementById("lib-bpm-slider");
    el.bpmNumber = document.getElementById("lib-bpm-number");
    el.milestones = document.getElementById("lib-tempo-milestones");
    el.rhythmStrip = document.getElementById("lib-rhythm-strip");
    el.grid = document.getElementById("lib-grid");
    el.stradellaMap = document.getElementById("lib-stradella-map");
    el.activeDetail = document.getElementById("lib-active-detail");
    el.transitionDetail = document.getElementById("lib-transition-detail");
    el.legendNext = document.getElementById("lib-legend-next");
    el.downloadXml = document.getElementById("lib-download-xml");
    el.workbenchLink = document.getElementById("lib-workbench-link");
    el.status = document.getElementById("lib-status");

    loadState();
    bindEvents();
    renderAll();

    window.LibertangoStudy = {
      state: state,
      start: startPlayback,
      stop: stopPlayback,
      setBpm: setBpm,
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
