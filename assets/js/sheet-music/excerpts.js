/* Lazy inline sheet-music excerpts for practice plans and study notes.
 * Slices the page's already-loaded MusicXML document in memory, renders compact
 * OSMD notation snippets when revealed, and connects Loop / In score buttons to
 * the shared SheetReader player.
 */
(function (root) {
  const STEP_PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const CHORD_WORD_RE = /^([A-Ga-g])([#b\u266F\u266D]?)(m|min|-|M|maj|7|m7|min7|-7|maj7|M7|dim|dim7|\u00B0|\u00B07|o|o7)?$/;

  function parseRange(spec) {
    const clean = String(spec || "").trim();
    const match = /^(\d+)(?:\s*[-–—]\s*(\d+))?$/.exec(clean);
    if (!match) return null;
    const start = match[1];
    const end = match[2] || match[1];
    return { start, end };
  }

  function parseChordRootPc(text) {
    const m = CHORD_WORD_RE.exec(String(text || "").trim());
    if (!m) return null;
    let pc = STEP_PC[m[1].toUpperCase()];
    if (m[2] === "#" || m[2] === "\u266F") pc += 1;
    else if (m[2] === "b" || m[2] === "\u266D") pc -= 1;
    return (pc + 12) % 12;
  }

  function ownChildren(el, tagName) {
    const out = [];
    for (let child = el ? el.firstChild : null; child; child = child.nextSibling) {
      if (child.nodeType === 1 && (!tagName || child.tagName === tagName)) out.push(child);
    }
    return out;
  }

  function firstChild(el, tagName) {
    for (let child = el ? el.firstChild : null; child; child = child.nextSibling) {
      if (child.nodeType === 1 && child.tagName === tagName) return child;
    }
    return null;
  }

  function textOf(el, tagName) {
    const child = firstChild(el, tagName);
    return child ? child.textContent : "";
  }

  function notePitchKey(noteEl) {
    const pitch = firstChild(noteEl, "pitch");
    if (!pitch) return null;
    const step = textOf(pitch, "step");
    const alter = textOf(pitch, "alter") || "0";
    const octave = textOf(pitch, "octave");
    const staff = textOf(noteEl, "staff") || "1";
    const voice = textOf(noteEl, "voice") || "1";
    return `${staff}:${voice}:${step}:${alter}:${octave}`;
  }

  function noteMidi(noteEl) {
    const pitch = firstChild(noteEl, "pitch");
    if (!pitch) return null;
    const step = textOf(pitch, "step");
    if (!(step in STEP_PC)) return null;
    const alter = Number(textOf(pitch, "alter") || 0);
    const octave = Number(textOf(pitch, "octave") || 4);
    return (octave + 1) * 12 + STEP_PC[step] + alter;
  }

  function resolveMeasureRange(doc, rangeSpec) {
    const range = typeof rangeSpec === "string" ? parseRange(rangeSpec) : rangeSpec;
    if (!doc || !range) return null;
    const part = doc.querySelector("score-partwise > part");
    if (!part) return null;
    const measures = ownChildren(part, "measure");
    let startIdx = -1;
    let endIdx = -1;
    for (let i = 0; i < measures.length; i++) {
      const num = measures[i].getAttribute("number");
      if (startIdx === -1 && num === range.start) startIdx = i;
      if (num === range.end) endIdx = i;
    }
    if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) return null;
    return {
      startNumber: range.start,
      endNumber: range.end,
      startPlayerMeasure: startIdx + 1,
      endPlayerMeasure: endIdx + 1,
    };
  }

  function resolveStaffMap(sourceDoc, partIds) {
    if (!sourceDoc) return null;
    const srcRoot = sourceDoc.documentElement;
    if (!srcRoot || srcRoot.tagName !== "score-partwise") return null;
    const allowedParts = Array.isArray(partIds) && partIds.length ? new Set(partIds) : null;
    const staffMap = [];
    let globalStaffId = 0;
    for (const srcPart of ownChildren(srcRoot, "part")) {
      const pid = srcPart.getAttribute("id");
      let partStaves = 1;
      for (const m of ownChildren(srcPart, "measure")) {
        const attrs = firstChild(m, "attributes");
        const st = attrs ? firstChild(attrs, "staves") : null;
        const n = st ? Number(st.textContent) : 0;
        if (Number.isInteger(n) && n > partStaves) partStaves = n;
      }
      if (!allowedParts || allowedParts.has(pid)) {
        for (let s = 0; s < partStaves; s++) staffMap.push(globalStaffId + s);
      }
      globalStaffId += partStaves;
    }
    return { staffMap, totalStaves: globalStaffId };
  }

  function stripTies(noteEl, tieType) {
    for (const tie of ownChildren(noteEl, "tie")) {
      if (tie.getAttribute("type") === tieType) noteEl.removeChild(tie);
    }
    const notations = firstChild(noteEl, "notations");
    if (notations) {
      for (const tied of ownChildren(notations, "tied")) {
        if (tied.getAttribute("type") === tieType) notations.removeChild(tied);
      }
      if (!ownChildren(notations).length) noteEl.removeChild(notations);
    }
  }

  function mergeInitialAttributes(outDoc, measureEl, state) {
    let attrs = firstChild(measureEl, "attributes");
    if (!attrs) {
      attrs = outDoc.createElement("attributes");
      measureEl.insertBefore(attrs, measureEl.firstChild);
    }
    const existingClefNums = new Set(ownChildren(attrs, "clef").map((c) => c.getAttribute("number") || "1"));
    const ordered = [];
    const pick = (tag, fallback) => {
      const existing = firstChild(attrs, tag);
      if (existing) return existing;
      return fallback ? outDoc.importNode(fallback, true) : null;
    };
    const divisions = pick("divisions", state.divisions);
    const key = pick("key", state.key);
    const time = pick("time", state.time);
    const staves = pick("staves", state.staves);
    if (divisions) ordered.push(divisions);
    if (key) ordered.push(key);
    if (time) ordered.push(time);
    if (staves) ordered.push(staves);

    const clefs = ownChildren(attrs, "clef");
    for (const [num, clefNode] of state.clefs.entries()) {
      if (!existingClefNums.has(num)) clefs.push(outDoc.importNode(clefNode, true));
    }
    clefs.sort((a, b) => Number(a.getAttribute("number") || 1) - Number(b.getAttribute("number") || 1));

    const keepOther = ownChildren(attrs).filter((el) => !["divisions", "key", "time", "staves", "clef"].includes(el.tagName));
    while (attrs.firstChild) attrs.removeChild(attrs.firstChild);
    for (const node of [...ordered, ...clefs, ...keepOther]) attrs.appendChild(node);
  }

  function carryChordCue(outDoc, firstMeasureEl, chordWordByPc) {
    const children = ownChildren(firstMeasureEl);
    const seenChordPcInMeasure = new Set();
    for (const el of children) {
      if (el.tagName === "direction" && textOf(el, "staff") === "2") {
        const dt = firstChild(el, "direction-type");
        const words = dt ? firstChild(dt, "words") : null;
        const pc = words ? parseChordRootPc(words.textContent) : null;
        if (pc !== null) seenChordPcInMeasure.add(pc);
      } else if (el.tagName === "note" && textOf(el, "staff") === "2") {
        const midi = noteMidi(el);
        if (midi !== null && midi >= 50) {
          const pc = midi % 12;
          if (!seenChordPcInMeasure.has(pc) && chordWordByPc.has(pc)) {
            const dir = outDoc.createElement("direction");
            dir.setAttribute("placement", "above");
            const dt = outDoc.createElement("direction-type");
            const w = outDoc.createElement("words");
            w.textContent = chordWordByPc.get(pc);
            dt.appendChild(w);
            dir.appendChild(dt);
            const st = outDoc.createElement("staff");
            st.textContent = "2";
            dir.appendChild(st);
            firstMeasureEl.insertBefore(dir, el);
            seenChordPcInMeasure.add(pc);
          }
          break;
        }
      }
    }
  }

  function sliceMusicXml(sourceDoc, startNum, endNum, partIds) {
    if (!sourceDoc) return null;
    const srcRoot = sourceDoc.documentElement;
    if (!srcRoot || srcRoot.tagName !== "score-partwise") return null;

    const outDoc = sourceDoc.implementation.createDocument(null, "score-partwise", null);
    const outRoot = outDoc.documentElement;
    outRoot.setAttribute("version", srcRoot.getAttribute("version") || "4.0");

    const allowedParts = Array.isArray(partIds) && partIds.length ? new Set(partIds) : null;
    const srcPartList = firstChild(srcRoot, "part-list");
    if (srcPartList) {
      const outPartList = outDoc.createElement("part-list");
      for (const sp of ownChildren(srcPartList, "score-part")) {
        if (!allowedParts || allowedParts.has(sp.getAttribute("id"))) {
          outPartList.appendChild(outDoc.importNode(sp, true));
        }
      }
      outRoot.appendChild(outPartList);
    }

    let slicedCount = 0;
    for (const srcPart of ownChildren(srcRoot, "part")) {
      const pid = srcPart.getAttribute("id");
      if (allowedParts && !allowedParts.has(pid)) continue;
      const outPart = outDoc.createElement("part");
      outPart.setAttribute("id", pid);

      const state = { divisions: null, key: null, time: null, staves: null, clefs: new Map() };
      const chordWordByPc = new Map();
      const measures = ownChildren(srcPart, "measure");
      let inRange = false;
      const kept = [];

      for (const m of measures) {
        const num = m.getAttribute("number");
        if (!inRange && num === String(startNum)) inRange = true;

        if (!inRange) {
          const attrs = firstChild(m, "attributes");
          if (attrs) {
            const d = firstChild(attrs, "divisions");
            const k = firstChild(attrs, "key");
            const tm = firstChild(attrs, "time");
            const st = firstChild(attrs, "staves");
            if (d) state.divisions = d;
            if (k) state.key = k;
            if (tm) state.time = tm;
            if (st) state.staves = st;
            for (const c of ownChildren(attrs, "clef")) {
              state.clefs.set(c.getAttribute("number") || "1", c);
            }
          }
          for (const dir of ownChildren(m, "direction")) {
            if (textOf(dir, "staff") !== "2") continue;
            const dt = firstChild(dir, "direction-type");
            const words = dt ? firstChild(dt, "words") : null;
            const pc = words ? parseChordRootPc(words.textContent) : null;
            if (pc !== null) chordWordByPc.set(pc, words.textContent.trim());
          }
          continue;
        }

        const clone = outDoc.importNode(m, true);
        // Strip page/system print directives so the excerpt lays out naturally.
        for (const pr of ownChildren(clone, "print")) clone.removeChild(pr);
        kept.push(clone);
        if (num === String(endNum)) break;
      }

      if (!kept.length) continue;
      slicedCount = kept.length;
      mergeInitialAttributes(outDoc, kept[0], state);
      carryChordCue(outDoc, kept[0], chordWordByPc);

      // Trim dangling incoming ties on the first measure and outgoing ties on the last measure.
      const openTies = new Set();
      for (const noteEl of ownChildren(kept[0], "note")) {
        const pk = notePitchKey(noteEl);
        const ties = ownChildren(noteEl, "tie").map((t) => t.getAttribute("type"));
        if (ties.includes("stop") && (!pk || !openTies.has(pk))) stripTies(noteEl, "stop");
        if (ties.includes("start") && pk) openTies.add(pk);
      }
      const lastMeasure = kept[kept.length - 1];
      const closedInLast = new Set();
      const lastNotes = ownChildren(lastMeasure, "note");
      for (let i = lastNotes.length - 1; i >= 0; i--) {
        const noteEl = lastNotes[i];
        const pk = notePitchKey(noteEl);
        const ties = ownChildren(noteEl, "tie").map((t) => t.getAttribute("type"));
        if (ties.includes("start") && (!pk || !closedInLast.has(pk))) stripTies(noteEl, "start");
        if (ties.includes("stop") && pk) closedInLast.add(pk);
      }

      for (const m of kept) outPart.appendChild(m);
      outRoot.appendChild(outPart);
    }

    return slicedCount > 0 ? outDoc : null;
  }

  const exported = { parseRange, resolveMeasureRange, resolveStaffMap, sliceMusicXml };
  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const renderedOsmds = [];
  root.SheetExcerpts = {
    ...exported,
    getViews: () => renderedOsmds.slice(),
  };

  const nodes = [...document.querySelectorAll(".sheet-excerpt[data-measures]")];
  if (!nodes.length) return;

  const mobileQ = window.matchMedia("(max-width: 768px)");
  let subscribedTranspose = false;

  function notifyExcerptRender(view) {
    const target = document.querySelector(".sheet-reader") || document;
    target.dispatchEvent(new CustomEvent("sheet-excerpt-render", { detail: view, bubbles: true }));
  }

  function scrollToMeasureInMainScore(playerMeasure) {
    const osmd = window.__sheetMusic?.osmd;
    const container = window.__sheetMusic?.container;
    if (!osmd || !container) return;
    const list = osmd.GraphicSheet?.MeasureList;
    const row = list && list[playerMeasure - 1];
    const gm = row && row.find(Boolean);
    const svg = container.querySelector("svg");
    if (!gm || !svg) {
      container.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    const transportH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sheet-transport-height")) || 56;
    const yPx = gm.PositionAndShape.AbsolutePosition.y * 10 * (osmd.Zoom || 1);
    const top = window.scrollY + svg.getBoundingClientRect().top + yPx - transportH - 36;
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }

  function wireControls(el, info) {
    const header = document.createElement("div");
    header.className = "sheet-excerpt__header";

    const label = document.createElement("span");
    label.className = "sheet-excerpt__label";
    label.textContent = el.dataset.label || `m${info.startNumber}–${info.endNumber}`;

    const actions = document.createElement("div");
    actions.className = "sheet-excerpt__actions";

    const loopBtn = document.createElement("button");
    loopBtn.type = "button";
    loopBtn.className = "music-share-btn sheet-excerpt__btn";
    loopBtn.textContent = "Loop";
    loopBtn.setAttribute("aria-pressed", "false");

    const fingeringBtn = document.createElement("button");
    fingeringBtn.type = "button";
    fingeringBtn.className = "music-share-btn sheet-excerpt__btn sheet-excerpt__fingering-btn";
    fingeringBtn.textContent = "Fingerings";
    fingeringBtn.dataset.excerptFingeringToggle = "true";
    fingeringBtn.setAttribute("aria-pressed", "false");
    fingeringBtn.setAttribute("data-pressed", "false");
    fingeringBtn.title = "Annotate note fingerings (synced with main score)";

    const jumpBtn = document.createElement("button");
    jumpBtn.type = "button";
    jumpBtn.className = "music-share-btn sheet-excerpt__btn";
    jumpBtn.textContent = "In score";

    actions.append(loopBtn, fingeringBtn, jumpBtn);
    header.append(label, actions);

    const stage = document.createElement("div");
    stage.className = "sheet-excerpt__stage";
    stage.setAttribute("role", "region");
    stage.setAttribute("aria-label", label.textContent);

    el.replaceChildren(header, stage);

    const getPlayer = () => window.SheetReader?.player || null;
    const isSameLoop = (state) =>
      Boolean(state && state.loop?.enabled && state.loop.start === info.startPlayerMeasure && state.loop.end === info.endPlayerMeasure);

    const syncButton = (state) => {
      const same = isSameLoop(state);
      const loading = same && state.state === "loading";
      const playing = same && state.state === "playing";
      const active = loading || playing;
      loopBtn.textContent = loading ? "Loading…" : playing ? "Pause" : "Loop";
      loopBtn.setAttribute("aria-pressed", String(active));
      loopBtn.setAttribute("aria-busy", String(loading));
      loopBtn.classList.toggle("is-pressed", active);
    };

    const bindPlayer = () => {
      const player = getPlayer();
      if (!player || loopBtn.dataset.bound === "true") return;
      loopBtn.dataset.bound = "true";
      player.subscribe((state) => {
        syncButton(state);
        if (!subscribedTranspose) {
          subscribedTranspose = true;
          let lastT = state.transpose;
          player.subscribe((next) => {
            if (next.transpose === lastT) return;
            lastT = next.transpose;
            for (const item of renderedOsmds) {
              if (!item.osmd.TransposeCalculator && window.SheetScore?.spellingTransposer) {
                item.osmd.TransposeCalculator = window.SheetScore.spellingTransposer(window.opensheetmusicdisplay);
              }
              item.osmd.Sheet.Transpose = lastT;
              window.SheetScore?.restoreWrittenKeys?.(item.osmd.Sheet);
              item.osmd.updateGraphic();
              item.osmd.render();
              notifyExcerptRender(item);
            }
          });
        }
      });
    };

    loopBtn.addEventListener("click", () => {
      const player = getPlayer();
      if (!player) return;
      bindPlayer();
      const state = player.snapshot();
      const active = (state.state === "playing" || state.state === "loading") && isSameLoop(state);
      if (active) {
        player.pause();
      } else {
        player.setLoop(info.startPlayerMeasure, info.endPlayerMeasure, true);
        player.seek(info.startPlayerMeasure);
        player.play();
      }
    });

    jumpBtn.addEventListener("click", () => {
      const player = getPlayer();
      if (player) {
        bindPlayer();
        player.setLoop(info.startPlayerMeasure, info.endPlayerMeasure, true);
        player.seek(info.startPlayerMeasure);
      }
      scrollToMeasureInMainScore(info.startPlayerMeasure);
    });

    const page = document.querySelector(".sheet-reader");
    page?.addEventListener("sheet-player-ready", bindPlayer, { once: true });
    bindPlayer();

    return stage;
  }

  async function renderExcerpt(el) {
    if (el.dataset.rendered === "true" || el.dataset.rendering === "true") return;
    el.dataset.rendering = "true";
    try {
      const bridge = window.__sheetMusic;
      if (!bridge) return;
      if (!bridge.ready && bridge.readyPromise) await bridge.readyPromise;
      const doc = bridge.xml;
      if (!doc || !window.opensheetmusicdisplay) return;

      const range = parseRange(el.dataset.measures);
      const info = resolveMeasureRange(doc, range);
      if (!info) return;

      const loopSpec = el.dataset.loopMeasures ? resolveMeasureRange(doc, el.dataset.loopMeasures) : null;
      const effectiveInfo = loopSpec
        ? { ...info, startPlayerMeasure: loopSpec.startPlayerMeasure, endPlayerMeasure: loopSpec.endPlayerMeasure }
        : info;

      const parts = el.dataset.parts
        ? el.dataset.parts
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : null;
      const sliced = sliceMusicXml(doc, range.start, range.end, parts);
      if (!sliced) return;

      const staffInfo = resolveStaffMap(doc, parts);
      const stage = wireControls(el, effectiveInfo);
      const osmd = new window.opensheetmusicdisplay.OpenSheetMusicDisplay(stage, {
        backend: "svg",
        drawTitle: false,
        drawComposer: false,
        drawSubtitle: false,
        drawPartNames: false,
        drawPartAbbreviations: false,
        drawChordSymbols: true,
        drawMeasureNumbers: true,
        defaultFontFamily: "Nunito Sans",
        autoResize: false,
      });
      await osmd.load(sliced);
      if (osmd.EngravingRules) {
        osmd.EngravingRules.PageLeftMargin = 1.2;
        osmd.EngravingRules.PageRightMargin = 1.2;
        osmd.EngravingRules.PageTopMargin = 1.2;
        osmd.EngravingRules.PageBottomMargin = 1.2;
        osmd.EngravingRules.RenderChordSymbols = true;
      }
      const transpose = window.SheetReader?.player?.snapshot()?.transpose || 0;
      if (transpose !== 0) {
        if (!osmd.TransposeCalculator && window.SheetScore?.spellingTransposer) {
          osmd.TransposeCalculator = window.SheetScore.spellingTransposer(window.opensheetmusicdisplay);
        }
        osmd.Sheet.Transpose = transpose;
        window.SheetScore?.restoreWrittenKeys?.(osmd.Sheet);
        osmd.updateGraphic();
      }
      osmd.Zoom = mobileQ.matches ? 0.68 : 0.82;
      osmd.render();
      const view = {
        el,
        stage,
        osmd,
        measureOffset: info.startPlayerMeasure - 1,
        staffMap: staffInfo ? staffInfo.staffMap : null,
        totalStaves: staffInfo ? staffInfo.totalStaves : null,
      };
      renderedOsmds.push(view);
      el.dataset.rendered = "true";
      notifyExcerptRender(view);
    } catch (err) {
      console.error("Failed to render excerpt:", err);
    } finally {
      delete el.dataset.rendering;
    }
  }

  function scheduleForContainer(excerpts) {
    let chain = Promise.resolve();
    for (const el of excerpts) {
      chain = chain.then(
        () =>
          new Promise((resolve) => {
            requestAnimationFrame(() => {
              renderExcerpt(el).finally(resolve);
            });
          })
      );
    }
  }

  const byDetails = new Map();
  const immediate = [];
  for (const el of nodes) {
    const details = el.closest("details");
    if (details && !details.open) {
      if (!byDetails.has(details)) byDetails.set(details, []);
      byDetails.get(details).push(el);
    } else {
      immediate.push(el);
    }
  }

  for (const [details, list] of byDetails.entries()) {
    details.addEventListener("toggle", () => {
      if (details.open) scheduleForContainer(list);
    });
  }
  if (immediate.length) scheduleForContainer(immediate);

  let resizeTimer = null;
  window.addEventListener(
    "resize",
    () => {
      if (!renderedOsmds.length) return;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const z = mobileQ.matches ? 0.68 : 0.82;
        for (const item of renderedOsmds) {
          if (item.el.offsetParent === null) continue;
          item.osmd.Zoom = z;
          item.osmd.render();
          notifyExcerptRender(item);
        }
      }, 160);
    },
    { passive: true }
  );
})(typeof window !== "undefined" ? window : globalThis);
