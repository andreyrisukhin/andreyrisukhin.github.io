/* Practice spotlight, direct score bar-bracketing, section chips, and per-staff
 * mute/dimming for playable OSMD sheet music pages.
 *
 * Exposes window.SheetSpotlight (and module.exports in Node) for unit testing.
 */
(function (root) {
  const SYSTEM_Y_TOLERANCE = 6;
  const SYSTEM_PAD_TOP = 38;
  const SYSTEM_PAD_BOTTOM = 20;
  const SYSTEM_LEFT_BLEED = 26;
  const SYSTEM_RIGHT_BLEED = 48;

  function extractMeasureBoxes(measureList, unit) {
    if (!Array.isArray(measureList) || !measureList.length) return [];
    const scale = Number.isFinite(unit) && unit > 0 ? unit : 10;
    const boxes = [];
    for (let i = 0; i < measureList.length; i++) {
      const row = measureList[i];
      if (!Array.isArray(row)) continue;
      let xMin = Infinity;
      let xMax = -Infinity;
      let yMin = Infinity;
      let yMax = -Infinity;
      const staves = [];
      for (let s = 0; s < row.length; s++) {
        const gm = row[s];
        const ps = gm && (gm.PositionAndShape || gm.positionAndShape);
        const pos = ps && (ps.AbsolutePosition || ps.absolutePosition);
        const size = ps && (ps.Size || ps.size);
        if (!pos || !size) continue;
        const x = pos.x * scale;
        const y = pos.y * scale;
        const w = size.width * scale;
        const h = size.height * scale;
        if (![x, y, w, h].every(Number.isFinite) || w <= 0) continue;
        const bh = Math.max(h, 4 * scale);
        xMin = Math.min(xMin, x);
        xMax = Math.max(xMax, x + w);
        yMin = Math.min(yMin, y);
        yMax = Math.max(yMax, y + bh);
        staves.push({ staff: s, x, y, w, h: bh });
      }
      if (xMin < xMax && yMin < yMax) {
        boxes.push({
          index: i,
          playerMeasure: i + 1,
          x: xMin,
          y: yMin,
          w: xMax - xMin,
          h: yMax - yMin,
          right: xMax,
          bottom: yMax,
          staves,
        });
      }
    }
    return boxes;
  }

  function groupSystems(boxes) {
    const systems = [];
    for (const box of boxes) {
      const prev = systems[systems.length - 1];
      if (prev && Math.abs(box.y - prev.rawTop) <= SYSTEM_Y_TOLERANCE && box.x >= prev.rawRight - 4) {
        prev.measures.push(box);
        prev.rawLeft = Math.min(prev.rawLeft, box.x);
        prev.rawRight = Math.max(prev.rawRight, box.right);
        prev.rawTop = Math.min(prev.rawTop, box.y);
        prev.rawBottom = Math.max(prev.rawBottom, box.bottom);
      } else {
        systems.push({
          measures: [box],
          rawLeft: box.x,
          rawRight: box.right,
          rawTop: box.y,
          rawBottom: box.bottom,
        });
      }
    }
    for (let i = 0; i < systems.length; i++) {
      const sys = systems[i];
      const prev = systems[i - 1];
      const next = systems[i + 1];
      const maxTop = prev ? (prev.rawBottom + sys.rawTop) / 2 : 0;
      const minBottom = next ? (sys.rawBottom + next.rawTop) / 2 : Infinity;
      sys.top = Math.max(maxTop, sys.rawTop - SYSTEM_PAD_TOP);
      sys.bottom = Math.min(minBottom, sys.rawBottom + SYSTEM_PAD_BOTTOM);
      sys.left = Math.max(0, sys.rawLeft - SYSTEM_LEFT_BLEED);
      sys.right = sys.rawRight + SYSTEM_RIGHT_BLEED;
    }
    return systems;
  }

  // Compute measure-dimming veils, [ / ] range brackets, and muted-staff veils
  // in SVG pixel coordinates without double-veiling inactive measures.
  function computeSpotlightLayout(measureList, options = {}) {
    const boxes = extractMeasureBoxes(measureList, options.unit);
    if (!boxes.length) return { boxes: [], veils: [], staffVeils: [], brackets: [] };

    const count = measureList.length;
    const loop = options.loop;
    const hasLoop = Boolean(
      loop &&
        loop.enabled &&
        Number.isInteger(loop.start) &&
        Number.isInteger(loop.end) &&
        loop.start >= 1 &&
        loop.end <= count &&
        loop.start <= loop.end &&
        (loop.start > 1 || loop.end < count)
    );
    const muted = new Set((options.mutedStaves || []).filter((id) => Number.isInteger(id) && id >= 0));
    if (!hasLoop && !muted.size) return { boxes, veils: [], staffVeils: [], brackets: [] };

    const systems = groupSystems(boxes);
    const veils = [];
    const staffVeils = [];
    const brackets = [];

    for (const sys of systems) {
      const sysH = Math.max(0, sys.bottom - sys.top);
      const activeRuns = [];

      if (hasLoop) {
        let inactiveRun = null;
        let activeRun = null;
        const flushInactive = () => {
          if (!inactiveRun) return;
          const x = inactiveRun.first ? sys.left : inactiveRun.x;
          const right = inactiveRun.last ? sys.right : inactiveRun.right;
          veils.push({ x, y: sys.top, w: Math.max(0, right - x), h: sysH });
          inactiveRun = null;
        };
        const flushActive = () => {
          if (!activeRun) return;
          activeRuns.push(activeRun);
          activeRun = null;
        };

        for (let idx = 0; idx < sys.measures.length; idx++) {
          const m = sys.measures[idx];
          const isActive = m.playerMeasure >= loop.start && m.playerMeasure <= loop.end;
          const isFirst = idx === 0;
          const isLast = idx === sys.measures.length - 1;

          if (isActive) {
            flushInactive();
            if (!activeRun) activeRun = { x: isFirst ? sys.left : m.x, right: isLast ? sys.right : m.right };
            else activeRun.right = isLast ? sys.right : m.right;
            if (m.playerMeasure === loop.start) {
              brackets.push({ kind: "start", x: m.x, y: sys.top + 2, h: Math.max(0, sysH - 4) });
            }
            if (m.playerMeasure === loop.end) {
              brackets.push({ kind: "end", x: m.right, y: sys.top + 2, h: Math.max(0, sysH - 4) });
            }
          } else {
            flushActive();
            if (!inactiveRun) inactiveRun = { x: m.x, right: m.right, first: isFirst, last: isLast };
            else {
              inactiveRun.right = m.right;
              if (isLast) inactiveRun.last = true;
            }
          }
        }
        flushInactive();
        flushActive();
      } else {
        activeRuns.push({ x: sys.left, right: sys.right });
      }

      if (muted.size && activeRuns.length) {
        const staffBounds = new Map();
        for (const m of sys.measures) {
          for (const st of m.staves) {
            const cur = staffBounds.get(st.staff);
            if (!cur) staffBounds.set(st.staff, { staff: st.staff, top: st.y, bottom: st.y + st.h });
            else {
              cur.top = Math.min(cur.top, st.y);
              cur.bottom = Math.max(cur.bottom, st.y + st.h);
            }
          }
        }
        const ordered = [...staffBounds.values()].sort((a, b) => a.top - b.top);
        for (let si = 0; si < ordered.length; si++) {
          const cur = ordered[si];
          if (!muted.has(cur.staff)) continue;
          const above = ordered[si - 1];
          const below = ordered[si + 1];
          const bandTop = above ? (above.bottom + cur.top) / 2 : sys.top;
          const bandBottom = below ? (cur.bottom + below.top) / 2 : sys.bottom;
          for (const run of activeRuns) {
            staffVeils.push({
              staff: cur.staff,
              x: run.x,
              y: bandTop,
              w: Math.max(0, run.right - run.x),
              h: Math.max(0, bandBottom - bandTop),
            });
          }
        }
      }
    }

    return { boxes, veils, staffVeils, brackets };
  }

  function measureAtPoint(boxes, x, y) {
    if (!Array.isArray(boxes) || !boxes.length) return null;
    for (const b of boxes) {
      if (x >= b.x - 4 && x <= b.right + 4 && y >= b.y - SYSTEM_PAD_TOP && y <= b.bottom + SYSTEM_PAD_BOTTOM) {
        return b.playerMeasure;
      }
    }
    let best = null;
    let bestDist = Infinity;
    for (const b of boxes) {
      const dx = x < b.x ? b.x - x : x > b.right ? x - b.right : 0;
      const dy = y < b.y ? b.y - y : y > b.bottom ? y - b.bottom : 0;
      const d = Math.hypot(dx, dy);
      if (d < bestDist && d <= 48) {
        bestDist = d;
        best = b.playerMeasure;
      }
    }
    return best;
  }

  function extractShortChipLabel(el, fallback) {
    if (!el) return fallback;
    const explicit = String(el.dataset?.chip || "").trim();
    if (explicit) return explicit;
    const raw = String(el.dataset?.label || "").trim();
    const afterDot = raw.includes("·") ? raw.split("·").slice(1).join("·").trim() : raw;
    if (!afterDot) return fallback;
    return afterDot.length <= 16 ? afterDot : afterDot.slice(0, 15).trimEnd() + "…";
  }

  function readDisplayMeasureNumbers(doc, count) {
    const out = [];
    const part = doc && doc.querySelector("score-partwise > part");
    if (part) {
      for (let child = part.firstChild; child; child = child.nextSibling) {
        if (child.nodeType === 1 && child.tagName === "measure") {
          out.push(child.getAttribute("number") || String(out.length + 1));
        }
      }
    }
    while (out.length < count) out.push(String(out.length + 1));
    return out;
  }

  const exported = { extractMeasureBoxes, computeSpotlightLayout, measureAtPoint, extractShortChipLabel };
  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
  if (typeof window === "undefined" || typeof document === "undefined") return;
  root.SheetSpotlight = exported;

  const page = document.querySelector(".sheet-reader");
  const bridge = window.__sheetMusic;
  if (!page || page.dataset.playback !== "true" || !bridge) return;

  let cleanupActive = () => {};

  function mountSpotlight() {
    cleanupActive();
    const reader = window.SheetReader;
    const osmd = bridge.osmd;
    if (!reader || !reader.player || !osmd) return;

    const { player, score } = reader;
    const ac = new AbortController();
    const on = (target, type, fn, opts = {}) => target?.addEventListener(type, fn, { ...opts, signal: ac.signal });

    const count = player.snapshot().count;
    const displayNums = readDisplayMeasureNumbers(bridge.xml, count);
    const fmtMeasure = (pm) => "m" + (displayNums[pm - 1] ?? pm);
    const fmtSpan = (start, end) => (start === end ? fmtMeasure(start) : `${fmtMeasure(start)}–${displayNums[end - 1] ?? end}`);

    const layer = document.createElement("div");
    layer.className = "sheet-spotlight-layer";
    layer.setAttribute("aria-hidden", "true");

    let cachedBoxes = [];
    let bracketMode = false;
    let anchorMeasure = null;

    const bracketBtn = document.getElementById("osmd-bracket-toggle");
    if (bracketBtn) bracketBtn.hidden = false;

    const statusEl = page.querySelector("[data-practice-status]");
    const setStatus = (msg) => {
      if (statusEl) statusEl.textContent = msg;
    };

    const setBracketMode = (onFlag, { silent = false } = {}) => {
      bracketMode = Boolean(onFlag);
      if (!bracketMode) anchorMeasure = null;
      if (bracketBtn) {
        bracketBtn.setAttribute("aria-pressed", String(bracketMode));
        bracketBtn.setAttribute("data-pressed", String(bracketMode));
        bracketBtn.classList.toggle("is-pressed", bracketMode);
      }
      bridge.container.classList.toggle("sheet-music-container--selecting", bracketMode);
      if (bracketMode) {
        if (!silent) page.dispatchEvent(new CustomEvent("sheet-mode-change", { detail: { mode: "bracket" } }));
        setStatus("Click a start bar on the score, then an end bar (Esc to cancel).");
      }
    };

    on(page, "sheet-mode-change", (event) => {
      if (event.detail?.mode !== "bracket" && bracketMode) setBracketMode(false, { silent: true });
    });

    // Build compact Practice Focus Strip right above #osmd-container.
    const bar = document.createElement("div");
    bar.className = "sheet-practice-bar";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "Practice focus");

    // 1. Section chips derived from any .sheet-excerpt blocks on the page.
    const excerptEls = [...document.querySelectorAll(".sheet-excerpt[data-measures]")];
    const sections = [];
    if (excerptEls.length && window.SheetExcerpts?.resolveMeasureRange && bridge.xml) {
      for (const el of excerptEls) {
        const range = window.SheetExcerpts.resolveMeasureRange(bridge.xml, el.dataset.measures);
        if (!range) continue;
        sections.push({
          start: range.startPlayerMeasure,
          end: range.endPlayerMeasure,
          chip: extractShortChipLabel(el, fmtSpan(range.startPlayerMeasure, range.endPlayerMeasure)),
          title: el.dataset.label || fmtSpan(range.startPlayerMeasure, range.endPlayerMeasure),
        });
      }
    }

    const chipButtons = [];
    if (sections.length) {
      const sectionGroup = document.createElement("div");
      sectionGroup.className = "sheet-practice-bar__group";
      sectionGroup.setAttribute("role", "group");
      sectionGroup.setAttribute("aria-label", "Practice sections");
      for (const sec of sections) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "music-share-btn sheet-practice-chip";
        btn.textContent = sec.chip;
        btn.title = sec.title;
        btn.dataset.start = String(sec.start);
        btn.dataset.end = String(sec.end);
        btn.setAttribute("aria-pressed", "false");
        on(btn, "click", () => {
          const st = player.snapshot();
          const already = st.loop.enabled && st.loop.start === sec.start && st.loop.end === sec.end;
          if (already) {
            player.setLoop(1, st.count, false);
            setStatus("");
          } else {
            player.setLoop(sec.start, sec.end, true);
            player.seek(sec.start);
            scrollToMeasure(sec.start);
            setStatus(`Focusing ${fmtSpan(sec.start, sec.end)}.`);
          }
        });
        sectionGroup.appendChild(btn);
        chipButtons.push({ btn, sec });
      }
      bar.appendChild(sectionGroup);
    }

    // 2. Staff / hand mute + dim toggles (shown for multi-staff scores).
    // On Stradella scores, split the lower staff into Bass and Chords so players
    // can practice root/counterbass lines without chord buttons.
    const staffDescriptors = Array.isArray(score.staves) && score.staves.length > 1 ? score.staves : [];
    const stradellaStaffId = Number.isInteger(score.stradellaStaffId) ? score.stradellaStaffId : null;
    const staffButtons = [];
    const roleButtons = [];
    if (staffDescriptors.length) {
      const staffGroup = document.createElement("div");
      staffGroup.className = "sheet-practice-bar__group";
      staffGroup.setAttribute("role", "group");
      staffGroup.setAttribute("aria-label", "Active staves");
      for (const desc of staffDescriptors) {
        if (stradellaStaffId !== null && desc.id === stradellaStaffId) {
          for (const item of [
            { role: "bass", label: "Bass", title: "Toggle Stradella single bass buttons" },
            { role: "chord", label: "Chords", title: "Toggle Stradella chord buttons" },
          ]) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "music-share-btn sheet-practice-staff-btn is-pressed";
            btn.textContent = item.label;
            btn.dataset.stradellaRole = item.role;
            btn.setAttribute("aria-pressed", "true");
            btn.title = item.title;
            on(btn, "click", () => {
              const prevMode = player.snapshot().mode;
              player.toggleRoleMute(item.role);
              const next = player.snapshot();
              if (prevMode === "recording" && next.mode === "live") {
                setStatus("Isolating parts uses live sound.");
              }
            });
            staffGroup.appendChild(btn);
            roleButtons.push({ btn, role: item.role });
          }
          continue;
        }
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "music-share-btn sheet-practice-staff-btn is-pressed";
        btn.textContent = desc.label;
        btn.dataset.staffId = String(desc.id);
        btn.setAttribute("aria-pressed", "true");
        btn.title = `Toggle ${desc.label} playback and highlight`;
        on(btn, "click", () => {
          const prevMode = player.snapshot().mode;
          player.toggleStaffMute(desc.id);
          const next = player.snapshot();
          if (prevMode === "recording" && next.mode === "live") {
            setStatus("Isolating staves uses live sound.");
          }
        });
        staffGroup.appendChild(btn);
        staffButtons.push({ btn, desc });
      }
      bar.appendChild(staffGroup);
    }

    // 3. Active loop seam controls (-1, span readout, +1, Show all), visible only when a loop is active.
    const rangeGroup = document.createElement("div");
    rangeGroup.className = "sheet-practice-bar__group sheet-practice-range";
    rangeGroup.setAttribute("role", "group");
    rangeGroup.setAttribute("aria-label", "Active passage");
    rangeGroup.hidden = true;

    const expandBefore = document.createElement("button");
    expandBefore.type = "button";
    expandBefore.className = "music-share-btn sheet-practice-range__btn";
    expandBefore.textContent = "−1";
    expandBefore.title = "Include 1 measure earlier";
    expandBefore.setAttribute("aria-label", "Include one measure earlier");

    const rangeLabel = document.createElement("span");
    rangeLabel.className = "sheet-practice-range__label";

    const expandAfter = document.createElement("button");
    expandAfter.type = "button";
    expandAfter.className = "music-share-btn sheet-practice-range__btn";
    expandAfter.textContent = "+1";
    expandAfter.title = "Include 1 measure later";
    expandAfter.setAttribute("aria-label", "Include one measure later");

    const clearBtn = document.createElement("button");
    clearBtn.type = "button";
    clearBtn.className = "music-share-btn sheet-practice-range__btn";
    clearBtn.textContent = "Show all";

    on(expandBefore, "click", () => {
      const st = player.snapshot();
      if (!st.loop.enabled || st.loop.start <= 1) return;
      const nextStart = st.loop.start - 1;
      player.setLoop(nextStart, st.loop.end, true);
      player.seek(nextStart);
    });
    on(expandAfter, "click", () => {
      const st = player.snapshot();
      if (!st.loop.enabled || st.loop.end >= st.count) return;
      player.setLoop(st.loop.start, st.loop.end + 1, true);
    });
    on(clearBtn, "click", () => {
      const st = player.snapshot();
      player.setLoop(1, st.count, false);
      setBracketMode(false);
      setStatus("");
    });

    rangeGroup.append(expandBefore, rangeLabel, expandAfter, clearBtn);
    bar.appendChild(rangeGroup);

    const scoreHelp = page.querySelector(".practice-score-help");
    if (sections.length || staffDescriptors.length || rangeGroup) {
      page.insertBefore(bar, scoreHelp || bridge.container);
    }

    function scrollToMeasure(pm) {
      const box = cachedBoxes.find((b) => b.playerMeasure === pm);
      const svg = bridge.container.querySelector("svg");
      if (!box || !svg) {
        bridge.container.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      const transportH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sheet-transport-height")) || 56;
      const svgRect = svg.getBoundingClientRect();
      const vb = svg.viewBox && svg.viewBox.baseVal;
      const intrinsicH = (vb && vb.height > 0 ? vb.height : svg.height?.baseVal?.value) || svgRect.height || 1;
      const scaleY = svgRect.height / intrinsicH;
      const top = window.scrollY + svgRect.top + box.y * scaleY - transportH - 36;
      window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    }

    function syncBarVisibility(state) {
      const isSubset = state.loop.enabled && (state.loop.start > 1 || state.loop.end < state.count);
      rangeGroup.hidden = !isSubset;
      if (isSubset) {
        rangeLabel.textContent = fmtSpan(state.loop.start, state.loop.end);
        expandBefore.disabled = state.loop.start <= 1;
        expandAfter.disabled = state.loop.end >= state.count;
      }
      for (const { btn, sec } of chipButtons) {
        const active = state.loop.enabled && state.loop.start === sec.start && state.loop.end === sec.end;
        btn.setAttribute("aria-pressed", String(active));
        btn.classList.toggle("is-pressed", active);
      }
      const mutedSet = new Set(state.mutedStaves || []);
      for (const { btn, desc } of staffButtons) {
        const active = !mutedSet.has(desc.id);
        btn.setAttribute("aria-pressed", String(active));
        btn.classList.toggle("is-pressed", active);
      }
      const mutedRoleSet = new Set(state.mutedRoles || []);
      for (const { btn, role } of roleButtons) {
        const active = !mutedRoleSet.has(role);
        btn.setAttribute("aria-pressed", String(active));
        btn.classList.toggle("is-pressed", active);
      }
      bar.hidden = !sections.length && !staffDescriptors.length && !isSubset;
    }

    const STRADELLA_CHORD_MIN_MIDI = 50;

    function findVfElement(container, vfId) {
      if (!container || !vfId) return null;
      const esc = typeof CSS !== "undefined" && CSS.escape ? CSS.escape : (s) => s.replace(/([^\w-])/g, "\\$1");
      return container.querySelector("#" + esc("vf-" + vfId)) || container.querySelector("#" + esc(vfId));
    }

    function pitchToMidi(pitch) {
      if (!pitch) return null;
      try {
        if (typeof pitch.getHalfTone === "function") return pitch.getHalfTone() + 12;
        const semitone = (pitch.FundamentalNote || 0) + (pitch.AccidentalHalfTones || 0);
        const notationOctave = (pitch.Octave || 0) + 3;
        return (notationOctave + 1) * 12 + semitone;
      } catch (_) {
        return null;
      }
    }

    function effectiveMuteState(state) {
      const mutedRoles = state.mutedRoles || [];
      const effectiveMutedStaves = [...(state.mutedStaves || [])];
      if (
        stradellaStaffId !== null &&
        mutedRoles.includes("bass") &&
        mutedRoles.includes("chord") &&
        !effectiveMutedStaves.includes(stradellaStaffId)
      ) {
        effectiveMutedStaves.push(stradellaStaffId);
      }
      return { effectiveMutedStaves, mutedRoles };
    }

    function applyDimMap(byElement) {
      for (const [el, entry] of byElement.entries()) {
        if (!entry.mutedHeads.length) continue;
        if (entry.mutedHeads.length === entry.total) {
          el.classList.add("sheet-stradella-dimmed");
        } else {
          for (const head of entry.mutedHeads) head?.classList.add("sheet-stradella-dimmed");
        }
      }
    }

    function applyStradellaRoleDimming(mutedRoles) {
      bridge.container.querySelectorAll(".sheet-stradella-dimmed").forEach((el) => {
        el.classList.remove("sheet-stradella-dimmed");
      });
      const roles = new Set(mutedRoles || []);
      // When both bass and chord are muted, the staff veil dims the entire LH band.
      if (!roles.size || (roles.has("bass") && roles.has("chord"))) return;
      if (!score.stradellaReadings || !score.stradellaReadings.size) return;
      const graphic = osmd.GraphicSheet || osmd.graphic;
      const byElement = new Map();
      for (const musicPage of (graphic && graphic.MusicPages) || []) {
        for (const system of musicPage.MusicSystems || []) {
          for (const line of system.StaffLines || []) {
            for (const measure of line.Measures || []) {
              for (const sentry of measure.staffEntries || []) {
                for (const gve of sentry.graphicalVoiceEntries || []) {
                  for (const gn of gve.notes || []) {
                    const sn = gn.sourceNote || gn.SourceNote;
                    const reading = sn && score.stradellaReadings.get(sn);
                    if (!reading) continue;
                    const vf = Array.isArray(gn.vfnote) ? gn.vfnote[0] : gn.vfnote;
                    const id = vf && vf.attrs && vf.attrs.id;
                    const el = findVfElement(bridge.container, id);
                    if (!el) continue;
                    let entry = byElement.get(el);
                    if (!entry) {
                      entry = { total: 0, mutedHeads: [] };
                      byElement.set(el, entry);
                    }
                    entry.total++;
                    if (roles.has(reading.role)) {
                      const heads = el.querySelectorAll(".vf-notehead");
                      entry.mutedHeads.push(heads[gn.vfnoteIndex || 0] || null);
                    }
                  }
                }
              }
            }
          }
        }
      }
      applyDimMap(byElement);
    }

    function applyExcerptDimming(view, effectiveMutedStaves, mutedRoles) {
      if (!view || !view.stage || !view.osmd) return;
      view.stage.querySelectorAll(".sheet-stradella-dimmed").forEach((el) => {
        el.classList.remove("sheet-stradella-dimmed");
      });
      const mutedStaffSet = new Set(effectiveMutedStaves || []);
      const roleSet = new Set(mutedRoles || []);
      if (!mutedStaffSet.size && !roleSet.size) return;
      const graphic = view.osmd.GraphicSheet || view.osmd.graphic;
      const staffMap = Array.isArray(view.staffMap) ? view.staffMap : null;
      const byElement = new Map();
      for (const musicPage of (graphic && graphic.MusicPages) || []) {
        for (const system of musicPage.MusicSystems || []) {
          for (const line of system.StaffLines || []) {
            for (const measure of line.Measures || []) {
              const localStaffId = Number.isInteger(measure.ParentStaff?.idInMusicSheet) ? measure.ParentStaff.idInMusicSheet : 0;
              const canonicalStaffId = staffMap && Number.isInteger(staffMap[localStaffId]) ? staffMap[localStaffId] : localStaffId;
              const staffMuted = mutedStaffSet.has(canonicalStaffId);
              const checkRoles = !staffMuted && stradellaStaffId !== null && canonicalStaffId === stradellaStaffId && roleSet.size > 0;
              if (!staffMuted && !checkRoles) continue;
              for (const sentry of measure.staffEntries || []) {
                for (const gve of sentry.graphicalVoiceEntries || []) {
                  for (const gn of gve.notes || []) {
                    const sn = gn.sourceNote || gn.SourceNote;
                    const isRest = !!(sn && (sn.isRestFlag === true || sn.IsRestFlag === true || (typeof sn.isRest === "function" && sn.isRest())));
                    if (isRest) continue;
                    const vf = Array.isArray(gn.vfnote) ? gn.vfnote[0] : gn.vfnote;
                    const id = vf && vf.attrs && vf.attrs.id;
                    const el = findVfElement(view.stage, id);
                    if (!el) continue;
                    let entry = byElement.get(el);
                    if (!entry) {
                      entry = { total: 0, mutedHeads: [] };
                      byElement.set(el, entry);
                    }
                    entry.total++;
                    let dim = staffMuted;
                    if (!dim && checkRoles) {
                      const midi = pitchToMidi(sn && (sn.Pitch || sn.pitch));
                      const role = midi !== null && midi >= STRADELLA_CHORD_MIN_MIDI ? "chord" : "bass";
                      dim = roleSet.has(role);
                    }
                    if (dim) {
                      const heads = el.querySelectorAll(".vf-notehead");
                      entry.mutedHeads.push(heads[gn.vfnoteIndex || 0] || null);
                    }
                  }
                }
              }
            }
          }
        }
      }
      applyDimMap(byElement);
    }

    function applyAllExcerptDimming(effectiveMutedStaves, mutedRoles) {
      for (const view of window.SheetExcerpts?.getViews?.() || []) {
        applyExcerptDimming(view, effectiveMutedStaves, mutedRoles);
      }
    }

    function renderOverlay() {
      const list = osmd.GraphicSheet && osmd.GraphicSheet.MeasureList;
      const svg = bridge.container.querySelector("svg");
      const host = (svg && svg.parentElement) || bridge.container;
      if (!list || !svg || !host) {
        layer.replaceChildren();
        cachedBoxes = [];
        return;
      }
      if (layer.parentElement !== host) {
        if (getComputedStyle(host).position === "static") host.style.position = "relative";
        host.appendChild(layer);
      }

      const svgRect = svg.getBoundingClientRect();
      const hostRect = host.getBoundingClientRect();
      const offX = svgRect.left - hostRect.left;
      const offY = svgRect.top - hostRect.top;
      const vb = svg.viewBox && svg.viewBox.baseVal;
      const hasViewBox = Boolean(vb && vb.width > 0 && vb.height > 0);
      // OSMD draws SVG viewBox in unzoomed coordinates (10 units per OSMD unit)
      // and applies Zoom via the rendered SVG width/height. Avoid double-scaling.
      const unit = hasViewBox ? 10 : 10 * (osmd.zoom || osmd.Zoom || 1);
      const sx = hasViewBox ? svgRect.width / vb.width : 1;
      const sy = hasViewBox ? svgRect.height / vb.height : 1;

      const state = player.snapshot();
      const { effectiveMutedStaves, mutedRoles } = effectiveMuteState(state);
      const layout = computeSpotlightLayout(list, {
        unit,
        loop: state.loop,
        mutedStaves: effectiveMutedStaves,
      });
      applyStradellaRoleDimming(mutedRoles);
      applyAllExcerptDimming(effectiveMutedStaves, mutedRoles);
      cachedBoxes = layout.boxes;

      const frag = document.createDocumentFragment();
      for (const v of layout.veils) {
        const div = document.createElement("div");
        div.className = "sheet-spotlight-veil";
        div.style.left = offX + v.x * sx + "px";
        div.style.top = offY + v.y * sy + "px";
        div.style.width = v.w * sx + "px";
        div.style.height = v.h * sy + "px";
        frag.appendChild(div);
      }
      for (const sv of layout.staffVeils) {
        const div = document.createElement("div");
        div.className = "sheet-spotlight-staff-veil";
        div.dataset.staff = String(sv.staff);
        div.style.left = offX + sv.x * sx + "px";
        div.style.top = offY + sv.y * sy + "px";
        div.style.width = sv.w * sx + "px";
        div.style.height = sv.h * sy + "px";
        frag.appendChild(div);
      }
      for (const br of layout.brackets) {
        const div = document.createElement("div");
        div.className = `sheet-spotlight-bracket sheet-spotlight-bracket--${br.kind}`;
        div.style.left = offX + (br.kind === "end" ? br.x * sx - 6 : br.x * sx) + "px";
        div.style.top = offY + br.y * sy + "px";
        div.style.height = br.h * sy + "px";
        frag.appendChild(div);
      }
      layer.replaceChildren(frag);
    }

    function measureFromClickEvent(event) {
      const svg = bridge.container.querySelector("svg");
      if (svg && cachedBoxes.length) {
        const rect = svg.getBoundingClientRect();
        const vb = svg.viewBox && svg.viewBox.baseVal;
        const intrinsicW = (vb && vb.width > 0 ? vb.width : svg.width?.baseVal?.value) || rect.width || 1;
        const intrinsicH = (vb && vb.height > 0 ? vb.height : svg.height?.baseVal?.value) || rect.height || 1;
        const sx = intrinsicW / (rect.width || 1);
        const sy = intrinsicH / (rect.height || 1);
        const localX = (event.clientX - rect.left) * sx;
        const localY = (event.clientY - rect.top) * sy;
        const hit = measureAtPoint(cachedBoxes, localX, localY);
        if (hit) return hit;
      }
      const resolved = bridge.resolveNoteAt(event.pageX, event.pageY, 180, event.target);
      return resolved?.measureIndex ?? null;
    }

    on(bracketBtn, "click", () => setBracketMode(!bracketMode));

    on(
      bridge.container,
      "click",
      (event) => {
        const shiftPick = event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey;
        if (!bracketMode && !shiftPick) return;
        const m = measureFromClickEvent(event);
        if (!m) return;
        event.preventDefault();
        event.stopPropagation();

        if (anchorMeasure === null) {
          anchorMeasure = m;
          player.setLoop(m, m, true);
          player.seek(m);
          setStatus(`Start ${fmtMeasure(m)} — click an end bar to bracket.`);
        } else {
          const lo = Math.min(anchorMeasure, m);
          const hi = Math.max(anchorMeasure, m);
          anchorMeasure = null;
          player.setLoop(lo, hi, true);
          player.seek(lo);
          setBracketMode(false);
          setStatus(`Focusing ${fmtSpan(lo, hi)}.`);
        }
      },
      { capture: true }
    );

    on(document, "keydown", (event) => {
      if (event.key !== "Escape") return;
      if (bracketMode) {
        setBracketMode(false);
        setStatus("");
        return;
      }
      if (!page.classList.contains("sheet-music-page--focus")) {
        const st = player.snapshot();
        if (st.loop.enabled && (st.loop.start > 1 || st.loop.end < st.count)) {
          player.setLoop(1, st.count, false);
          setStatus("");
        }
      }
    });

    let lastKey = "";
    const unsubscribe = player.subscribe((state) => {
      const key = `${state.loop.enabled}:${state.loop.start}:${state.loop.end}:${(state.mutedStaves || []).join(",")}:r:${(
        state.mutedRoles || []
      ).join(",")}`;
      if (key === lastKey) return;
      lastKey = key;
      syncBarVisibility(state);
      renderOverlay();
    });

    on(bridge.container, "sheet-render", () => {
      renderOverlay();
    });

    on(page, "sheet-excerpt-render", (event) => {
      const { effectiveMutedStaves, mutedRoles } = effectiveMuteState(player.snapshot());
      applyExcerptDimming(event.detail, effectiveMutedStaves, mutedRoles);
    });

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => renderOverlay()) : null;
    ro?.observe(bridge.container);

    syncBarVisibility(player.snapshot());
    renderOverlay();

    cleanupActive = () => {
      cleanupActive = () => {};
      ac.abort();
      unsubscribe();
      ro?.disconnect();
      setBracketMode(false);
      bridge.container.querySelectorAll(".sheet-stradella-dimmed").forEach((el) => el.classList.remove("sheet-stradella-dimmed"));
      for (const view of window.SheetExcerpts?.getViews?.() || []) {
        view.stage?.querySelectorAll(".sheet-stradella-dimmed").forEach((el) => el.classList.remove("sheet-stradella-dimmed"));
      }
      layer.remove();
      bar.remove();
    };
  }

  page.addEventListener("sheet-player-ready", mountSpotlight);
  if (window.SheetReader?.player) mountSpotlight();
})(typeof window !== "undefined" ? window : globalThis);
