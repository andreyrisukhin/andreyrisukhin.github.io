(function () {
  const sheetPage = document.querySelector(".sheet-music-page");
  const container = document.getElementById("osmd-container");
  const status = document.getElementById("osmd-status");

  if (!sheetPage || !container || !status) return;

  const url = sheetPage.dataset.musicxmlUrl;
  const localFile = sheetPage.dataset.localFile === "true";
  // Stradella scores write left-hand chord-button cues as <words> above the bass
  // staff; keep those visible while keeping lead-sheet <harmony> symbols hidden.
  const keepStaticChordWords = () => localFile || sheetPage.dataset.playbackStradella === "true";
  const scoreHeading = !localFile && sheetPage.dataset.scoreHeading !== "false";
  const lyricsBtn = document.getElementById("osmd-lyrics-toggle");
  const LYRICS_STORAGE_KEY = "sheet-lyrics:" + location.pathname;
  let lyricsHidden = false;
  if (!localFile) {
    try {
      lyricsHidden = localStorage.getItem(LYRICS_STORAGE_KEY) === "0";
    } catch (_) {}
  }

  if (!window.opensheetmusicdisplay) {
    status.textContent = "The notation renderer failed to load. Reload this page to try again.";
    return;
  }

  if (!url && !localFile) {
    status.textContent = "Missing MusicXML URL.";
    return;
  }

  const createOsmd = (target = container) => {
    const instance = new opensheetmusicdisplay.OpenSheetMusicDisplay(target, {
      backend: "svg",
      drawTitle: scoreHeading,
      drawComposer: scoreHeading,
      drawSubtitle: scoreHeading,
      drawPartNames: scoreHeading,
      drawPartAbbreviations: scoreHeading,
      drawChordSymbols: localFile,
      drawLyrics: !lyricsHidden,
      defaultFontFamily: "Nunito Sans",
      autoResize: false,
      // The site's light-theme accent: the score paper stays light in both themes.
      // Callers scroll the cursor themselves.
      cursorsOptions: [{ type: 0, color: "#80533F", alpha: 0.35, follow: false }],
    });
    // OSMD reads RenderChordSymbols and RenderLyrics while building the graphic sheet during load().
    if (instance.EngravingRules) {
      instance.EngravingRules.RenderChordSymbols = localFile;
      instance.EngravingRules.RenderLyrics = !lyricsHidden;
    }
    return instance;
  };

  let osmd = localFile ? null : createOsmd();

  const mobileQ = window.matchMedia("(max-width: 768px)");

  // OSMD's default page margins are 5 units on each side; on a phone that
  // is about a fifth of the staff width, so narrow screens trim them.
  const applyPageMargins = () => {
    const rules = osmd.EngravingRules;
    if (!rules) return;
    const margin = mobileQ.matches ? 1.5 : 5;
    rules.PageLeftMargin = margin;
    rules.PageRightMargin = margin;
  };

  const renderPreservingScroll = () => {
    if (!osmd?.Sheet) return;
    applyPageMargins();
    const y = window.scrollY;
    container.dispatchEvent(new CustomEvent("sheet-before-render"));
    osmd.render();
    if (window.scrollY !== y) {
      window.scrollTo({ top: y, behavior: "instant" in window ? "instant" : "auto" });
    }
    if (!keepStaticChordWords()) watchAndHide();
    // bin/site-kpi.mjs reads this as the page's ready time.
    if (!performance.getEntriesByName("site:ready").length) performance.mark("site:ready");
    container.dispatchEvent(new CustomEvent("sheet-render"));
  };

  const fitZoom = () => (mobileQ.matches ? 0.8 : 1.0);
  let userZoomed = false;
  let zoom = fitZoom();
  const zoomLevel = document.getElementById("osmd-zoom-reset");
  // The zoom level is relative to the fit for this screen, so "100%" always
  // means the default size.
  const showZoom = () => {
    const percent = Math.round((zoom / fitZoom()) * 100) + "%";
    zoomLevel.textContent = percent;
    zoomLevel.setAttribute("aria-label", "Zoom " + percent + ", reset");
  };
  const applyZoom = () => {
    showZoom();
    if (!osmd?.Sheet) return;
    osmd.Zoom = zoom;
    renderPreservingScroll();
  };
  mobileQ.addEventListener("change", () => {
    if (userZoomed) return;
    zoom = fitZoom();
    applyZoom();
  });

  let lastWidth = container.clientWidth;
  let resizeTimer = null;
  const onWidthChange = () => {
    const w = container.clientWidth;
    if (Math.abs(w - lastWidth) < 4) return;
    lastWidth = w;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(renderPreservingScroll, 120);
  };
  if (typeof ResizeObserver !== "undefined") {
    new ResizeObserver(onWidthChange).observe(container);
  } else {
    window.addEventListener("resize", onWidthChange, { passive: true });
  }

  const looksLikeChord = (s) => {
    if (window.ChordName && window.ChordName.looksValid) return window.ChordName.looksValid(s);
    return false;
  };

  const hideStaticChordText = () => {
    const svg = container.querySelector("svg");
    if (!svg) return;
    for (const t of svg.querySelectorAll("g.vf-text > text, text.vf-chord, text")) {
      const s = (t.textContent || "").trim();
      // Some arrangements write chord cues as lowercase words ("am", "c").
      const capitalized = /^[a-g]/.test(s) ? s[0].toUpperCase() + s.slice(1) : s;
      if (!s || !(looksLikeChord(s) || looksLikeChord(capitalized))) continue;
      // Rehearsal marks ("A", "B") parse as chord names; OSMD draws them bold
      // and chord symbols in regular weight.
      if (t.getAttribute("font-weight") === "bold") continue;
      const wrap = t.closest("g.vf-text") || t;
      if (wrap.classList.contains("lyrics") || wrap.hasAttribute("data-test-injected")) continue;
      wrap.setAttribute("data-hidden-chord-text", s);
      wrap.style.display = "none";
    }
  };

  let chordHideObs = null;
  const watchAndHide = () => {
    if (chordHideObs) chordHideObs.disconnect();
    hideStaticChordText();
    chordHideObs = new MutationObserver(hideStaticChordText);
    chordHideObs.observe(container, { childList: true, subtree: true });
  };

  const syncLyricsButton = (doc) => {
    if (!lyricsBtn) return;
    const hasLyrics = Boolean(doc && doc.querySelector("lyric"));
    lyricsBtn.hidden = !hasLyrics;
    lyricsBtn.setAttribute("data-pressed", lyricsHidden ? "true" : "false");
    lyricsBtn.setAttribute("aria-pressed", String(lyricsHidden));
    lyricsBtn.classList.toggle("is-pressed", lyricsHidden);
    lyricsBtn.title = lyricsHidden ? "Show lyrics" : "Hide lyrics";
  };

  function showScore() {
    if (osmd.EngravingRules) {
      osmd.EngravingRules.RenderChordSymbols = localFile;
      osmd.EngravingRules.RenderLyrics = !lyricsHidden;
    }
    syncLyricsButton(window.__sheetMusic?.xml);
    osmd.Zoom = zoom;
    renderPreservingScroll();
    lastWidth = container.clientWidth;
    window.__sheetMusic.register(osmd, container, { rerender: renderPreservingScroll });
  }

  if (localFile) {
    const input = document.getElementById("sheet-file");
    const close = document.getElementById("sheet-file-clear");
    const toolbar = sheetPage.querySelector(".sheet-music-controls");
    const controls = toolbar.querySelectorAll("button");
    const scoreHelp = sheetPage.querySelector(".practice-score-help");
    const bridge = window.__sheetMusic;
    const heading = sheetPage.closest("article")?.querySelector("h1");
    const originalHeading = heading?.textContent;
    const replaceButton = sheetPage.querySelector("[data-sheet-replace]");
    replaceButton.addEventListener("click", () => input.click());
    let generation = 0;
    const setControls = (enabled) => {
      sheetPage.querySelector(".sheet-view-options").hidden = !enabled;
      controls.forEach((button) => {
        button.disabled = !enabled;
      });
      toolbar.hidden = !enabled;
      scoreHelp.hidden = !enabled;
    };
    function clearScore() {
      generation++;
      window.WorkbenchPlayer?.stop();
      const dialog = document.getElementById("sheet-inspector");
      if (dialog.open) dialog.close();
      if (sheetPage.classList.contains("sheet-music-page--focus")) document.getElementById("osmd-focus-toggle").click();
      clearTimeout(resizeTimer);
      osmd = null;
      bridge.osmd = bridge.xml = null;
      bridge.localFileName = null;
      bridge.ready = false;
      container.dispatchEvent(new CustomEvent("sheet-clear"));
      container.replaceChildren();
      container.hidden = true;
      container.removeAttribute("aria-busy");
      input.value = "";
      close.disabled = true;
      sheetPage.dataset.scoreLoaded = "false";
      replaceButton.hidden = true;
      if (heading) heading.textContent = originalHeading;
      close.hidden = true;
      lyricsHidden = false;
      syncLyricsButton(null);
      setControls(false);
      status.textContent = "Choose a MusicXML file to begin.";
    }
    close.addEventListener("click", () => {
      if (window.SheetCorrections?.confirmDiscard() !== false) clearScore();
    });
    bridge.replaceLocalXML = async (doc) => {
      const request = generation;
      const previous = { osmd, xml: bridge.xml, scrollY: window.scrollY };
      if (!previous.osmd) return false;
      window.SheetReader?.player?.pause();
      const state = window.SheetReader?.player?.snapshot();
      container.dispatchEvent(new CustomEvent("sheet-score-changing"));
      previous.nodes = [...container.childNodes];
      window.WorkbenchPlayer?.stop();
      const dialog = document.getElementById("sheet-inspector");
      if (dialog.open) dialog.close();
      container.setAttribute("aria-busy", "true");
      const publish = (nodes) => {
        container.replaceChildren(...nodes);
        bridge.osmd = osmd;
        showScore();
        window.scrollTo({ top: previous.scrollY, behavior: "instant" });
        sheetPage.dispatchEvent(new CustomEvent("sheet-score-ready", { detail: { correction: true } }));
        const player = window.SheetReader?.player;
        if (player && state) {
          player.setRate(state.rate);
          player.setInstrument(state.instrument);
          player.setLoop(state.loop.start, state.loop.end, state.loop.enabled);
          player.seek(state.measure);
        }
      };
      try {
        const surface = document.createElement("div");
        const next = createOsmd(surface);
        await next.load(doc);
        if (request !== generation) return false;
        osmd = next;
        bridge.xml = doc;
        publish([surface]);
        return true;
      } catch (_) {
        if (request !== generation) return false;
        osmd = previous.osmd;
        bridge.xml = previous.xml;
        publish(previous.nodes);
        throw new Error("The renderer could not display that correction. The previous score was restored.");
      } finally {
        if (request === generation) container.removeAttribute("aria-busy");
      }
    };
    async function openFile(file, preset) {
      if (!file) return;
      if (window.SheetCorrections?.confirmDiscard() === false) {
        input.value = "";
        return;
      }
      clearScore();
      sheetPage.dataset.playbackInstrument = preset?.instrument || "acoustic_grand_piano";
      if (preset?.key_mode) sheetPage.dataset.keyMode = preset.key_mode;
      else delete sheetPage.dataset.keyMode;
      if (preset?.stradella) sheetPage.dataset.playbackStradella = "true";
      else delete sheetPage.dataset.playbackStradella;
      const request = generation;
      close.disabled = false;
      close.hidden = false;
      status.textContent = "Opening score…";
      container.setAttribute("aria-busy", "true");
      let doc;
      try {
        doc = await window.SheetLocalFile.read(file);
      } catch (err) {
        if (request !== generation) return;
        clearScore();
        status.textContent = err.message;
        return;
      }
      if (request !== generation) return;
      try {
        container.hidden = false;
        const next = createOsmd();
        await next.load(doc);
        if (request !== generation) return;
        osmd = next;
        bridge.osmd = next;
        bridge.xml = doc;
        bridge.localFileName = file.name;
        userZoomed = false;
        zoom = fitZoom();
        showScore();
        setControls(true);
        sheetPage.dataset.scoreLoaded = "true";
        replaceButton.hidden = false;
        if (heading) heading.textContent = doc.querySelector("work-title, movement-title")?.textContent || "Local score";
        container.removeAttribute("aria-busy");
        const count = next.Sheet.SourceMeasures.length;
        status.textContent = count + (count === 1 ? " measure" : " measures") + " · Browser only";
        sheetPage.dispatchEvent(new CustomEvent("sheet-score-ready"));
        if (preset) sheetPage.querySelector("[data-correction-toggle]").click();
        sheetPage.scrollIntoView({ block: "start", behavior: "instant" });
      } catch (_) {
        if (request !== generation) return;
        clearScore();
        status.textContent = "Could not render this MusicXML. Try exporting it again.";
      }
    }
    input.addEventListener("change", () => openFile(input.files[0]));
    clearScore();
    const scoreId = new URLSearchParams(location.search).get("score");
    if (scoreId) {
      const known = JSON.parse(document.getElementById("sheet-public-scores").textContent);
      const preset = Object.prototype.hasOwnProperty.call(known, scoreId) && known[scoreId];
      if (!preset) status.textContent = "Unknown public score. Choose a file on your device instead.";
      else {
        const request = generation;
        close.disabled = false;
        status.textContent = "Opening a local copy of the public score…";
        const publicURL = new URL(preset.url, location.origin);
        if (publicURL.origin === location.origin)
          fetch(publicURL.href)
            .then(async (response) => {
              if (!response.ok) throw new Error("The public score could not be downloaded.");
              const content = await response.blob();
              if (request !== generation) return;
              await openFile(new File([content], scoreId + ".musicxml"), preset);
            })
            .catch((error) => {
              if (request === generation) {
                clearScore();
                status.textContent = error.message;
              }
            });
      }
    }
  } else {
    const prefetched = window.__sheetMusicPrefetch && window.__sheetMusicPrefetch.url === url ? window.__sheetMusicPrefetch.promise : null;
    const source = (
      prefetched ||
      fetch(url).then((response) => {
        if (!response.ok) throw new Error("Score could not be downloaded.");
        return response.text();
      })
    ).then((xml) => {
      const doc = new DOMParser().parseFromString(xml, "application/xml");
      window.__sheetMusic.xml = doc;
      return doc;
    });
    source
      .then((doc) => osmd.load(doc))
      .then(() => {
        status.textContent = "";
        showScore();
      })
      .catch((err) => {
        console.error(err);
        status.textContent = "Could not load score: " + err;
      });
  }

  document.getElementById("osmd-zoom-in").addEventListener("click", () => {
    userZoomed = true;
    zoom = Math.min(zoom + 0.1, 3);
    applyZoom();
  });
  document.getElementById("osmd-zoom-out").addEventListener("click", () => {
    userZoomed = true;
    zoom = Math.max(zoom - 0.1, 0.3);
    applyZoom();
  });
  document.getElementById("osmd-zoom-reset").addEventListener("click", () => {
    userZoomed = false;
    zoom = fitZoom();
    applyZoom();
  });

  if (lyricsBtn) {
    lyricsBtn.addEventListener("click", () => {
      if (!osmd?.Sheet) return;
      lyricsHidden = !lyricsHidden;
      if (!localFile) {
        try {
          if (lyricsHidden) localStorage.setItem(LYRICS_STORAGE_KEY, "0");
          else localStorage.removeItem(LYRICS_STORAGE_KEY);
        } catch (_) {}
      }
      if (typeof osmd.setOptions === "function") osmd.setOptions({ drawLyrics: !lyricsHidden });
      if (osmd.EngravingRules) osmd.EngravingRules.RenderLyrics = !lyricsHidden;
      window.SheetScore?.restoreWrittenKeys?.(osmd.Sheet);
      osmd.updateGraphic();
      syncLyricsButton(window.__sheetMusic?.xml);
      renderPreservingScroll();
    });
  }

  const focusBtn = document.getElementById("osmd-focus-toggle");
  if (focusBtn) {
    const setFocusMode = (on) => {
      sheetPage.classList.toggle("sheet-music-page--focus", on);
      document.documentElement.classList.toggle("sheet-music-focus-open", on);
      focusBtn.setAttribute("data-pressed", on ? "true" : "false");
      focusBtn.setAttribute("aria-pressed", String(on));
      focusBtn.classList.toggle("is-pressed", on);
      focusBtn.textContent = on ? "Exit focus" : "Focus";
      lastWidth = 0;
      setTimeout(onWidthChange, 80);
    };
    focusBtn.addEventListener("click", () => setFocusMode(!sheetPage.classList.contains("sheet-music-page--focus")));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && sheetPage.classList.contains("sheet-music-page--focus")) {
        if (document.querySelector("#sheet-inspector[open], #sheet-correction-dialog[open], [data-study-dialog][open]")) return;
        setFocusMode(false);
      }
    });
  }
})();
