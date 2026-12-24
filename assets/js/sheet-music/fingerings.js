/* Interactive pencil-style note fingerings for OSMD sheet music pages.
 *
 * Features:
 *   - Stable structural note keys ("m<measure>:s<staff>:n<ordinal>") that survive
 *     reload, zoom, responsive resize, and transposition.
 *   - Click-to-select + inline picker + fast keyboard entry (1-5 auto-advances
 *     along the same staff, U/_ toggles Stradella counterbass underline,
 *     0/Backspace/Delete clears, arrows navigate within/across staves, Esc exits).
 *   - Automatic per-score localStorage persistence + JSON Export/Import + Undo.
 *
 * Exposes window.SheetFingerings (and module.exports in Node) for unit testing.
 */
(function (root) {
  "use strict";

  const NOTE_KEY_RE = /^m(\d+):s(\d+):n(\d+)$/;
  const MARK_RE = /^([1-5])(_?)$/;
  const STORAGE_PREFIX = "sheet-fingerings:";

  function parseMark(raw) {
    if (!raw) return null;
    if (typeof raw === "string") {
      const m = MARK_RE.exec(raw.trim());
      return m ? { f: m[1], cb: m[2] === "_" } : null;
    }
    if (typeof raw === "object") {
      const f = String(raw.f ?? raw.finger ?? "").trim();
      if (!/^[1-5]$/.test(f)) return null;
      return { f, cb: Boolean(raw.cb || raw.underline || raw.counterbass) };
    }
    return null;
  }

  function formatMark(raw) {
    const parsed = parseMark(raw);
    if (!parsed) return null;
    return parsed.cb ? parsed.f + "_" : parsed.f;
  }

  function sanitizeMarks(input) {
    const out = {};
    if (!input || typeof input !== "object") return out;
    const source = input.marks && typeof input.marks === "object" && !Array.isArray(input.marks) ? input.marks : input;
    for (const [k, v] of Object.entries(source)) {
      if (!NOTE_KEY_RE.test(k)) continue;
      const formatted = formatMark(v);
      if (formatted) out[k] = formatted;
    }
    return out;
  }

  function marksEqual(a, b) {
    const ca = sanitizeMarks(a);
    const cb = sanitizeMarks(b);
    const ka = Object.keys(ca);
    const kb = Object.keys(cb);
    if (ka.length !== kb.length) return false;
    for (const k of ka) {
      if (ca[k] !== cb[k]) return false;
    }
    return true;
  }

  function resolveInitialMarks(storedRaw, defaultMarks) {
    const defaults = sanitizeMarks(defaultMarks);
    if (storedRaw === null || storedRaw === undefined) return { ...defaults };
    try {
      const parsed = typeof storedRaw === "string" ? JSON.parse(storedRaw) : storedRaw;
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return { ...defaults };
      return sanitizeMarks(parsed);
    } catch (_) {
      return { ...defaults };
    }
  }

  function serializeExport(marks, meta = {}) {
    const clean = sanitizeMarks(marks);
    const ordered = {};
    const keys = Object.keys(clean).sort((a, b) => {
      const ma = NOTE_KEY_RE.exec(a);
      const mb = NOTE_KEY_RE.exec(b);
      return Number(ma[1]) - Number(mb[1]) || Number(ma[2]) - Number(mb[2]) || Number(ma[3]) - Number(mb[3]);
    });
    for (const k of keys) ordered[k] = clean[k];
    return (
      JSON.stringify(
        {
          version: 1,
          path: meta.path || "",
          title: meta.title || "",
          updatedAt: meta.updatedAt || new Date().toISOString(),
          marks: ordered,
        },
        null,
        2
      ) + "\n"
    );
  }

  function indexGraphicalNotes(osmd, options = {}) {
    const graphic = osmd && (osmd.GraphicSheet || osmd.graphic);
    const measureOffset = Number.isInteger(options.measureOffset) ? options.measureOffset : 0;
    const staffMap = Array.isArray(options.staffMap) ? options.staffMap : null;
    const totalStaves = Number.isInteger(options.totalStaves) && options.totalStaves > 0 ? options.totalStaves : null;
    const buckets = new Map(); // "m:s" -> raw items
    let maxStaffId = 0;
    let sourceOrder = 0;

    for (const page of (graphic && graphic.MusicPages) || []) {
      for (const system of page.MusicSystems || []) {
        for (const line of system.StaffLines || []) {
          for (const measure of line.Measures || []) {
            const rawIdx = measure.parentSourceMeasure?.measureListIndex ?? measure.parentSourceMeasure?.MeasureListIndex;
            const localMeasureIndex = Number.isInteger(rawIdx)
              ? rawIdx
              : Math.max(0, (typeof measure.MeasureNumber === "number" ? measure.MeasureNumber : 1) - 1);
            const measureIndex = localMeasureIndex + measureOffset;
            const localStaffId = Number.isInteger(measure.ParentStaff?.idInMusicSheet) ? measure.ParentStaff.idInMusicSheet : 0;
            const staffId = staffMap && Number.isInteger(staffMap[localStaffId]) ? staffMap[localStaffId] : localStaffId;
            if (staffId > maxStaffId) maxStaffId = staffId;
            const ps = measure.PositionAndShape || measure.positionAndShape;
            const pos = ps && (ps.AbsolutePosition || ps.absolutePosition);
            const size = ps && (ps.Size || ps.size);
            const staffBox =
              pos && size && Number.isFinite(pos.y) && Number.isFinite(size.height) ? { y: pos.y, bottom: pos.y + Math.max(size.height, 4) } : null;

            for (const sentry of measure.staffEntries || []) {
              const beat =
                sentry.relInMeasureTimestamp?.RealValue ??
                sentry.relInMeasureTimestamp?.realValue ??
                sentry.sourceStaffEntry?.Timestamp?.RealValue ??
                0;
              for (const gve of sentry.graphicalVoiceEntries || []) {
                for (const gn of gve.notes || []) {
                  const sn = gn.sourceNote || gn.SourceNote;
                  const isRest = !!(sn && (sn.isRestFlag === true || sn.IsRestFlag === true || (typeof sn.isRest === "function" && sn.isRest())));
                  if (isRest) continue;
                  const pitch = sn && (sn.Pitch || sn.pitch);
                  if (!pitch) continue;
                  const pitchVal =
                    typeof pitch.getHalfTone === "function" ? pitch.getHalfTone() : (pitch.Octave || 0) * 12 + (pitch.FundamentalNote || 0);
                  const vf = Array.isArray(gn.vfnote) ? gn.vfnote[0] : gn.vfnote;
                  const vfId = vf && vf.attrs && vf.attrs.id ? String(vf.attrs.id) : null;
                  const bucketKey = `${measureIndex}:${staffId}`;
                  let list = buckets.get(bucketKey);
                  if (!list) {
                    list = [];
                    buckets.set(bucketKey, list);
                  }
                  list.push({
                    measureIndex,
                    staffId,
                    beat: Number.isFinite(beat) ? beat : 0,
                    pitchVal: Number.isFinite(pitchVal) ? pitchVal : 0,
                    sourceOrder: sourceOrder++,
                    vfId,
                    vfnoteIndex: Number.isInteger(gn.vfnoteIndex) ? gn.vfnoteIndex : 0,
                    staffBox,
                    sourceNote: sn,
                  });
                }
              }
            }
          }
        }
      }
    }

    const entries = [];
    const byKey = new Map();
    const byStaff = new Map();
    const byVf = new Map(); // elementId -> entry[]

    const sortedBucketKeys = [...buckets.keys()].sort((a, b) => {
      const [ma, sa] = a.split(":").map(Number);
      const [mb, sb] = b.split(":").map(Number);
      return ma - mb || sa - sb;
    });

    for (const bk of sortedBucketKeys) {
      const items = buckets.get(bk);
      items.sort((a, b) => a.beat - b.beat || a.pitchVal - b.pitchVal || a.sourceOrder - b.sourceOrder);
      items.forEach((item, ordinal) => {
        const key = `m${item.measureIndex}:s${item.staffId}:n${ordinal}`;
        const entry = { ...item, ordinal, key };
        entries.push(entry);
        byKey.set(key, entry);
        let staffList = byStaff.get(entry.staffId);
        if (!staffList) {
          staffList = [];
          byStaff.set(entry.staffId, staffList);
        }
        staffList.push(entry);
        if (entry.vfId) {
          for (const domId of [entry.vfId, "vf-" + entry.vfId]) {
            let list = byVf.get(domId);
            if (!list) {
              list = [];
              byVf.set(domId, list);
            }
            list.push(entry);
          }
        }
      });
    }

    if (totalStaves !== null) {
      maxStaffId = Math.max(maxStaffId, totalStaves - 1);
    }
    return { entries, byKey, byStaff, byVf, maxStaffId };
  }

  function findAdjacentNote(index, currentKey, direction, shouldSkip) {
    if (!index || !currentKey) return null;
    const cur = index.byKey.get(currentKey);
    if (!cur) return null;
    if (direction === "next" || direction === "prev") {
      const staffList = index.byStaff.get(cur.staffId) || [];
      const pos = staffList.indexOf(cur);
      if (pos < 0) return null;
      const step = direction === "next" ? 1 : -1;
      for (let i = pos + step; i >= 0 && i < staffList.length; i += step) {
        if (!shouldSkip || !shouldSkip(staffList[i])) return staffList[i].key;
      }
      return null;
    }
    if (direction === "up" || direction === "down") {
      const staffIds = [...index.byStaff.keys()].sort((a, b) => a - b);
      const sPos = staffIds.indexOf(cur.staffId);
      const targetStaffId = staffIds[sPos + (direction === "down" ? 1 : -1)];
      if (targetStaffId === undefined) return null;
      const candidates = index.byStaff.get(targetStaffId) || [];
      let best = null;
      let bestDist = Infinity;
      for (const c of candidates) {
        const dist = Math.abs(c.measureIndex - cur.measureIndex) * 100 + Math.abs(c.beat - cur.beat);
        if (dist < bestDist) {
          bestDist = dist;
          best = c;
        }
      }
      return best ? best.key : null;
    }
    return null;
  }

  function computeMarkPositions(items, maxStaffId) {
    // items: [{ key, staffId, x, noteTop, noteBottom, staffTop, staffBottom, pitchVal }]
    // Group simultaneous notes at the same staff + near-identical x so chord fingerings stack cleanly.
    const groups = [];
    for (const item of items) {
      const match = groups.find((g) => g.staffId === item.staffId && Math.abs(g.x - item.x) <= 6 && Math.abs(g.staffTop - item.staffTop) <= 12);
      if (match) match.items.push(item);
      else groups.push({ staffId: item.staffId, x: item.x, staffTop: item.staffTop, items: [item] });
    }
    const LINE_STEP = 14;
    const out = [];
    for (const g of groups) {
      const isBottomStaff = maxStaffId > 0 && g.staffId === maxStaffId;
      // On bottom (LH) staff place below; on upper/single staves place above.
      // For stacked chords: LH orders highest pitch closest to staff, lowest furthest down;
      // RH orders lowest pitch closest to staff, highest furthest up.
      const ordered = g.items.slice().sort((a, b) => (isBottomStaff ? b.pitchVal - a.pitchVal : a.pitchVal - b.pitchVal));
      const baseBottom = Math.max(...ordered.map((it) => Math.max(it.staffBottom + 3, it.noteBottom + 3)));
      const baseTop = Math.min(...ordered.map((it) => Math.min(it.staffTop - 16, it.noteTop - 16)));
      ordered.forEach((it, idx) => {
        out.push({
          key: it.key,
          x: it.x,
          y: isBottomStaff ? baseBottom + idx * LINE_STEP : baseTop - idx * LINE_STEP,
          placement: isBottomStaff ? "below" : "above",
        });
      });
    }
    return out;
  }

  const exported = {
    NOTE_KEY_RE,
    parseMark,
    formatMark,
    sanitizeMarks,
    marksEqual,
    resolveInitialMarks,
    serializeExport,
    indexGraphicalNotes,
    findAdjacentNote,
    computeMarkPositions,
  };
  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  }
  if (typeof window === "undefined" || typeof document === "undefined") return;
  root.SheetFingerings = exported;

  const page = document.querySelector(".sheet-reader");
  const bridge = window.__sheetMusic;
  if (!page || !bridge) return;

  const toggleBtn = document.getElementById("osmd-fingering-toggle");
  const storageKey = () => STORAGE_PREFIX + location.pathname;

  function loadDefaultMarks() {
    const el = document.getElementById("sheet-default-fingerings");
    if (!el || !el.textContent) return {};
    try {
      return sanitizeMarks(JSON.parse(el.textContent));
    } catch (_) {
      return {};
    }
  }

  function loadMarks(defaultMarks) {
    try {
      return resolveInitialMarks(localStorage.getItem(storageKey()), defaultMarks);
    } catch (_) {
      return sanitizeMarks(defaultMarks);
    }
  }

  function saveMarks(marks, defaultMarks) {
    try {
      const clean = sanitizeMarks(marks);
      const hasDefaults = defaultMarks && Object.keys(defaultMarks).length > 0;
      if (hasDefaults) {
        if (marksEqual(clean, defaultMarks)) localStorage.removeItem(storageKey());
        else localStorage.setItem(storageKey(), JSON.stringify(clean));
      } else if (Object.keys(clean).length) {
        localStorage.setItem(storageKey(), JSON.stringify(clean));
      } else {
        localStorage.removeItem(storageKey());
      }
    } catch (_) {}
  }

  let cleanupActive = () => {};

  function mountFingerings() {
    cleanupActive();
    if (!bridge.osmd || !bridge.container) return;

    const ac = new AbortController();
    const on = (target, type, fn, opts = {}) => target?.addEventListener(type, fn, { ...opts, signal: ac.signal });

    let disposed = false;
    let rafId = null;
    const defaultMarks = loadDefaultMarks();
    const hasDefaults = Object.keys(defaultMarks).length > 0;
    const persistMarks = (next) => saveMarks(next, defaultMarks);
    let marks = loadMarks(defaultMarks);
    let undoSnapshot = null;
    let editMode = false;
    let selectedKey = null;
    let lastAnnotatedKey = null;

    if (toggleBtn) toggleBtn.hidden = false;

    const statusEl = page.querySelector("[data-practice-status]") || document.getElementById("osmd-status");
    const setStatus = (msg) => {
      if (statusEl) statusEl.textContent = msg;
    };

    const makeMarkLayer = () => {
      const layer = document.createElement("div");
      layer.className = "sheet-fingering-layer";
      layer.setAttribute("aria-hidden", "true");
      return layer;
    };

    // Display layer (rendered below spotlight veils so inactive measures dim cleanly).
    const markLayer = makeMarkLayer();
    const mainView = {
      isMain: true,
      container: bridge.container,
      excerptEl: null,
      osmd: bridge.osmd,
      measureOffset: 0,
      staffMap: null,
      totalStaves: null,
      noteIndex: indexGraphicalNotes(bridge.osmd),
      markLayer,
    };
    const excerptViews = new Map();
    let activeView = mainView;
    const allViews = () => [mainView, ...excerptViews.values()];

    // Interactive editor overlay layer (selection box + floating inline picker on top).
    const editorLayer = document.createElement("div");
    editorLayer.className = "sheet-fingering-editor-layer";

    const targetRing = document.createElement("div");
    targetRing.className = "sheet-fingering-target";
    targetRing.hidden = true;

    const popover = document.createElement("div");
    popover.className = "sheet-fingering-popover";
    popover.setAttribute("role", "group");
    popover.setAttribute("aria-label", "Pick finger for selected note");
    popover.hidden = true;

    const popButtons = new Map();
    for (const d of ["1", "2", "3", "4", "5"]) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "sheet-fingering-popover__btn";
      b.textContent = d;
      b.dataset.finger = d;
      b.setAttribute("aria-label", "Finger " + d);
      on(b, "click", (e) => {
        e.stopPropagation();
        applyDigit(d, { advance: true });
      });
      popover.appendChild(b);
      popButtons.set(d, b);
    }

    const popCb = document.createElement("button");
    popCb.type = "button";
    popCb.className = "sheet-fingering-popover__btn sheet-fingering-popover__cb";
    popCb.textContent = "CB";
    popCb.title = "Toggle counterbass underline (U)";
    popCb.setAttribute("aria-label", "Toggle counterbass underline");
    popCb.setAttribute("aria-pressed", "false");
    on(popCb, "click", (e) => {
      e.stopPropagation();
      toggleCounterbass();
    });
    popover.appendChild(popCb);

    const popClear = document.createElement("button");
    popClear.type = "button";
    popClear.className = "sheet-fingering-popover__btn sheet-fingering-popover__clear";
    popClear.textContent = "×";
    popClear.title = "Clear note fingering (0 or Delete)";
    popClear.setAttribute("aria-label", "Clear note fingering");
    on(popClear, "click", (e) => {
      e.stopPropagation();
      clearSelectedMark();
    });
    popover.appendChild(popClear);

    editorLayer.append(targetRing, popover);

    // Compact Fingering editing strip (hidden when editMode is off).
    const bar = document.createElement("div");
    bar.className = "sheet-fingering-bar";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "Fingering annotations");
    bar.hidden = true;

    const entryGroup = document.createElement("div");
    entryGroup.className = "sheet-fingering-bar__group";
    entryGroup.setAttribute("role", "group");
    entryGroup.setAttribute("aria-label", "Assign finger");

    const barDigitButtons = new Map();
    for (const d of ["1", "2", "3", "4", "5"]) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "music-share-btn sheet-fingering-bar__digit";
      b.textContent = d;
      b.dataset.finger = d;
      b.title = `Assign finger ${d} and move to next note`;
      on(b, "click", () => applyDigit(d, { advance: true }));
      entryGroup.appendChild(b);
      barDigitButtons.set(d, b);
    }

    const barCbBtn = document.createElement("button");
    barCbBtn.type = "button";
    barCbBtn.className = "music-share-btn sheet-fingering-bar__cb";
    barCbBtn.textContent = "CB";
    barCbBtn.title = "Toggle counterbass underline (U)";
    barCbBtn.setAttribute("aria-pressed", "false");
    on(barCbBtn, "click", () => toggleCounterbass());
    entryGroup.appendChild(barCbBtn);

    const barClearNoteBtn = document.createElement("button");
    barClearNoteBtn.type = "button";
    barClearNoteBtn.className = "music-share-btn";
    barClearNoteBtn.textContent = "Clear note";
    barClearNoteBtn.title = "Clear selected note fingering (0 or Delete)";
    on(barClearNoteBtn, "click", () => clearSelectedMark());
    entryGroup.appendChild(barClearNoteBtn);

    const ioGroup = document.createElement("div");
    ioGroup.className = "sheet-fingering-bar__group sheet-fingering-bar__io";
    ioGroup.setAttribute("role", "group");
    ioGroup.setAttribute("aria-label", "Save and manage fingerings");

    const countEl = document.createElement("span");
    countEl.className = "sheet-fingering-bar__count";

    const exportBtn = document.createElement("button");
    exportBtn.type = "button";
    exportBtn.className = "music-share-btn";
    exportBtn.textContent = "Export";
    exportBtn.title = "Download fingerings as JSON";

    const importBtn = document.createElement("button");
    importBtn.type = "button";
    importBtn.className = "music-share-btn";
    importBtn.textContent = "Import";
    importBtn.title = "Load fingerings from a JSON file";

    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = "application/json,.json";
    fileInput.hidden = true;

    const clearAllBtn = document.createElement("button");
    clearAllBtn.type = "button";
    clearAllBtn.className = "music-share-btn";
    clearAllBtn.textContent = "Clear all";

    const resetDefaultsBtn = document.createElement("button");
    resetDefaultsBtn.type = "button";
    resetDefaultsBtn.className = "music-share-btn";
    resetDefaultsBtn.textContent = "Reset defaults";
    resetDefaultsBtn.title = "Restore this score’s default fingerings";
    resetDefaultsBtn.hidden = true;

    const undoBtn = document.createElement("button");
    undoBtn.type = "button";
    undoBtn.className = "music-share-btn";
    undoBtn.textContent = "Undo";
    undoBtn.hidden = true;

    const doneBtn = document.createElement("button");
    doneBtn.type = "button";
    doneBtn.className = "music-share-btn";
    doneBtn.textContent = "Done";

    ioGroup.append(countEl, exportBtn, importBtn, fileInput, clearAllBtn, resetDefaultsBtn, undoBtn, doneBtn);

    const hintEl = document.createElement("p");
    hintEl.className = "sheet-fingering-bar__hint";
    hintEl.textContent = "Click any note, then press 1–5 (U underline, ←/→ move along staff, 0 clear, Esc done).";

    bar.append(entryGroup, ioGroup, hintEl);

    const scoreHelp = page.querySelector(".practice-score-help");
    page.insertBefore(bar, scoreHelp || bridge.container);

    function syncToolbarAndBar() {
      const n = Object.keys(marks).length;
      const toggleTitle = n ? `Annotate note fingerings (${n} saved)` : "Annotate note fingerings";
      if (toggleBtn) {
        toggleBtn.setAttribute("aria-pressed", String(editMode));
        toggleBtn.setAttribute("data-pressed", String(editMode));
        toggleBtn.classList.toggle("is-pressed", editMode);
        toggleBtn.title = toggleTitle;
      }
      document.querySelectorAll("[data-excerpt-fingering-toggle]").forEach((btn) => {
        btn.setAttribute("aria-pressed", String(editMode));
        btn.setAttribute("data-pressed", String(editMode));
        btn.classList.toggle("is-pressed", editMode);
        btn.title = toggleTitle;
      });
      bar.hidden = !editMode;
      for (const view of allViews()) {
        view.container.classList.toggle("sheet-music-container--fingering", editMode);
      }
      countEl.textContent = n === 1 ? "1 mark" : `${n} marks`;
      exportBtn.disabled = n === 0;
      clearAllBtn.disabled = n === 0;
      resetDefaultsBtn.hidden = !hasDefaults || marksEqual(marks, defaultMarks);
      undoBtn.hidden = !undoSnapshot;

      const curMark = selectedKey ? parseMark(marks[selectedKey]) : null;
      const hasSelection = Boolean(selectedKey && activeView.noteIndex.byKey.has(selectedKey));
      for (const [d, b] of barDigitButtons.entries()) {
        b.disabled = !hasSelection;
        b.classList.toggle("is-pressed", curMark?.f === d);
      }
      for (const [d, b] of popButtons.entries()) {
        b.classList.toggle("is-pressed", curMark?.f === d);
      }
      const cbOn = Boolean(curMark?.cb);
      barCbBtn.disabled = !curMark && !parseMark(marks[lastAnnotatedKey]);
      barCbBtn.classList.toggle("is-pressed", cbOn);
      barCbBtn.setAttribute("aria-pressed", String(cbOn));
      popCb.disabled = !curMark;
      popCb.classList.toggle("is-pressed", cbOn);
      popCb.setAttribute("aria-pressed", String(cbOn));
      barClearNoteBtn.disabled = !curMark;
      popClear.disabled = !curMark;
    }

    function findVfElement(container, vfId) {
      if (!container || !vfId) return null;
      const esc = typeof CSS !== "undefined" && CSS.escape ? CSS.escape : (s) => s.replace(/([^\w-])/g, "\\$1");
      return container.querySelector("#" + esc("vf-" + vfId)) || container.querySelector("#" + esc(vfId));
    }

    function hostAndMetricsFor(view) {
      const svg = view.container.querySelector("svg");
      const host = (svg && svg.parentElement) || view.container;
      if (!svg || !host) return null;
      if (getComputedStyle(host).position === "static") host.style.position = "relative";
      if (view.markLayer.parentElement !== host) host.appendChild(view.markLayer);
      const svgRect = svg.getBoundingClientRect();
      const hostRect = host.getBoundingClientRect();
      if (svgRect.width <= 0 || svgRect.height <= 0) return null;
      const vb = svg.viewBox && svg.viewBox.baseVal;
      const hasViewBox = Boolean(vb && vb.width > 0 && vb.height > 0);
      const unit = hasViewBox ? 10 : 10 * (view.osmd.zoom || view.osmd.Zoom || 1);
      const sy = hasViewBox ? svgRect.height / vb.height : 1;
      const offY = svgRect.top - hostRect.top;
      return { svg, host, hostRect, unit, sy, offY };
    }

    function headElementFor(view, entry) {
      if (!view || !entry || !entry.vfId) return null;
      const el = findVfElement(view.container, entry.vfId);
      if (!el) return null;
      const heads = el.querySelectorAll(".vf-notehead");
      return heads[entry.vfnoteIndex] || heads[0] || el;
    }

    function isEntryDimmed(view, entry) {
      const head = headElementFor(view, entry);
      return Boolean(head && (head.classList.contains("sheet-stradella-dimmed") || head.closest(".sheet-stradella-dimmed")));
    }

    function renderViewMarks(view) {
      const metrics = hostAndMetricsFor(view);
      if (!metrics) {
        view.markLayer.replaceChildren();
        return null;
      }
      const { hostRect, unit, sy, offY } = metrics;
      const positionedInput = [];
      const dimByKey = new Map();

      for (const [k] of Object.entries(marks)) {
        const entry = view.noteIndex.byKey.get(k);
        if (!entry) continue;
        const head = headElementFor(view, entry);
        if (!head) continue;
        const r = head.getBoundingClientRect();
        if (r.width <= 0 && r.height <= 0) continue;
        const noteTop = r.top - hostRect.top;
        const noteBottom = r.bottom - hostRect.top;
        const staffTop = entry.staffBox ? offY + entry.staffBox.y * unit * sy : noteTop - 8;
        const staffBottom = entry.staffBox ? offY + entry.staffBox.bottom * unit * sy : noteBottom + 8;
        positionedInput.push({
          key: k,
          staffId: entry.staffId,
          x: r.left - hostRect.left + r.width / 2,
          noteTop,
          noteBottom,
          staffTop,
          staffBottom,
          pitchVal: entry.pitchVal,
        });
        dimByKey.set(k, Boolean(head.classList.contains("sheet-stradella-dimmed") || head.closest(".sheet-stradella-dimmed")));
      }

      const positions = computeMarkPositions(positionedInput, view.noteIndex.maxStaffId);
      const frag = document.createDocumentFragment();
      for (const pos of positions) {
        const parsed = parseMark(marks[pos.key]);
        if (!parsed) continue;
        const span = document.createElement("span");
        span.className = "sheet-fingering-mark";
        if (parsed.cb) span.classList.add("sheet-fingering-mark--cb");
        if (dimByKey.get(pos.key)) span.classList.add("is-dimmed");
        if (editMode && pos.key === selectedKey) span.classList.add("is-selected");
        span.dataset.noteKey = pos.key;
        span.textContent = parsed.f;
        span.style.left = pos.x + "px";
        span.style.top = pos.y + "px";
        frag.appendChild(span);
      }
      view.markLayer.replaceChildren(frag);
      return metrics;
    }

    function renderSelection(cachedMetrics) {
      if (!editMode || !selectedKey) {
        targetRing.hidden = true;
        popover.hidden = true;
        return;
      }
      const metrics = cachedMetrics || hostAndMetricsFor(activeView);
      const entry = activeView.noteIndex.byKey.get(selectedKey);
      const head = headElementFor(activeView, entry);
      if (!metrics || !entry || !head) {
        targetRing.hidden = true;
        popover.hidden = true;
        return;
      }
      if (editorLayer.parentElement !== metrics.host) metrics.host.appendChild(editorLayer);
      const { hostRect } = metrics;
      const r = head.getBoundingClientRect();
      const left = r.left - hostRect.left;
      const top = r.top - hostRect.top;
      const pad = 4;
      targetRing.hidden = false;
      targetRing.style.left = left - pad + "px";
      targetRing.style.top = top - pad + "px";
      targetRing.style.width = Math.max(10, r.width) + pad * 2 + "px";
      targetRing.style.height = Math.max(10, r.height) + pad * 2 + "px";

      popover.hidden = false;
      const popW = popover.offsetWidth || 210;
      const popH = popover.offsetHeight || 34;
      const desiredLeft = left + r.width / 2 - popW / 2;
      const maxLeft = Math.max(4, hostRect.width - popW - 4);
      popover.style.left = Math.max(4, Math.min(maxLeft, desiredLeft)) + "px";
      const isBottomStaff = activeView.noteIndex.maxStaffId > 0 && entry.staffId === activeView.noteIndex.maxStaffId;
      const placeBelow = !isBottomStaff ? top - popH - 12 < 0 : top + r.height + 24 + popH <= hostRect.height;
      popover.style.top = (placeBelow ? top + r.height + 24 : Math.max(4, top - popH - 12)) + "px";
    }

    function renderMarks() {
      if (disposed) return;
      let activeMetrics = null;
      for (const view of allViews()) {
        const m = renderViewMarks(view);
        if (view === activeView) activeMetrics = m;
      }
      renderSelection(activeMetrics);
    }

    function selectNote(key, { view = activeView, scroll = false } = {}) {
      activeView = view || mainView;
      selectedKey = key && activeView.noteIndex.byKey.has(key) ? key : null;
      syncToolbarAndBar();
      renderMarks();
      if (scroll && selectedKey) {
        const head = headElementFor(activeView, activeView.noteIndex.byKey.get(selectedKey));
        if (head) {
          const r = head.getBoundingClientRect();
          if (r.top < 72 || r.bottom > window.innerHeight - 100) {
            head.scrollIntoView({ behavior: "smooth", block: "center" });
          }
        }
      }
    }

    function setEditMode(onFlag, { silent = false } = {}) {
      editMode = Boolean(onFlag);
      if (editMode) {
        if (!silent) page.dispatchEvent(new CustomEvent("sheet-mode-change", { detail: { mode: "fingering" } }));
        setStatus("Click a note on the score or an excerpt to assign a finger (1–5, U underline, Esc done).");
      } else {
        selectedKey = null;
        lastAnnotatedKey = null;
        setStatus("");
      }
      syncToolbarAndBar();
      renderMarks();
    }

    function applyDigit(digit, { advance = true } = {}) {
      if (!selectedKey || !activeView.noteIndex.byKey.has(selectedKey)) return;
      const existing = parseMark(marks[selectedKey]);
      const formatted = formatMark({ f: digit, cb: existing ? existing.cb : false });
      if (!formatted) return;
      undoSnapshot = null;
      marks = { ...marks, [selectedKey]: formatted };
      lastAnnotatedKey = selectedKey;
      persistMarks(marks);
      if (advance) {
        const nextKey = findAdjacentNote(activeView.noteIndex, selectedKey, "next", (e) => isEntryDimmed(activeView, e));
        if (nextKey) {
          selectNote(nextKey, { view: activeView, scroll: true });
          return;
        }
      }
      syncToolbarAndBar();
      renderMarks();
    }

    function toggleCounterbass() {
      const targetKey = selectedKey && marks[selectedKey] ? selectedKey : lastAnnotatedKey && marks[lastAnnotatedKey] ? lastAnnotatedKey : null;
      if (!targetKey) return;
      const parsed = parseMark(marks[targetKey]);
      if (!parsed) return;
      undoSnapshot = null;
      marks = { ...marks, [targetKey]: formatMark({ f: parsed.f, cb: !parsed.cb }) };
      persistMarks(marks);
      syncToolbarAndBar();
      renderMarks();
    }

    function clearSelectedMark() {
      if (!selectedKey) return;
      if (marks[selectedKey]) {
        undoSnapshot = null;
        const next = { ...marks };
        delete next[selectedKey];
        marks = next;
        persistMarks(marks);
        syncToolbarAndBar();
        renderMarks();
        return true;
      }
      return false;
    }

    function findClickedNoteEntry(view, event) {
      const stavenote = event.target.closest?.(".vf-stavenote");
      if (stavenote && stavenote.id && view.noteIndex.byVf.has(stavenote.id)) {
        const candidates = view.noteIndex.byVf.get(stavenote.id);
        if (candidates.length === 1) return candidates[0];
        let best = candidates[0];
        let bestDist = Infinity;
        for (const c of candidates) {
          const head = headElementFor(view, c);
          if (!head) continue;
          const r = head.getBoundingClientRect();
          const d = Math.hypot(event.clientX - (r.left + r.width / 2), event.clientY - (r.top + r.height / 2));
          if (d < bestDist) {
            bestDist = d;
            best = c;
          }
        }
        return best;
      }
      // Fallback: nearest rendered notehead within 36px of click point.
      let best = null;
      let bestDist = 36;
      for (const entry of view.noteIndex.entries) {
        const head = headElementFor(view, entry);
        if (!head) continue;
        const r = head.getBoundingClientRect();
        if (r.width <= 0 && r.height <= 0) continue;
        const d = Math.hypot(event.clientX - (r.left + r.width / 2), event.clientY - (r.top + r.height / 2));
        if (d < bestDist) {
          bestDist = d;
          best = entry;
        }
      }
      return best;
    }

    function handleViewClick(view, event) {
      if (!editMode) return;
      if (event.target.closest?.(".sheet-fingering-popover")) return;
      const entry = findClickedNoteEntry(view, event);
      event.preventDefault();
      event.stopPropagation();
      if (entry) {
        selectNote(entry.key, { view });
      } else {
        selectNote(null, { view });
      }
    }

    on(toggleBtn, "click", () => setEditMode(!editMode));
    on(doneBtn, "click", () => setEditMode(false));

    on(page, "sheet-mode-change", (event) => {
      if (event.detail?.mode !== "fingering" && editMode) setEditMode(false, { silent: true });
    });

    on(exportBtn, "click", () => {
      const count = Object.keys(marks).length;
      if (!count) return;
      const slug =
        location.pathname
          .replace(/^\/+|\/+$/g, "")
          .split("/")
          .pop() || "score";
      const title = document.querySelector("h1")?.textContent?.trim() || document.title || slug;
      const json = serializeExport(marks, { path: location.pathname, title });
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${slug}-fingerings.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatus(`Exported ${count} ${count === 1 ? "fingering" : "fingerings"}.`);
    });

    on(importBtn, "click", () => {
      fileInput.value = "";
      fileInput.click();
    });

    on(fileInput, "change", async () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        const imported = sanitizeMarks(parsed);
        const count = Object.keys(imported).length;
        if (!count) {
          setStatus("No valid fingerings found in that JSON file.");
          return;
        }
        undoSnapshot = { ...marks };
        marks = { ...marks, ...imported };
        persistMarks(marks);
        syncToolbarAndBar();
        renderMarks();
        setStatus(`Imported ${count} ${count === 1 ? "fingering" : "fingerings"}.`);
      } catch (_) {
        setStatus("Could not read fingerings JSON file.");
      }
    });

    on(clearAllBtn, "click", () => {
      const count = Object.keys(marks).length;
      if (!count) return;
      undoSnapshot = { ...marks };
      marks = {};
      persistMarks(marks);
      syncToolbarAndBar();
      renderMarks();
      setStatus(`Cleared ${count} ${count === 1 ? "fingering" : "fingerings"}. Click Undo to restore.`);
    });

    on(resetDefaultsBtn, "click", () => {
      if (!hasDefaults || marksEqual(marks, defaultMarks)) return;
      undoSnapshot = { ...marks };
      marks = { ...defaultMarks };
      persistMarks(marks);
      syncToolbarAndBar();
      renderMarks();
      setStatus("Restored default fingerings. Click Undo to revert.");
    });

    on(undoBtn, "click", () => {
      if (!undoSnapshot) return;
      marks = { ...undoSnapshot };
      undoSnapshot = null;
      persistMarks(marks);
      syncToolbarAndBar();
      renderMarks();
      setStatus("Restored fingerings.");
    });

    on(bridge.container, "click", (event) => handleViewClick(mainView, event), { capture: true });

    on(document, "click", (event) => {
      const btn = event.target?.closest?.("[data-excerpt-fingering-toggle]");
      if (!btn) return;
      setEditMode(!editMode);
    });

    on(
      document,
      "keydown",
      (event) => {
        if (!editMode) return;
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.target && event.target.closest?.("input, textarea, select, [contenteditable]")) return;
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          setEditMode(false);
          return;
        }
        if (/^[1-5]$/.test(event.key) && selectedKey) {
          event.preventDefault();
          event.stopPropagation();
          applyDigit(event.key, { advance: true });
          return;
        }
        if (
          (event.key === "u" || event.key === "U" || event.key === "_" || event.key === "c" || event.key === "C") &&
          (selectedKey || lastAnnotatedKey)
        ) {
          event.preventDefault();
          event.stopPropagation();
          toggleCounterbass();
          return;
        }
        if ((event.key === "0" || event.key === "Delete" || event.key === "Backspace") && selectedKey) {
          event.preventDefault();
          event.stopPropagation();
          const cleared = clearSelectedMark();
          if (!cleared && event.key === "Backspace") {
            const prevKey = findAdjacentNote(activeView.noteIndex, selectedKey, "prev", (e) => isEntryDimmed(activeView, e));
            if (prevKey) selectNote(prevKey, { view: activeView, scroll: true });
          }
          return;
        }
        const dir = { ArrowRight: "next", ArrowLeft: "prev", ArrowUp: "up", ArrowDown: "down" }[event.key];
        if (dir && selectedKey) {
          event.preventDefault();
          event.stopPropagation();
          const nextKey = findAdjacentNote(
            activeView.noteIndex,
            selectedKey,
            dir,
            dir === "next" || dir === "prev" ? (e) => isEntryDimmed(activeView, e) : null
          );
          if (nextKey) selectNote(nextKey, { view: activeView, scroll: true });
        }
      },
      { capture: true }
    );

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => renderMarks()) : null;
    ro?.observe(bridge.container);

    function registerExcerptView(detail) {
      if (!detail || !detail.el || !detail.stage || !detail.osmd) return;
      const indexOpts = {
        measureOffset: detail.measureOffset,
        staffMap: detail.staffMap,
        totalStaves: detail.totalStaves,
      };
      let view = excerptViews.get(detail.el);
      if (view) {
        view.osmd = detail.osmd;
        view.container = detail.stage;
        view.measureOffset = detail.measureOffset;
        view.staffMap = detail.staffMap;
        view.totalStaves = detail.totalStaves;
        view.noteIndex = indexGraphicalNotes(detail.osmd, indexOpts);
      } else {
        view = {
          isMain: false,
          container: detail.stage,
          excerptEl: detail.el,
          osmd: detail.osmd,
          measureOffset: detail.measureOffset,
          staffMap: detail.staffMap,
          totalStaves: detail.totalStaves,
          noteIndex: indexGraphicalNotes(detail.osmd, indexOpts),
          markLayer: makeMarkLayer(),
        };
        excerptViews.set(detail.el, view);
        on(detail.stage, "click", (event) => handleViewClick(view, event), { capture: true });
        ro?.observe(detail.stage);
      }
      if (activeView === view && selectedKey && !view.noteIndex.byKey.has(selectedKey)) {
        selectedKey = null;
      }
      syncToolbarAndBar();
      const metrics = renderViewMarks(view);
      if (activeView === view) renderSelection(metrics);
    }

    on(page, "sheet-excerpt-render", (event) => {
      registerExcerptView(event.detail);
    });

    on(bridge.container, "sheet-render", () => {
      mainView.noteIndex = indexGraphicalNotes(bridge.osmd);
      if (activeView === mainView && selectedKey && !mainView.noteIndex.byKey.has(selectedKey)) {
        selectedKey = null;
      }
      syncToolbarAndBar();
      renderMarks();
    });

    // Keep dimmed fingering state in sync when Stradella Bass/Chords toggles change.
    const unsubPlayer = window.SheetReader?.player?.subscribe?.(() => {
      if (disposed || rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        renderMarks();
      });
    });

    for (const viewDetail of window.SheetExcerpts?.getViews?.() || []) {
      registerExcerptView(viewDetail);
    }

    syncToolbarAndBar();
    renderMarks();

    cleanupActive = () => {
      cleanupActive = () => {};
      disposed = true;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      ac.abort();
      unsubPlayer?.();
      ro?.disconnect();
      setEditMode(false, { silent: true });
      for (const view of allViews()) {
        view.container.classList.remove("sheet-music-container--fingering");
        view.markLayer.remove();
      }
      excerptViews.clear();
      editorLayer.remove();
      bar.remove();
    };
  }

  const start = () => {
    if (bridge.ready && bridge.osmd) mountFingerings();
  };
  page.addEventListener("sheet-player-ready", start);
  page.addEventListener("sheet-score-ready", start);
  bridge.container?.addEventListener("sheet-clear", () => cleanupActive());
  bridge.readyPromise?.then(start);
})(typeof window !== "undefined" ? window : globalThis);
