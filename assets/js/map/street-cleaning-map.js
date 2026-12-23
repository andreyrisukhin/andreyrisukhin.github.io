/*
 * Interactive San Francisco street cleaning map powered by Leaflet and
 * StreetCleaningModel. Supports day filtering, safe-parking windows in
 * live San Francisco time, street search, theme-reactive basemaps, and
 * two-sided curb inspection.
 */
(function () {
  "use strict";

  const M = window.StreetCleaningModel;
  if (!M) return;

  const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
  const TILE_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

  const PALETTE = {
    light: {
      Mon: "#2563eb",
      Tue: "#0f766e",
      Wed: "#c2410c",
      Thu: "#7e22ce",
      Fri: "#be123c",
      Sat: "#4338ca",
      Sun: "#0369a1",
      Multi: "#57534e",
      Other: "#78716c",
      safe: "#15803d",
      unsafe: "#dc2626",
      dim: "#a8a29e",
      selectHalo: "#29251f",
      labelText: "#1c1814",
      labelHalo: "rgba(250, 246, 237, 0.96)",
      labelDimText: "rgba(38, 33, 27, 0.56)",
      labelDimHalo: "rgba(250, 246, 237, 0.86)",
    },
    dark: {
      Mon: "#60a5fa",
      Tue: "#2dd4bf",
      Wed: "#fb923c",
      Thu: "#c084fc",
      Fri: "#fb7185",
      Sat: "#818cf8",
      Sun: "#38bdf8",
      Multi: "#d6d3d1",
      Other: "#a8a29e",
      safe: "#4ade80",
      unsafe: "#f87171",
      dim: "#57534e",
      selectHalo: "#f2eade",
      labelText: "#f7f1e6",
      labelHalo: "rgba(24, 21, 18, 0.96)",
      labelDimText: "rgba(242, 234, 222, 0.52)",
      labelDimHalo: "rgba(24, 21, 18, 0.86)",
    },
  };

  const DAY_BUTTONS = [
    { id: "All", label: "All" },
    { id: "Mon", label: "Mon" },
    { id: "Tue", label: "Tue" },
    { id: "Wed", label: "Wed" },
    { id: "Thu", label: "Thu" },
    { id: "Fri", label: "Fri" },
    { id: "Sat", label: "Sat" },
    { id: "Sun", label: "Sun" },
    { id: "Multi", label: "2+ days" },
  ];

  const TABLE_PAGE_SIZE = 40;

  function isDarkTheme() {
    return document.documentElement.getAttribute("data-theme") === "dark";
  }

  function escapeHtml(str) {
    return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function formatSfClock(date) {
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: M.SF_TIMEZONE,
      weekday: "short",
      hour: "numeric",
      minute: "2-digit",
      timeZoneName: "short",
    });
    return fmt.format(date);
  }

  function init(opts) {
    const rootEl = document.getElementById(opts.rootId);
    const mapEl = document.getElementById(opts.mapId);
    if (!rootEl || !mapEl) return null;

    if (typeof L === "undefined") {
      mapEl.classList.add("is-loading");
      mapEl.textContent = "Map library failed to load.";
      return null;
    }

    const dayBarEl = rootEl.querySelector("[data-sc-days]");
    const modeSelectEl = rootEl.querySelector("[data-sc-mode]");
    const searchInputEl = rootEl.querySelector("[data-sc-search]");
    const clearSearchEl = rootEl.querySelector("[data-sc-clear-search]");
    const statusEl = rootEl.querySelector("[data-sc-status]");
    const detailEl = rootEl.querySelector("[data-sc-detail]");
    const directoryEl = rootEl.querySelector("[data-sc-directory]");
    const tableBodyEl = rootEl.querySelector("[data-sc-table-body]");
    const tableCountEl = rootEl.querySelector("[data-sc-table-count]");
    const tableMoreEl = rootEl.querySelector("[data-sc-table-more]");
    const metaNoteEl = rootEl.querySelector("[data-sc-meta-note]");

    const state = {
      data: null,
      dayFilter: "All",
      mode: "day",
      search: "",
      selectedKey: null,
      selectedBlockId: null,
      showAllRows: false,
      theme: isDarkTheme() ? "dark" : "light",
      now: new Date(),
    };

    const renderer = L.canvas({ padding: 0.5, tolerance: 9 });
    const map = L.map(mapEl, {
      center: [37.7752, -122.425],
      zoom: 16,
      minZoom: 14,
      maxZoom: 19,
      preferCanvas: true,
      zoomControl: true,
      attributionControl: true,
    });

    L.tileLayer(TILE_URL, {
      maxZoom: 19,
      attribution: TILE_ATTR,
    }).addTo(map);

    // Keep street names above colored curb polylines (overlayPane=400) while
    // staying below hover tooltips (tooltipPane=650).
    const labelsPane = map.createPane("streetLabelsPane");
    labelsPane.style.zIndex = "640";
    labelsPane.style.pointerEvents = "none";

    const haloLayer = L.layerGroup().addTo(map);
    const linesLayer = L.layerGroup().addTo(map);

    const entries = [];
    const blockById = new Map();
    const entryByKey = new Map();
    const blockEntriesById = new Map();
    let corridors = [];

    function getLabelZoomConfig(z) {
      if (z <= 14) {
        return { fontSize: 10, haloWidth: 3.5, intervalPx: 260, sameStreetDist: 220, minVisibleLen: 68, padX: 12, padY: 5 };
      }
      if (z === 15) {
        return { fontSize: 10.5, haloWidth: 4, intervalPx: 230, sameStreetDist: 190, minVisibleLen: 52, padX: 11, padY: 5 };
      }
      if (z === 16) {
        return { fontSize: 11.5, haloWidth: 4.5, intervalPx: 195, sameStreetDist: 170, minVisibleLen: 38, padX: 10, padY: 4.5 };
      }
      if (z === 17) {
        return { fontSize: 12.5, haloWidth: 5.5, intervalPx: 205, sameStreetDist: 185, minVisibleLen: 32, padX: 10, padY: 4.5 };
      }
      if (z === 18) {
        return { fontSize: 13.5, haloWidth: 6, intervalPx: 235, sameStreetDist: 210, minVisibleLen: 28, padX: 11, padY: 5 };
      }
      return { fontSize: 14.5, haloWidth: 6.5, intervalPx: 265, sameStreetDist: 240, minVisibleLen: 24, padX: 12, padY: 5 };
    }

    function isBlockVisible(blockId) {
      const list = blockEntriesById.get(blockId);
      if (!list) return false;
      for (let i = 0; i < list.length; i++) {
        if (list[i]._visible) return true;
      }
      return false;
    }

    const StreetLabelsLayer = L.Layer.extend({
      onAdd: function (targetMap) {
        this._map = targetMap;
        const canvas = L.DomUtil.create("canvas", "sc-labels-canvas leaflet-zoom-hide", labelsPane);
        canvas.setAttribute("aria-hidden", "true");
        canvas.style.pointerEvents = "none";
        this._canvas = canvas;
        targetMap.on("moveend zoomend viewreset resize", this.redraw, this);
        this.redraw();
      },

      onRemove: function (targetMap) {
        targetMap.off("moveend zoomend viewreset resize", this.redraw, this);
        if (this._canvas && this._canvas.parentNode) {
          this._canvas.parentNode.removeChild(this._canvas);
        }
        this._canvas = null;
        this._map = null;
      },

      redraw: function () {
        const targetMap = this._map;
        const canvas = this._canvas;
        if (!targetMap || !canvas) return;

        const size = targetMap.getSize();
        const width = size.x;
        const height = size.y;
        if (width <= 0 || height <= 0) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const topLeft = targetMap.containerPointToLayerPoint([0, 0]);
        L.DomUtil.setPosition(canvas, topLeft);

        const targetW = Math.round(width * dpr);
        const targetH = Math.round(height * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
          canvas.style.width = width + "px";
          canvas.style.height = height + "px";
        }

        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, width, height);

        if (corridors.length === 0) return;

        const z = targetMap.getZoom();
        const cfg = getLabelZoomConfig(z);
        const pal = PALETTE[state.theme];
        const fontFamily = '"Nunito Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        const baseFont = "700 " + cfg.fontSize + "px " + fontFamily;
        const selectedFont = "800 " + (cfg.fontSize + 0.5) + "px " + fontFamily;

        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        ctx.miterLimit = 2;

        const placedBoxes = [];
        const placedByStreet = new Map();
        const marginX = 24;
        const marginY = 18;
        const widthCache = new Map();

        function measureLabelWidth(text, isSel) {
          const cacheKey = (isSel ? "1:" : "0:") + text;
          if (widthCache.has(cacheKey)) return widthCache.get(cacheKey);
          ctx.font = isSel ? selectedFont : baseFont;
          const w = ctx.measureText(text).width;
          widthCache.set(cacheKey, w);
          return w;
        }

        function tryPlace(name, x, y, angle, active, isSelected) {
          const textW = measureLabelWidth(name, isSelected);
          const halfW = textW * 0.5 + cfg.padX;
          const halfH = cfg.fontSize * 0.5 + cfg.padY;
          const cos = Math.cos(angle);
          const sin = Math.sin(angle);

          // Keep the entire rotated label inside the map frame (and clear of zoom/attribution chrome).
          const extentX = Math.abs(halfW * cos) + Math.abs(halfH * sin);
          const extentY = Math.abs(halfW * sin) + Math.abs(halfH * cos);
          if (x - extentX < 8 || x + extentX > width - 8 || y - extentY < 8 || y + extentY > height - 8) {
            return false;
          }
          // Avoid overlapping top-left Leaflet zoom control and bottom-right attribution strip.
          if (x - extentX < 52 && y - extentY < 86) return false;
          if (x + extentX > width - 190 && y + extentY > height - 28) return false;

          const prev = placedByStreet.get(name);
          if (prev) {
            const minDistSq = cfg.sameStreetDist * cfg.sameStreetDist;
            for (let i = 0; i < prev.length; i++) {
              const dx = x - prev[i].x;
              const dy = y - prev[i].y;
              if (dx * dx + dy * dy < minDistSq) return false;
            }
          }

          const box = { cx: x, cy: y, halfW: halfW, halfH: halfH, cos: cos, sin: sin };
          for (let i = 0; i < placedBoxes.length; i++) {
            if (M.orientedBoxesOverlap(box, placedBoxes[i])) return false;
          }

          placedBoxes.push(box);
          if (!prev) {
            placedByStreet.set(name, [{ x: x, y: y }]);
          } else {
            prev.push({ x: x, y: y });
          }

          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(angle);
          ctx.font = isSelected ? selectedFont : baseFont;
          ctx.lineWidth = cfg.haloWidth;
          ctx.strokeStyle = active ? pal.labelHalo : pal.labelDimHalo;
          ctx.fillStyle = active ? pal.labelText : pal.labelDimText;
          ctx.strokeText(name, 0, 0);
          ctx.fillText(name, 0, 0);
          ctx.restore();
          return true;
        }

        function projectCoords(coords) {
          const pts = new Array(coords.length);
          for (let i = 0; i < coords.length; i++) {
            pts[i] = targetMap.latLngToContainerPoint(coords[i]);
          }
          return pts;
        }

        // 1. Prioritize the selected street block so its name is always visible.
        if (state.selectedBlockId) {
          const selBlock = blockById.get(state.selectedBlockId);
          if (selBlock && selBlock.s && selBlock.c && selBlock.c.length >= 2) {
            const selName = M.formatStreetLabel(selBlock.s);
            const selPts = projectCoords(selBlock.c);
            const selW = measureLabelWidth(selName, true);
            const candidates = M.samplePolylineLabels(selPts, {
              minX: marginX,
              maxX: width - marginX,
              minY: marginY,
              maxY: height - marginY,
              labelWidth: selW,
              intervalPx: cfg.intervalPx,
              minVisibleLenPx: 12,
            });
            for (let i = 0; i < candidates.length; i++) {
              tryPlace(selName, candidates[i].x, candidates[i].y, candidates[i].angle, true, true);
            }
          }
        }

        // 2. Place active corridors before dimmed corridors (already sorted longest-first).
        const activeCorridors = [];
        const dimmedCorridors = [];
        for (let i = 0; i < corridors.length; i++) {
          const cor = corridors[i];
          let anyVisible = false;
          for (let j = 0; j < cor.blockIds.length; j++) {
            if (isBlockVisible(cor.blockIds[j])) {
              anyVisible = true;
              break;
            }
          }
          if (anyVisible) activeCorridors.push(cor);
          else dimmedCorridors.push(cor);
        }

        const ordered = [
          { list: activeCorridors, active: true },
          { list: dimmedCorridors, active: false },
        ];

        // At street-level zooms (z17+), prefer true mid-block placements first so
        // labels stay centered between intersections rather than straddling corners.
        if (z >= 17) {
          for (let g = 0; g < ordered.length; g++) {
            const list = ordered[g].list;
            const isActive = ordered[g].active;
            for (let i = 0; i < list.length; i++) {
              const cor = list[i];
              const textW = measureLabelWidth(cor.name, false);
              for (let b = 0; b < cor.blockIds.length; b++) {
                const blk = blockById.get(cor.blockIds[b]);
                if (!blk || !blk.c || blk.c.length < 2) continue;
                const blkPts = projectCoords(blk.c);
                const blkCandidates = M.samplePolylineLabels(blkPts, {
                  minX: marginX,
                  maxX: width - marginX,
                  minY: marginY,
                  maxY: height - marginY,
                  labelWidth: textW,
                  intervalPx: cfg.intervalPx,
                  minVisibleLenPx: Math.max(cfg.minVisibleLen, textW * 0.72),
                });
                for (let c = 0; c < blkCandidates.length; c++) {
                  tryPlace(cor.name, blkCandidates[c].x, blkCandidates[c].y, blkCandidates[c].angle, isActive, false);
                }
              }
            }
          }
        }

        // Corridor-level pass covers z14-16 and any short alley-split blocks at z17+.
        for (let g = 0; g < ordered.length; g++) {
          const list = ordered[g].list;
          const isActive = ordered[g].active;
          for (let i = 0; i < list.length; i++) {
            const cor = list[i];
            const pts = projectCoords(cor.coords);
            const textW = measureLabelWidth(cor.name, false);
            const candidates = M.samplePolylineLabels(pts, {
              minX: marginX,
              maxX: width - marginX,
              minY: marginY,
              maxY: height - marginY,
              labelWidth: textW,
              intervalPx: cfg.intervalPx,
              minVisibleLenPx: cfg.minVisibleLen,
            });
            for (let c = 0; c < candidates.length; c++) {
              tryPlace(cor.name, candidates[c].x, candidates[c].y, candidates[c].angle, isActive, false);
            }
          }
        }
      },
    });

    const labelsLayer = new StreetLabelsLayer().addTo(map);

    function getBaseWeight() {
      const z = map.getZoom();
      if (z <= 14) return 2.5;
      if (z === 15) return 3.2;
      if (z === 16) return 4.2;
      if (z === 17) return 5.2;
      return 6.2;
    }

    function computeEntryStyle(entry) {
      const pal = PALETTE[state.theme];
      const baseWeight = getBaseWeight();
      const query = state.search.trim().toLowerCase();
      const matchesSearch = !query || entry.searchText.indexOf(query) !== -1;
      const matchesDay = M.matchesDayFilter(entry.side.r, state.dayFilter);

      let active = matchesSearch && matchesDay;
      let color = pal[entry.category] || pal.Other;
      let dashArray = null;

      if (state.mode === "safe-24" || state.mode === "safe-48" || state.mode === "safe-72") {
        const hours = Number(state.mode.slice(5));
        const check = M.isSafeForWindow(entry.side.r, state.now, hours);
        color = check.safe ? pal.safe : pal.unsafe;
        if (!check.safe) dashArray = "5 5";
        entry._safe = check.safe;
      } else if (state.mode === "today") {
        const isToday = M.sweepsOnSfDate(entry.side.r, state.now);
        color = isToday ? pal.unsafe : pal.safe;
        active = active && isToday;
        entry._sweepsToday = isToday;
      } else {
        if (state.dayFilter !== "All" && state.dayFilter !== "Multi" && matchesDay) {
          color = pal[state.dayFilter] || color;
        }
      }

      const isSelectedSide = state.selectedKey === entry.key;
      const isSameBlock = state.selectedBlockId === entry.block.id;

      if (isSelectedSide) {
        return {
          color: color,
          weight: baseWeight + 2.5,
          opacity: 1,
          dashArray: null,
          active: true,
        };
      }
      if (isSameBlock) {
        return {
          color: color,
          weight: baseWeight + 1.2,
          opacity: 0.95,
          dashArray: dashArray,
          active: true,
        };
      }
      if (!active) {
        return {
          color: pal.dim,
          weight: Math.max(1.8, baseWeight - 1.8),
          opacity: 0.2,
          dashArray: null,
          active: false,
        };
      }
      return {
        color: color,
        weight: baseWeight,
        opacity: state.mode.startsWith("safe-") && !entry._safe ? 0.55 : 0.92,
        dashArray: dashArray,
        active: true,
      };
    }

    function renderDayButtons() {
      const pal = PALETTE[state.theme];
      dayBarEl.innerHTML = DAY_BUTTONS.map(function (btn) {
        const isActive = state.dayFilter === btn.id;
        const swatchColor = btn.id !== "All" ? pal[btn.id] : null;
        const swatch = swatchColor ? '<span class="sc-swatch" style="background:' + swatchColor + '" aria-hidden="true"></span>' : "";
        return (
          '<button type="button" class="sc-day-btn' +
          (isActive ? " is-active" : "") +
          '" data-day="' +
          btn.id +
          '" aria-pressed="' +
          (isActive ? "true" : "false") +
          '">' +
          swatch +
          "<span>" +
          btn.label +
          "</span></button>"
        );
      }).join("");
    }

    function updateHalo() {
      haloLayer.clearLayers();
      if (!state.selectedKey) return;
      const entry = entryByKey.get(state.selectedKey);
      if (!entry) return;
      const pal = PALETTE[state.theme];
      L.polyline(entry.offsetCoords, {
        renderer: renderer,
        color: pal.selectHalo,
        weight: getBaseWeight() + 6.5,
        opacity: 0.9,
        lineCap: "butt",
        interactive: false,
      }).addTo(haloLayer);
      // Draw the active colored curb line cleanly on top of the contrast halo.
      entry.layer.bringToFront();
    }

    function renderLines() {
      let visibleCount = 0;
      let safeCount = 0;
      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        const st = computeEntryStyle(entry);
        entry._visible = st.active;
        if (st.active) visibleCount++;
        if (st.active && state.mode.startsWith("safe-") && entry._safe) safeCount++;
        entry.layer.setStyle({
          color: st.color,
          weight: st.weight,
          opacity: st.opacity,
          dashArray: st.dashArray,
        });
      }
      updateHalo();
      labelsLayer.redraw();
      renderStatus(visibleCount, safeCount);
    }

    function renderStatus(visibleCount, safeCount) {
      if (!statusEl) return;
      const clock = formatSfClock(state.now);
      let summary = visibleCount + " of " + entries.length + " curb sides";
      if (state.mode.startsWith("safe-")) {
        const hrs = state.mode.slice(5);
        summary = safeCount + " safe for " + hrs + "h (" + visibleCount + " shown)";
      } else if (state.mode === "today") {
        summary = visibleCount + " curb sides swept today";
      }
      statusEl.innerHTML =
        '<span class="sc-status__clock">SF time: <strong>' +
        escapeHtml(clock) +
        '</strong></span><span class="sc-status__count">' +
        escapeHtml(summary) +
        "</span>";
    }

    function renderSideCard(block, side, isSelected) {
      const pal = PALETTE[state.theme];
      const cat = M.getSideCategory(side.r);
      const swatch = pal[cat] || pal.Other;
      const summary = M.summarizeSideRules(side.r);
      const next = M.getNextSweep(side.r, state.now);
      const nextText = M.formatNextSweepLabel(next);
      const isUrgent = next && (next.state === "active" || next.msUntilStart < 24 * 3600 * 1000);
      const key = block.id + ":" + side.rl;

      const ruleRows = summary.entries
        .map(function (e) {
          const weekNote = e.weekLabel ? e.weekLabel + " week" : "Every week";
          const holNote = e.holidays ? " · Swept on holidays" : "";
          return (
            '<li class="sc-side-card__rule">' +
            '<span class="sc-side-card__days">' +
            escapeHtml(e.daysLabel) +
            "</span>" +
            '<span class="sc-side-card__time">' +
            escapeHtml(e.timeLabel) +
            "</span>" +
            '<span class="sc-side-card__meta">' +
            escapeHtml(weekNote + holNote) +
            "</span></li>"
          );
        })
        .join("");

      const holidayRow =
        summary.holidayRules.length > 0
          ? '<li class="sc-side-card__rule"><span class="sc-side-card__days">Holidays</span><span class="sc-side-card__time">' +
            escapeHtml(M.formatTimeRange(summary.holidayRules[0].f, summary.holidayRules[0].t)) +
            '</span><span class="sc-side-card__meta">City holiday schedule</span></li>'
          : "";

      return (
        '<div class="sc-side-card' +
        (isSelected ? " is-selected" : "") +
        '" data-select-key="' +
        escapeHtml(key) +
        '">' +
        '<div class="sc-side-card__head">' +
        '<span class="sc-swatch" style="background:' +
        swatch +
        '" aria-hidden="true"></span>' +
        "<strong>" +
        escapeHtml(M.formatSideLabel(side.b)) +
        "</strong>" +
        (isSelected ? '<span class="sc-side-card__badge">Selected</span>' : "") +
        "</div>" +
        '<ul class="sc-side-card__rules">' +
        ruleRows +
        holidayRow +
        "</ul>" +
        '<p class="sc-side-card__next' +
        (isUrgent ? " is-urgent" : "") +
        '">Next: ' +
        escapeHtml(nextText) +
        "</p>" +
        "</div>"
      );
    }

    function renderDetail() {
      if (!detailEl) return;
      if (!state.selectedBlockId) {
        detailEl.classList.add("is-empty");
        detailEl.innerHTML =
          '<p class="sc-detail__empty">Select any colored curb line on the map to inspect both sides of that block and see the next sweeping time.</p>';
        return;
      }
      const block = blockById.get(state.selectedBlockId);
      if (!block) return;
      detailEl.classList.remove("is-empty");

      const cards = block.sides
        .map(function (side) {
          return renderSideCard(block, side, state.selectedKey === block.id + ":" + side.rl);
        })
        .join("");

      detailEl.innerHTML =
        '<div class="sc-detail__header">' +
        '<div><h2 class="sc-detail__title">' +
        escapeHtml(block.s) +
        "</h2>" +
        (block.l ? '<p class="sc-detail__limits">' + escapeHtml(block.l) + "</p>" : "") +
        "</div>" +
        '<div class="sc-detail__actions">' +
        '<button type="button" class="sc-btn" data-filter-corridor="' +
        escapeHtml(block.s) +
        '">Filter ' +
        escapeHtml(block.s) +
        "</button>" +
        '<button type="button" class="sc-btn" data-clear-selection>Clear</button>' +
        "</div></div>" +
        '<div class="sc-detail__sides">' +
        cards +
        "</div>";
    }

    function renderTable() {
      if (!tableBodyEl) return;
      const query = state.search.trim().toLowerCase();
      const matching = entries.filter(function (e) {
        if (!e._visible) return false;
        if (state.mode.startsWith("safe-")) return !!e._safe;
        return true;
      });

      // Rank direct corridor name matches ahead of cross-street limit matches
      if (query) {
        matching.sort(function (a, b) {
          const aDirect = a.block.s.toLowerCase().indexOf(query) !== -1 ? 0 : 1;
          const bDirect = b.block.s.toLowerCase().indexOf(query) !== -1 ? 0 : 1;
          if (aDirect !== bDirect) return aDirect - bDirect;
          return a.block.s.localeCompare(b.block.s) || (a.block.l || "").localeCompare(b.block.l || "");
        });
      }

      if (tableCountEl) {
        tableCountEl.textContent = matching.length + " matching curb sides";
      }

      const limit = state.showAllRows ? matching.length : Math.min(matching.length, TABLE_PAGE_SIZE);
      const pal = PALETTE[state.theme];
      const rowsHtml = [];

      for (let i = 0; i < limit; i++) {
        const entry = matching[i];
        const next = M.getNextSweep(entry.side.r, state.now);
        const nextShort = next ? (next.state === "active" ? "Now" : next.cal.weekday + " · in " + M.formatDuration(next.msUntilStart)) : "\u2014";
        const swatchColor = state.mode.startsWith("safe-") ? pal.safe : pal[entry.category] || pal.Other;
        const isSelected = state.selectedKey === entry.key;

        rowsHtml.push(
          '<tr class="' +
            (isSelected ? "is-selected" : "") +
            '" data-row-key="' +
            escapeHtml(entry.key) +
            '">' +
            '<td><span class="sc-swatch" style="background:' +
            swatchColor +
            '" aria-hidden="true"></span>' +
            escapeHtml(entry.block.s) +
            "</td>" +
            "<td>" +
            escapeHtml(entry.block.l || "\u2014") +
            "</td>" +
            "<td>" +
            escapeHtml(entry.side.b) +
            "</td>" +
            "<td>" +
            escapeHtml(entry.compact) +
            "</td>" +
            '<td class="sc-num">' +
            escapeHtml(nextShort) +
            "</td></tr>"
        );
      }

      if (rowsHtml.length === 0) {
        tableBodyEl.innerHTML = '<tr><td colspan="5" class="sc-table__empty">No curb sides match the current filter.</td></tr>';
      } else {
        tableBodyEl.innerHTML = rowsHtml.join("");
      }

      if (tableMoreEl) {
        if (!state.showAllRows && matching.length > TABLE_PAGE_SIZE) {
          tableMoreEl.hidden = false;
          tableMoreEl.textContent = "Show all " + matching.length + " rows";
        } else {
          tableMoreEl.hidden = true;
        }
      }
    }

    function selectEntry(key, focusMap) {
      const entry = entryByKey.get(key);
      if (!entry) return;
      state.selectedKey = entry.key;
      state.selectedBlockId = entry.block.id;
      renderLines();
      renderDetail();
      renderTable();
      if (focusMap) {
        const bounds = entry.layer.getBounds();
        const targetZoom = Math.max(map.getZoom(), 17);
        map.setView(bounds.getCenter(), targetZoom, { animate: true });
      }
    }

    function clearSelection() {
      state.selectedKey = null;
      state.selectedBlockId = null;
      renderLines();
      renderDetail();
      renderTable();
    }

    function fitMatchingSearch() {
      const query = state.search.trim().toLowerCase();
      if (!query) return;
      const directLatLngs = [];
      const anyLatLngs = [];
      for (let i = 0; i < entries.length; i++) {
        if (!entries[i]._visible) continue;
        const coords = entries[i].offsetCoords;
        anyLatLngs.push(coords[0], coords[coords.length - 1]);
        if (entries[i].block.s.toLowerCase().indexOf(query) !== -1) {
          directLatLngs.push(coords[0], coords[coords.length - 1]);
        }
      }
      const target = directLatLngs.length > 0 ? directLatLngs : anyLatLngs;
      if (target.length > 0) {
        map.fitBounds(L.latLngBounds(target), { padding: [36, 36], maxZoom: 17 });
      }
    }

    function refreshAll() {
      state.now = new Date();
      renderDayButtons();
      renderLines();
      renderDetail();
      renderTable();
    }

    function applyTheme() {
      const nextTheme = isDarkTheme() ? "dark" : "light";
      if (nextTheme === state.theme) return;
      state.theme = nextTheme;
      refreshAll();
    }

    // Event bindings
    dayBarEl.addEventListener("click", function (ev) {
      const btn = ev.target.closest("[data-day]");
      if (!btn) return;
      const day = btn.getAttribute("data-day");
      state.dayFilter = state.dayFilter === day && day !== "All" ? "All" : day;
      state.showAllRows = false;
      refreshAll();
    });

    if (modeSelectEl) {
      modeSelectEl.addEventListener("change", function () {
        state.mode = modeSelectEl.value;
        state.showAllRows = false;
        refreshAll();
      });
    }

    if (searchInputEl) {
      searchInputEl.addEventListener("input", function () {
        state.search = searchInputEl.value;
        state.showAllRows = false;
        if (clearSearchEl) clearSearchEl.hidden = !state.search;
        if (directoryEl && state.search.trim().length > 0) {
          directoryEl.open = true;
        }
        refreshAll();
      });
      searchInputEl.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter") {
          ev.preventDefault();
          fitMatchingSearch();
        } else if (ev.key === "Escape") {
          searchInputEl.value = "";
          state.search = "";
          if (clearSearchEl) clearSearchEl.hidden = true;
          refreshAll();
        }
      });
    }

    if (clearSearchEl) {
      clearSearchEl.addEventListener("click", function () {
        if (searchInputEl) {
          searchInputEl.value = "";
          searchInputEl.focus();
        }
        state.search = "";
        clearSearchEl.hidden = true;
        refreshAll();
      });
    }

    if (detailEl) {
      detailEl.addEventListener("click", function (ev) {
        const clearBtn = ev.target.closest("[data-clear-selection]");
        if (clearBtn) {
          clearSelection();
          return;
        }
        const corridorBtn = ev.target.closest("[data-filter-corridor]");
        if (corridorBtn && searchInputEl) {
          const street = corridorBtn.getAttribute("data-filter-corridor");
          searchInputEl.value = street;
          state.search = street;
          if (clearSearchEl) clearSearchEl.hidden = false;
          if (directoryEl) directoryEl.open = true;
          refreshAll();
          fitMatchingSearch();
          return;
        }
        const card = ev.target.closest("[data-select-key]");
        if (card) {
          selectEntry(card.getAttribute("data-select-key"), false);
        }
      });
    }

    if (tableBodyEl) {
      tableBodyEl.addEventListener("click", function (ev) {
        const row = ev.target.closest("[data-row-key]");
        if (!row) return;
        selectEntry(row.getAttribute("data-row-key"), true);
        mapEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    }

    if (tableMoreEl) {
      tableMoreEl.addEventListener("click", function () {
        state.showAllRows = true;
        renderTable();
      });
    }

    map.on("zoomend", function () {
      renderLines();
    });

    const themeObserver = new MutationObserver(applyTheme);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    fetch(opts.dataUrl)
      .then(function (resp) {
        if (!resp.ok) throw new Error("HTTP " + resp.status);
        return resp.json();
      })
      .then(function (payload) {
        state.data = payload;
        mapEl.classList.remove("is-loading");

        if (payload.meta) {
          if (Array.isArray(payload.meta.defaultCenter)) {
            map.setView(payload.meta.defaultCenter, payload.meta.defaultZoom || 16);
          }
          if (metaNoteEl) {
            metaNoteEl.textContent =
              payload.meta.blockCount +
              " blocks (" +
              payload.meta.sideCount +
              " curb sides) from " +
              payload.meta.source +
              ", snapshot " +
              payload.meta.fetchedAt +
              ".";
          }
        }

        const blocks = payload.blocks || [];
        corridors = M.buildStreetCorridors(blocks);
        for (let i = 0; i < blocks.length; i++) {
          const block = blocks[i];
          blockById.set(block.id, block);
          blockEntriesById.set(block.id, []);
          const sides = block.sides || [];
          for (let j = 0; j < sides.length; j++) {
            const side = sides[j];
            const key = block.id + ":" + side.rl;
            const offsetCoords = M.offsetPolyline(block.c, side.rl, 4.2, 6.0);
            const compact = M.formatCompactSchedule(side.r);
            const category = M.getSideCategory(side.r);

            const layer = L.polyline(offsetCoords, {
              renderer: renderer,
              weight: getBaseWeight(),
              opacity: 0.92,
              lineCap: "butt",
            }).addTo(linesLayer);

            const tooltipHtml =
              '<div class="sc-tip"><strong>' +
              escapeHtml(block.s) +
              "</strong> · " +
              escapeHtml(M.formatSideLabel(side.b)) +
              (block.l ? '<div class="sc-tip__limits">' + escapeHtml(block.l) + "</div>" : "") +
              '<div class="sc-tip__sched">' +
              escapeHtml(compact) +
              "</div></div>";

            layer.bindTooltip(tooltipHtml, {
              sticky: true,
              direction: "top",
              offset: [0, -8],
              className: "sc-leaflet-tooltip",
            });

            const entry = {
              key: key,
              block: block,
              side: side,
              offsetCoords: offsetCoords,
              compact: compact,
              category: category,
              searchText: (block.s + " " + (block.l || "")).toLowerCase(),
              layer: layer,
              _visible: true,
              _safe: true,
            };

            layer.on("click", function () {
              selectEntry(key, false);
            });

            entries.push(entry);
            entryByKey.set(key, entry);
            blockEntriesById.get(block.id).push(entry);
          }
        }

        refreshAll();
        if (document.fonts && document.fonts.ready) {
          document.fonts.ready.then(function () {
            labelsLayer.redraw();
          });
        }
        window.setInterval(function () {
          state.now = new Date();
          renderStatus(
            entries.filter(function (e) {
              return e._visible;
            }).length,
            entries.filter(function (e) {
              return e._visible && e._safe;
            }).length
          );
          if (state.selectedBlockId) renderDetail();
        }, 60000);
      })
      .catch(function (err) {
        mapEl.classList.add("is-loading");
        mapEl.textContent = "Could not load street cleaning data.";
        console.error("[street-cleaning]", err);
      });

    return { map: map, state: state, selectEntry: selectEntry, labelsLayer: labelsLayer };
  }

  window.StreetCleaningMap = { init: init };
})();
