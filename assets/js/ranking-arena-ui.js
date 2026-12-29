/*
 * Interactive browser UI for /ranking-arena/.
 * Renders live spring-physics hierarchy relaxation, direct graph editing,
 * 5-algorithm side-by-side comparison table, disagreement matrix, and shareable URLs.
 */
(function () {
  "use strict";

  const root = document.querySelector("[data-ranking-arena]");
  const Core = window.RankingArenaCore;
  if (!root || !Core) return;

  const canvas = root.querySelector("#ra-canvas");
  const ctx = canvas.getContext("2d");
  const algoButtons = Array.from(root.querySelectorAll("[data-ra-algo]"));
  const presetSelect = root.querySelector("#ra-preset");
  const alphaInput = root.querySelector("#ra-alpha");
  const alphaOut = root.querySelector("#ra-alpha-val");
  const dampingInput = root.querySelector("#ra-damping");
  const dampingOut = root.querySelector("#ra-damping-val");
  const btnUpset = root.querySelector("#ra-upset");
  const btnAddNode = root.querySelector("#ra-add-node");
  const btnReset = root.querySelector("#ra-reset");
  const btnShare = root.querySelector("#ra-share");
  const metricButtons = Array.from(root.querySelectorAll("[data-ra-metric]"));

  const statAcc = root.querySelector("#ra-stat-acc");
  const statEnergy = root.querySelector("#ra-stat-energy");
  const statCurl = root.querySelector("#ra-stat-curl");
  const statIters = root.querySelector("#ra-stat-iters");
  const summaryEl = root.querySelector("#ra-preset-summary");
  const statusEl = root.querySelector("#ra-status");
  const tableBody = root.querySelector("#ra-table-body");
  const matrixHead = root.querySelector("#ra-matrix-head");
  const matrixBody = root.querySelector("#ra-matrix-body");

  const ALGO_KEYS = ["springrank", "pagerank", "hodgerank", "bradleyterry", "elo"];
  const ALGO_SHORT = {
    springrank: "Spring",
    pagerank: "PageRank",
    hodgerank: "Hodge",
    bradleyterry: "BT",
    elo: "Elo",
  };

  let state = {
    presetId: "hub-trap",
    algo: "springrank",
    alpha: 0.01,
    damping: 0.85,
    metric: "spearman",
    nodes: [],
    edges: [],
    selectedNodeId: null,
    hoverNodeId: null,
    hoverEdgeIdx: -1,
    customGraph: false,
  };

  let solved = null;
  let positions = new Map(); // id -> { x, y, vx, vy, tx, ty, r }
  let rafId = null;
  let reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let canvasWidth = 800;
  let canvasHeight = 440;

  function readThemeTokens() {
    const style = getComputedStyle(document.documentElement);
    return {
      bg: style.getPropertyValue("--global-card-bg-color").trim() || "#faf6ed",
      canvasBg: style.getPropertyValue("--global-bg-color").trim() || "#f4efe4",
      ink: style.getPropertyValue("--global-text-color").trim() || "#26211b",
      muted: style.getPropertyValue("--global-text-color-light").trim() || "#6b6055",
      accent: style.getPropertyValue("--global-theme-color").trim() || "#824f38",
      rule: style.getPropertyValue("--global-divider-color").trim() || "#dbd0bf",
      onAccent: style.getPropertyValue("--color-on-accent").trim() || "#faf6ed",
    };
  }

  function clonePreset(id) {
    const p = Core.PRESETS[id] || Core.PRESETS["hub-trap"];
    return {
      id: p.id,
      summary: p.summary,
      nodes: p.nodes.map((n) => ({ ...n })),
      edges: p.edges.map((e) => [e[0], e[1], e[2] || 1]),
    };
  }

  function parseQueryState() {
    const params = new URLSearchParams(window.location.search);
    const presetParam = params.get("preset");
    if (presetParam && Core.PRESETS[presetParam]) state.presetId = presetParam;
    const algoParam = params.get("algo");
    if (algoParam && ALGO_KEYS.includes(algoParam)) state.algo = algoParam;
    const alphaParam = Number(params.get("alpha"));
    if (Number.isFinite(alphaParam) && alphaParam >= 0.0001 && alphaParam <= 1) {
      state.alpha = alphaParam;
    }
    const dampParam = Number(params.get("d"));
    if (Number.isFinite(dampParam) && dampParam >= 0.5 && dampParam <= 0.99) {
      state.damping = dampParam;
    }

    const base = clonePreset(state.presetId);
    state.nodes = base.nodes;
    state.edges = base.edges;

    const nodesParam = params.get("nodes");
    const edgesParam = params.get("edges");
    if (nodesParam && edgesParam) {
      const parsedNodes = nodesParam
        .split(",")
        .map((s) => s.trim())
        .filter((s) => /^[A-Za-z0-9_-]{1,12}$/.test(s))
        .slice(0, 18)
        .map((id) => ({ id, label: id }));
      const validIds = new Set(parsedNodes.map((n) => n.id));
      const parsedEdges = edgesParam
        .split(",")
        .map((pair) => {
          const [pairPart, wPart] = pair.split(":");
          const [a, b] = (pairPart || "").split(">");
          const w = Math.max(1, Math.min(9, Number(wPart) || 1));
          return a && b && a !== b && validIds.has(a) && validIds.has(b) ? [a, b, w] : null;
        })
        .filter(Boolean);
      if (parsedNodes.length >= 2 && parsedEdges.length >= 1) {
        state.nodes = parsedNodes;
        state.edges = parsedEdges;
        state.customGraph = true;
      }
    }
  }

  function buildShareUrl() {
    const url = new URL(window.location.href);
    url.search = "";
    url.searchParams.set("preset", state.presetId);
    url.searchParams.set("algo", state.algo);
    url.searchParams.set("alpha", String(state.alpha));
    url.searchParams.set("d", String(state.damping));
    if (state.customGraph) {
      url.searchParams.set("nodes", state.nodes.map((n) => n.id).join(","));
      url.searchParams.set("edges", state.edges.map((e) => `${e[0]}>${e[1]}${e[2] && e[2] !== 1 ? `:${e[2]}` : ""}`).join(","));
    }
    return url.toString();
  }

  function computeTargets() {
    const scores = solved.algos[state.algo].scores;
    const minS = Math.min(...scores);
    const maxS = Math.max(...scores);
    const span = Math.max(1e-6, maxS - minS);

    const padX = Math.max(54, canvasWidth * 0.09);
    const padTop = 44;
    const padBottom = 42;
    const usableH = Math.max(120, canvasHeight - padTop - padBottom);
    const usableW = Math.max(180, canvasWidth - padX * 2);

    // Deterministic horizontal lanes that avoid overlapping nodes at similar heights
    const n = state.nodes.length;
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => scores[b] - scores[a]);
    const xByIdx = new Float64Array(n);
    for (let rankPos = 0; rankPos < n; rankPos++) {
      const idx = order[rankPos];
      // Golden-ratio horizontal spread keeps edges visible without vertical stacking
      const frac = n === 1 ? 0.5 : ((rankPos * 0.61803398875) % 1) * 0.84 + 0.08;
      xByIdx[idx] = padX + frac * usableW;
    }

    // Repel pairs that land too close in 2D
    const yByIdx = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const norm = (scores[i] - minS) / span;
      yByIdx[i] = padTop + (1 - norm) * usableH;
    }

    for (let pass = 0; pass < 8; pass++) {
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const dy = Math.abs(yByIdx[i] - yByIdx[j]);
          const dx = xByIdx[i] - xByIdx[j];
          if (dy < 46 && Math.abs(dx) < 76) {
            const push = (76 - Math.abs(dx)) * 0.35;
            const dir = dx >= 0 ? 1 : -1;
            xByIdx[i] = Math.min(canvasWidth - padX, Math.max(padX, xByIdx[i] + dir * push));
            xByIdx[j] = Math.min(canvasWidth - padX, Math.max(padX, xByIdx[j] - dir * push));
          }
        }
      }
    }

    const prScores = solved.algos.pagerank.scores;
    const prMax = Math.max(1e-6, ...prScores);

    const nextIds = new Set(state.nodes.map((node) => node.id));
    for (const oldId of Array.from(positions.keys())) {
      if (!nextIds.has(oldId)) positions.delete(oldId);
    }

    state.nodes.forEach((node, i) => {
      const tx = xByIdx[i];
      const ty = yByIdx[i];
      const radius = state.algo === "pagerank" ? 14 + 13 * Math.sqrt(prScores[i] / prMax) : 18;
      const cur = positions.get(node.id);
      if (!cur || reducedMotion) {
        positions.set(node.id, { x: tx, y: ty, vx: 0, vy: 0, tx, ty, r: radius });
      } else {
        cur.tx = tx;
        cur.ty = ty;
        cur.r = radius;
      }
    });
  }

  function drawSpringEdge(x1, y1, x2, y2, r1, r2, strokeColor, lineWidth, frustrated) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < r1 + r2 + 8) return;
    const ux = dx / dist;
    const uy = dy / dist;
    const sx = x1 + ux * (r1 + 3);
    const sy = y1 + uy * (r1 + 3);
    const ex = x2 - ux * (r2 + 8);
    const ey = y2 - uy * (r2 + 8);
    const len = Math.hypot(ex - sx, ey - sy);
    if (len < 12) return;

    const px = -uy;
    const py = ux;
    const coils = Math.max(4, Math.min(10, Math.round(len / 24)));
    const amp = frustrated ? 5.5 : 3.2;

    ctx.beginPath();
    ctx.moveTo(sx, sy);
    const lead = 0.12;
    const body = 1 - 2 * lead;
    ctx.lineTo(sx + (ex - sx) * lead, sy + (ey - sy) * lead);
    for (let k = 0; k < coils; k++) {
      const t1 = lead + ((k + 0.25) / coils) * body;
      const t2 = lead + ((k + 0.75) / coils) * body;
      ctx.lineTo(sx + (ex - sx) * t1 + px * amp, sy + (ey - sy) * t1 + py * amp);
      ctx.lineTo(sx + (ex - sx) * t2 - px * amp, sy + (ey - sy) * t2 - py * amp);
    }
    ctx.lineTo(sx + (ex - sx) * (1 - lead), sy + (ey - sy) * (1 - lead));
    ctx.lineTo(ex, ey);
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = lineWidth;
    ctx.stroke();

    // Arrowhead at target (loser)
    const headLen = 7;
    ctx.beginPath();
    ctx.moveTo(ex + ux * 5, ey + uy * 5);
    ctx.lineTo(ex - ux * headLen + px * 3.8, ey - uy * headLen + py * 3.8);
    ctx.lineTo(ex - ux * headLen - px * 3.8, ey - uy * headLen - py * 3.8);
    ctx.closePath();
    ctx.fillStyle = strokeColor;
    ctx.fill();
  }

  function drawDirectEdge(x1, y1, x2, y2, r1, r2, strokeColor, lineWidth, dashed) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    if (dist < r1 + r2 + 8) return;
    const ux = dx / dist;
    const uy = dy / dist;
    const px = -uy;
    const py = ux;
    const sx = x1 + ux * (r1 + 3);
    const sy = y1 + uy * (r1 + 3);
    const ex = x2 - ux * (r2 + 8);
    const ey = y2 - uy * (r2 + 8);
    const cx = (sx + ex) / 2 + px * 14;
    const cy = (sy + ey) / 2 + py * 14;

    ctx.save();
    if (dashed) ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(cx, cy, ex, ey);
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
    ctx.restore();

    const tx = ex - cx;
    const ty = ey - cy;
    const tLen = Math.max(1e-6, Math.hypot(tx, ty));
    const tux = tx / tLen;
    const tuy = ty / tLen;
    const tpx = -tuy;
    const tpy = tux;
    const headLen = 7;

    ctx.beginPath();
    ctx.moveTo(ex + tux * 5, ey + tuy * 5);
    ctx.lineTo(ex - tux * headLen + tpx * 3.8, ey - tuy * headLen + tpy * 3.8);
    ctx.lineTo(ex - tux * headLen - tpx * 3.8, ey - tuy * headLen - tpy * 3.8);
    ctx.closePath();
    ctx.fillStyle = strokeColor;
    ctx.fill();
  }

  function renderCanvas() {
    const tokens = readThemeTokens();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(canvasWidth * dpr) || canvas.height !== Math.round(canvasHeight * dpr)) {
      canvas.width = Math.round(canvasWidth * dpr);
      canvas.height = Math.round(canvasHeight * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = tokens.bg;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    // Subtle vertical rank guides
    const padTop = 44;
    const padBottom = 42;
    const usableH = canvasHeight - padTop - padBottom;
    ctx.strokeStyle = tokens.rule;
    ctx.lineWidth = 1;
    ctx.font = '600 11px "Nunito Sans", sans-serif';
    ctx.fillStyle = tokens.muted;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";

    for (let g = 0; g <= 4; g++) {
      const y = Math.round(padTop + (g / 4) * usableH) + 0.5;
      ctx.beginPath();
      ctx.moveTo(46, y);
      ctx.lineTo(canvasWidth - 16, y);
      ctx.stroke();
      if (g === 0) ctx.fillText("HIGH", 10, y);
      if (g === 4) ctx.fillText("LOW", 10, y);
    }

    const indexById = new Map();
    state.nodes.forEach((n, i) => indexById.set(n.id, i));
    const scores = solved.algos[state.algo].scores;
    const ranks = Core.rankArray(scores);

    const curlLookup = new Map();
    for (const c of solved.algos.hodgerank.edgeCurls || []) {
      curlLookup.set(`${c.from}|${c.to}`, c.absCurl);
      curlLookup.set(`${c.to}|${c.from}`, c.absCurl);
    }

    // Draw edges (i -> j means i beats j)
    state.edges.forEach((edge, eIdx) => {
      const p1 = positions.get(edge[0]);
      const p2 = positions.get(edge[1]);
      if (!p1 || !p2) return;
      const i = indexById.get(edge[0]);
      const j = indexById.get(edge[1]);
      const w = edge[2] || 1;
      const isUpset = scores[i] < scores[j] - 1e-6;
      const curl = curlLookup.get(`${edge[0]}|${edge[1]}`) || 0;
      const isHighCurl = state.algo === "hodgerank" && curl > 0.35;
      const isHighlighted =
        state.hoverEdgeIdx === eIdx || state.hoverNodeId === edge[0] || state.hoverNodeId === edge[1] || state.selectedNodeId === edge[0];

      const accentEdge = isHighCurl || isUpset || isHighlighted;
      const color = accentEdge ? tokens.accent : tokens.muted;
      const alpha = accentEdge ? 0.92 : 0.42;
      const lw = Math.min(3, 1.1 + Math.log2(w + 1) * 0.55) + (isHighlighted ? 0.6 : 0);

      ctx.save();
      ctx.globalAlpha = alpha;
      if (state.algo === "springrank") {
        drawSpringEdge(p1.x, p1.y, p2.x, p2.y, p1.r, p2.r, color, lw, isUpset);
      } else {
        drawDirectEdge(p1.x, p1.y, p2.x, p2.y, p1.r, p2.r, color, lw, isHighCurl || isUpset);
      }
      ctx.restore();
    });

    // Draw nodes
    state.nodes.forEach((node, i) => {
      const p = positions.get(node.id);
      if (!p) return;
      const isSelected = state.selectedNodeId === node.id;
      const isHovered = state.hoverNodeId === node.id;
      const isTop = ranks[i] === 1;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = isSelected || isTop ? tokens.accent : tokens.canvasBg;
      ctx.fill();
      ctx.lineWidth = isSelected || isHovered ? 2.5 : 1.5;
      ctx.strokeStyle = isSelected || isHovered || isTop ? tokens.accent : tokens.ink;
      ctx.stroke();

      ctx.font = '700 11px "Nunito Sans", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = isSelected || isTop ? tokens.onAccent : tokens.ink;
      ctx.fillText(`#${Math.round(ranks[i])}`, p.x, p.y);

      ctx.font = '600 12px "Nunito Sans", sans-serif';
      ctx.fillStyle = tokens.ink;
      ctx.fillText(node.label, p.x, p.y + p.r + 12);
    });
  }

  function stepAnimation() {
    let moving = false;
    for (const p of positions.values()) {
      const dx = p.tx - p.x;
      const dy = p.ty - p.y;
      // Critically damped spring step
      p.vx = (p.vx + dx * 0.14) * 0.72;
      p.vy = (p.vy + dy * 0.14) * 0.72;
      p.x += p.vx;
      p.y += p.vy;
      if (Math.abs(dx) > 0.4 || Math.abs(dy) > 0.4 || Math.abs(p.vx) > 0.2 || Math.abs(p.vy) > 0.2) {
        moving = true;
      } else {
        p.x = p.tx;
        p.y = p.ty;
        p.vx = 0;
        p.vy = 0;
      }
    }
    renderCanvas();
    if (moving) {
      rafId = requestAnimationFrame(stepAnimation);
    } else {
      rafId = null;
    }
  }

  function startRender() {
    if (rafId) cancelAnimationFrame(rafId);
    if (reducedMotion) {
      for (const p of positions.values()) {
        p.x = p.tx;
        p.y = p.ty;
        p.vx = 0;
        p.vy = 0;
      }
      renderCanvas();
    } else {
      rafId = requestAnimationFrame(stepAnimation);
    }
  }

  function renderTables() {
    const active = solved.algos[state.algo];
    statAcc.textContent = `${(active.edgeAcc * 100).toFixed(1)}%`;
    statEnergy.textContent = solved.algos.springrank.energyPerEdge.toFixed(3);
    statCurl.textContent = `${(solved.algos.hodgerank.curlRatio * 100).toFixed(1)}%`;
    statIters.textContent = String(active.iterations);

    const ranksByAlgo = {};
    for (const k of ALGO_KEYS) ranksByAlgo[k] = Core.rankArray(solved.algos[k].scores);

    const order = Array.from({ length: state.nodes.length }, (_, i) => i).sort((a, b) => active.scores[b] - active.scores[a]);

    const formatScore = (algoKey, val) => {
      if (algoKey === "pagerank") return `${(val * 100).toFixed(1)}%`;
      if (algoKey === "elo") return String(Math.round(val));
      return val.toFixed(2);
    };

    tableBody.innerHTML = order
      .map((idx) => {
        const node = state.nodes[idx];
        const srRank = ranksByAlgo.springrank[idx];
        const prRank = ranksByAlgo.pagerank[idx];
        const delta = Math.round(prRank - srRank);
        const deltaText = delta === 0 ? "0" : delta > 0 ? `+${delta}` : String(delta);
        const cells = ALGO_KEYS.map((k) => {
          const isCur = k === state.algo;
          return `<td class="${isCur ? "is-active" : ""}">#${Math.round(ranksByAlgo[k][idx])} <span class="ra-score">${formatScore(
            k,
            solved.algos[k].scores[idx]
          )}</span></td>`;
        }).join("");
        return `<tr><td><strong>${node.label}</strong></td>${cells}<td class="ra-delta">${deltaText}</td></tr>`;
      })
      .join("");

    const mat = state.metric === "kendall" ? solved.kendall : solved.spearman;
    matrixHead.innerHTML = "<tr><th>Algorithm</th>" + ALGO_KEYS.map((k) => `<th>${ALGO_SHORT[k]}</th>`).join("") + "</tr>";
    matrixBody.innerHTML = ALGO_KEYS.map((k1) => {
      const tds = ALGO_KEYS.map((k2) => {
        const v = mat[k1][k2];
        const cls = k1 === k2 ? "is-diag" : v < 0.75 ? "is-low" : "";
        return `<td class="${cls}">${v.toFixed(2)}</td>`;
      }).join("");
      return `<tr><th>${ALGO_SHORT[k1]}</th>${tds}</tr>`;
    }).join("");
  }

  function recompute(msg) {
    solved = Core.solveAll(state.nodes, state.edges, {
      alpha: state.alpha,
      damping: state.damping,
    });
    computeTargets();
    renderTables();
    startRender();
    if (msg) statusEl.textContent = msg;
  }

  function syncControls() {
    algoButtons.forEach((btn) => {
      const active = btn.dataset.raAlgo === state.algo;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    metricButtons.forEach((btn) => {
      const active = btn.dataset.raMetric === state.metric;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    presetSelect.value = state.presetId;
    alphaInput.value = String(Math.log10(state.alpha));
    alphaOut.textContent = state.alpha < 0.01 ? state.alpha.toExponential(0) : state.alpha.toFixed(3).replace(/0+$/, "").replace(/\.$/, "");
    dampingInput.value = String(state.damping);
    dampingOut.textContent = state.damping.toFixed(2);
    const p = Core.PRESETS[state.presetId];
    summaryEl.textContent = state.customGraph
      ? "Custom edited graph. Click two nodes to add a win edge, or copy the link to share this counterexample."
      : p.summary;
  }

  function hitTestNode(mx, my) {
    for (const node of state.nodes) {
      const p = positions.get(node.id);
      if (p && Math.hypot(mx - p.x, my - p.y) <= p.r + 6) return node.id;
    }
    return null;
  }

  function hitTestEdge(mx, my) {
    for (let idx = 0; idx < state.edges.length; idx++) {
      const e = state.edges[idx];
      const p1 = positions.get(e[0]);
      const p2 = positions.get(e[1]);
      if (!p1 || !p2) continue;
      const midX = (p1.x + p2.x) / 2;
      const midY = (p1.y + p2.y) / 2;
      if (Math.hypot(mx - midX, my - midY) < 16) return idx;
    }
    return -1;
  }

  function canvasCoords(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * canvasWidth,
      y: ((ev.clientY - rect.top) / rect.height) * canvasHeight,
    };
  }

  canvas.addEventListener("mousemove", (ev) => {
    const { x, y } = canvasCoords(ev);
    const hitN = hitTestNode(x, y);
    const hitE = hitN ? -1 : hitTestEdge(x, y);
    if (hitN !== state.hoverNodeId || hitE !== state.hoverEdgeIdx) {
      state.hoverNodeId = hitN;
      state.hoverEdgeIdx = hitE;
      canvas.style.cursor = hitN || hitE >= 0 ? "pointer" : "default";
      renderCanvas();
    }
  });

  canvas.addEventListener("mouseleave", () => {
    state.hoverNodeId = null;
    state.hoverEdgeIdx = -1;
    renderCanvas();
  });

  canvas.addEventListener("click", (ev) => {
    const { x, y } = canvasCoords(ev);
    const hitN = hitTestNode(x, y);
    if (hitN) {
      if (!state.selectedNodeId) {
        state.selectedNodeId = hitN;
        const label = state.nodes.find((n) => n.id === hitN)?.label || hitN;
        statusEl.textContent = `Selected ${label}. Click a second node to record a win (${label} beats target).`;
        renderCanvas();
      } else if (state.selectedNodeId === hitN) {
        state.selectedNodeId = null;
        statusEl.textContent = "Selection cleared.";
        renderCanvas();
      } else {
        const winner = state.selectedNodeId;
        const loser = hitN;
        const existing = state.edges.find((e) => e[0] === winner && e[1] === loser);
        if (existing) existing[2] = Math.min(9, (existing[2] || 1) + 1);
        else state.edges.push([winner, loser, 1]);
        state.selectedNodeId = null;
        state.customGraph = true;
        const wName = state.nodes.find((n) => n.id === winner)?.label || winner;
        const lName = state.nodes.find((n) => n.id === loser)?.label || loser;
        syncControls();
        recompute(`Added win: ${wName} beats ${lName}.`);
      }
      return;
    }

    const hitE = hitTestEdge(x, y);
    if (hitE >= 0) {
      const [a, b] = state.edges[hitE];
      state.edges.splice(hitE, 1);
      state.customGraph = true;
      syncControls();
      recompute(`Removed edge ${a} -> ${b}.`);
    } else if (state.selectedNodeId) {
      state.selectedNodeId = null;
      statusEl.textContent = "Selection cleared.";
      renderCanvas();
    }
  });

  algoButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.algo = btn.dataset.raAlgo;
      syncControls();
      recompute(`Switched view to ${solved.algos[state.algo].name}.`);
    });
  });

  metricButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.metric = btn.dataset.raMetric;
      syncControls();
      renderTables();
    });
  });

  presetSelect.addEventListener("change", () => {
    state.presetId = presetSelect.value;
    const base = clonePreset(state.presetId);
    state.nodes = base.nodes;
    state.edges = base.edges;
    state.selectedNodeId = null;
    state.customGraph = false;
    syncControls();
    recompute(`Loaded preset: ${Core.PRESETS[state.presetId].name}.`);
  });

  alphaInput.addEventListener("input", () => {
    const raw = Math.pow(10, Number(alphaInput.value));
    state.alpha = Number(raw.toPrecision(2));
    syncControls();
    recompute(`Updated SpringRank regularization alpha = ${alphaOut.textContent}.`);
  });

  dampingInput.addEventListener("input", () => {
    state.damping = Number(dampingInput.value);
    syncControls();
    recompute(`Updated PageRank damping d = ${dampingOut.textContent}.`);
  });

  btnUpset.addEventListener("click", () => {
    const scores = solved.algos[state.algo].scores;
    const order = Array.from({ length: state.nodes.length }, (_, i) => i).sort((a, b) => scores[b] - scores[a]);
    if (order.length < 3) return;
    const underdog = state.nodes[order[order.length - 1]];
    const favorite = state.nodes[order[0]];
    state.edges.push([underdog.id, favorite.id, 2]);
    state.customGraph = true;
    syncControls();
    recompute(`Injected upset: ${underdog.label} beats ${favorite.label} (weight 2).`);
  });

  btnAddNode.addEventListener("click", () => {
    if (state.nodes.length >= 16) {
      statusEl.textContent = "Maximum 16 nodes in interactive canvas.";
      return;
    }
    const idx = state.nodes.length + 1;
    const id = `X${idx}`;
    const newNode = { id, label: `New-${idx}` };
    const mid = state.nodes[Math.floor(state.nodes.length / 2)];
    const top = state.nodes[0];
    state.nodes.push(newNode);
    if (mid) state.edges.push([id, mid.id, 1]);
    if (top) state.edges.push([top.id, id, 1]);
    state.customGraph = true;
    syncControls();
    recompute(`Added node ${newNode.label}.`);
  });

  btnReset.addEventListener("click", () => {
    const base = clonePreset(state.presetId);
    state.nodes = base.nodes;
    state.edges = base.edges;
    state.selectedNodeId = null;
    state.customGraph = false;
    state.alpha = 0.01;
    state.damping = 0.85;
    syncControls();
    recompute("Reset preset and solver parameters.");
  });

  btnShare.addEventListener("click", async () => {
    const shareUrl = buildShareUrl();
    window.history.replaceState({}, "", shareUrl);
    try {
      await navigator.clipboard.writeText(shareUrl);
      statusEl.textContent = "Copied shareable graph link to clipboard.";
    } catch (_) {
      statusEl.textContent = "Updated URL bar with shareable graph link.";
    }
  });

  function updateCanvasSize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    canvasWidth = Math.max(300, Math.round(rect.width));
    canvasHeight = canvasWidth < 520 ? 360 : 440;
    canvas.style.width = `${canvasWidth}px`;
    canvas.style.height = `${canvasHeight}px`;
    if (solved) {
      computeTargets();
      renderCanvas();
    }
  }

  const ro = new ResizeObserver(updateCanvasSize);
  ro.observe(canvas.parentElement);

  const mo = new MutationObserver(() => renderCanvas());
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  parseQueryState();
  syncControls();
  updateCanvasSize();
  recompute("Click any two nodes to add a win edge, or click an edge midpoint to remove it.");
})();
