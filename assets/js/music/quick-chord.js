/* Instant chord lookup for /music/: type a chord or notes, immediately see both hands and hear it. */
(function () {
  "use strict";
  const input = document.getElementById("quick-chord-input");
  const hearBtn = document.getElementById("quick-chord-hear");
  const nameEl = document.getElementById("quick-chord-name");
  const descEl = document.getElementById("quick-chord-desc");
  const recipeEl = document.getElementById("quick-chord-recipe");
  const buttonsEl = document.getElementById("quick-chord-buttons");
  const noteEl = document.getElementById("quick-chord-note");
  const keyboardEl = document.getElementById("quick-chord-keyboard");
  const wbLink = document.getElementById("quick-chord-workbench");
  const section = document.getElementById("chord");
  if (!input || !nameEl || !keyboardEl || !window.WorkbenchModel || !window.BayanKeyboard) return;

  const M = window.Music;
  const Model = window.WorkbenchModel;
  const Classify = window.WorkbenchClassify;
  const Player = window.WorkbenchPlayer;
  const pretty = (s) =>
    String(s || "")
      .replace(/b/g, "♭")
      .replace(/#/g, "♯");
  const wbBase = wbLink ? wbLink.getAttribute("href").split("?")[0] : "/music/workbench/";

  let current = null;
  let currentVoices = [];

  // DNT-safe Umami instrumentation: one bayan-play on first sound, one bayan-session on exit.
  const playTracker = (function () {
    let started = false;
    let flushed = false;
    let notes = 0;
    let chords = 0;
    const isDnt = () => navigator.doNotTrack === "1" || window.doNotTrack === "1";
    const send = (name, payload) => {
      if (window.umami && typeof window.umami.track === "function") window.umami.track(name, payload);
    };
    const flush = () => {
      if (flushed || (!notes && !chords) || isDnt()) return;
      flushed = true;
      send("bayan-session", { source: "music-hub", notes, chords });
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") flush();
    });
    return {
      record(kind, value) {
        if (isDnt()) return;
        if (kind === "chord") chords += 1;
        else notes += 1;
        if (!started) {
          started = true;
          send("bayan-play", { source: "music-hub", kind, first: String(value || "") });
        }
      },
    };
  })();

  function parseInput(raw) {
    const str = (raw || "").trim();
    if (!str) return null;
    const hit = Classify.classify(str, {
      isChord: (t) => Boolean(Model.fromName(t)),
      parseRecipe: M.parseRecipeInput,
    });
    if (hit.type === "chords") return Model.fromName(hit.names[0]);
    if (hit.type === "notes") {
      const pcs = hit.tokens.map(M.parseNote).filter((n) => n >= 0);
      return pcs.length ? Model.fromNotes(pcs) : null;
    }
    if (hit.type === "note") {
      const pc = M.parseNote(hit.token);
      if (pc < 0) return null;
      // Bare single letter like "C" or "Am" — for instant lookup, a single note shows the major triad if uppercase or single note.
      return Model.fromName(hit.token + "M") || Model.fromNotes([pc]);
    }
    if (hit.type === "recipe") return Model.fromNotes(hit.notes);
    return Model.fromName(str);
  }

  function render(raw) {
    const model = parseInput(raw);
    if (!model) {
      current = null;
      currentVoices = [];
      nameEl.textContent = "Not recognized";
      descEl.textContent = "Try a chord like Am7, Cmaj7, Dm/F, or notes like C E G.";
      recipeEl.textContent = "None";
      buttonsEl.innerHTML = "";
      noteEl.textContent = "";
      keyboardEl.innerHTML = "";
      if (hearBtn) hearBtn.disabled = true;
      return;
    }
    current = model;
    currentVoices = Model.voices(model);
    if (hearBtn) hearBtn.disabled = false;

    nameEl.textContent = pretty(model.name);
    const chord = window.Tonal.Chord.get(model.name.split("/")[0]);
    const toneNames = currentVoices.map((v) => pretty(v.name)).join(", ");
    descEl.textContent = (chord.type ? pretty(chord.tonic) + " " + chord.type + " · " : "") + toneNames;

    if (wbLink) {
      wbLink.setAttribute("href", wbBase + "?chords=" + encodeURIComponent(model.name));
    }

    // Left hand (Stradella)
    const recipes = Model.recipes(model);
    const recipe = recipes.find((r) => r.exact) || recipes[0];
    buttonsEl.innerHTML = "";
    if (recipe) {
      const parts = [M.noteName(recipe.bass) + " bass", ...recipe.parts.map((p) => p.name)];
      if (recipeEl) {
        recipeEl.textContent = parts.join(" + ");
        recipeEl.hidden = true;
      }

      const makeBtn = (label, midis) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "music-quick-chord__pill";
        b.textContent = label;
        b.setAttribute("aria-label", "Hear " + label);
        b.addEventListener("click", () => {
          playTracker.record("chord", label);
          Player.play([midis], { roll: false });
        });
        return b;
      };
      const makePlus = () => {
        const s = document.createElement("span");
        s.className = "music-quick-chord__plus";
        s.setAttribute("aria-hidden", "true");
        s.textContent = "+";
        return s;
      };

      buttonsEl.appendChild(makeBtn(M.noteName(recipe.bass) + " bass", [36 + recipe.bass]));
      recipe.parts.forEach((p) => {
        buttonsEl.appendChild(makePlus());
        const offsets = (window.StradellaData && window.StradellaData.BUTTONS && window.StradellaData.BUTTONS[p.type]) || [0, 4, 7];
        const midis = offsets.map((o) => 48 + ((p.root + o) % 12)).sort((a, b) => a - b);
        buttonsEl.appendChild(makeBtn(p.name, midis));
      });

      const details = [];
      if (recipe.rh != null) details.push("Add " + M.noteName(recipe.rh) + " in the right hand.");
      if (recipe.exact) details.push("All chord tones, no extra notes.");
      if (recipe.missing && recipe.missing.length) details.push("Missing: " + recipe.missing.map(M.noteName).join(", ") + ".");
      if (recipe.extra && recipe.extra.length) details.push("Adds: " + recipe.extra.map(M.noteName).join(", ") + ".");
      noteEl.textContent = details.join(" ");
    } else {
      if (recipeEl) {
        recipeEl.textContent = "Play in the right hand";
        recipeEl.hidden = false;
      }
      noteEl.textContent = "No compact Stradella button combination for this set of notes.";
    }

    // Right hand (B-system bayan)
    const low = Math.max(0, currentVoices[0].midi - 1);
    const high = Math.min(127, Math.max(currentVoices[0].midi + 9, ...currentVoices.map((v) => v.midi + 1)));
    const rootVoice = currentVoices.find((v) => v.pc === model.root);
    window.BayanKeyboard.mount(keyboardEl, {
      low,
      high,
      selected: currentVoices.map((v) => v.midi),
      root: rootVoice ? rootVoice.midi : undefined,
      labels: Object.fromEntries(currentVoices.map((v) => [v.midi, pretty(v.name) + v.octave])),
    });
  }

  input.addEventListener("input", () => render(input.value));
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && currentVoices.length) {
      e.preventDefault();
      playTracker.record("chord", current ? current.name : input.value);
      Player.play([currentVoices.map((v) => v.midi)], { roll: true });
    }
  });

  if (hearBtn) {
    hearBtn.addEventListener("click", () => {
      if (!currentVoices.length) return;
      playTracker.record("chord", current ? current.name : input.value);
      Player.play([currentVoices.map((v) => v.midi)], { roll: true });
    });
  }

  section.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-chord]");
    if (chip) {
      input.value = chip.dataset.chord;
      render(input.value);
      return;
    }
    const key = e.target.closest(".bayan-key[data-midi]");
    if (key) {
      const midi = Number(key.dataset.midi);
      if (Number.isFinite(midi)) {
        playTracker.record("note", window.BayanKeyboard.label(midi));
        Player.play([[midi]], { roll: false });
      }
    }
  });

  render(input.value);
})();
