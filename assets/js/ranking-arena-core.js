/*
 * Ranking Arena core algorithms: SpringRank (JCG), PageRank (Power Iteration),
 * HodgeRank (combinatorial Hodge decomposition), Bradley-Terry (MM), and Elo.
 * Pure JS, zero dependencies, shared by the browser UI and Node unit tests.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.RankingArenaCore = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const PRESETS = {
    "hub-trap": {
      id: "hub-trap",
      name: "Hub trap (citation cartel)",
      summary: "A tight low-tier clique feeds loops into one mid-tier hub. PageRank inflates the hub; SpringRank keeps the true top tier on top.",
      nodes: [
        { id: "A", label: "Apex" },
        { id: "B", label: "Bravo" },
        { id: "C", label: "Cedar" },
        { id: "H", label: "Hub" },
        { id: "D", label: "Delta" },
        { id: "E", label: "Echo" },
        { id: "F", label: "Flint" },
        { id: "G", label: "Grove" },
        { id: "I", label: "Ivory" },
        { id: "J", label: "Jet" },
      ],
      edges: [
        ["A", "B", 2],
        ["A", "C", 2],
        ["A", "H", 2],
        ["B", "C", 1],
        ["B", "H", 2],
        ["B", "D", 1],
        ["C", "H", 1],
        ["C", "D", 2],
        ["C", "E", 1],
        ["H", "F", 3],
        ["H", "G", 3],
        ["H", "I", 3],
        ["H", "J", 3],
        ["F", "G", 2],
        ["G", "I", 2],
        ["I", "J", 2],
        ["J", "F", 2],
        ["D", "F", 1],
        ["E", "G", 1],
        ["D", "E", 1],
      ],
    },
    "rps-league": {
      id: "rps-league",
      name: "Rock-Paper-Scissors league",
      summary: "Clean top and bottom tiers sandwich a 3-way cyclic core. HodgeRank isolates the exact curl edges where no linear rank exists.",
      nodes: [
        { id: "A", label: "Ace" },
        { id: "B", label: "Boss" },
        { id: "R", label: "Rock" },
        { id: "P", label: "Paper" },
        { id: "S", label: "Scissors" },
        { id: "M", label: "Mid" },
        { id: "N", label: "Nova" },
        { id: "L", label: "Low" },
        { id: "Z", label: "Zero" },
      ],
      edges: [
        ["A", "B", 2],
        ["A", "R", 2],
        ["A", "P", 2],
        ["B", "R", 1],
        ["B", "S", 2],
        ["R", "S", 4],
        ["S", "P", 4],
        ["P", "R", 4],
        ["R", "M", 2],
        ["P", "N", 2],
        ["S", "M", 1],
        ["M", "L", 2],
        ["N", "L", 2],
        ["M", "Z", 2],
        ["L", "Z", 3],
      ],
    },
    "wolf-pack": {
      id: "wolf-pack",
      name: "Dominance hierarchy (noisy)",
      summary: "A realistic animal dominance tournament with a few upsets. SpringRank recovers cardinal gaps between tiers close to Bayes-optimal.",
      nodes: [
        { id: "A", label: "Alpha" },
        { id: "B", label: "Beta" },
        { id: "C", label: "Gamma" },
        { id: "D", label: "Delta" },
        { id: "E", label: "Eta" },
        { id: "F", label: "Kappa" },
        { id: "G", label: "Mu" },
        { id: "H", label: "Nu" },
        { id: "I", label: "Rho" },
        { id: "J", label: "Omega" },
      ],
      edges: [
        ["A", "B", 3],
        ["A", "C", 2],
        ["A", "D", 2],
        ["A", "E", 1],
        ["B", "C", 2],
        ["B", "D", 2],
        ["B", "F", 2],
        ["C", "A", 1],
        ["C", "D", 2],
        ["C", "E", 2],
        ["D", "E", 2],
        ["D", "F", 2],
        ["D", "G", 2],
        ["E", "F", 2],
        ["E", "G", 2],
        ["E", "H", 2],
        ["F", "G", 2],
        ["F", "H", 2],
        ["G", "E", 1],
        ["G", "H", 2],
        ["G", "I", 2],
        ["H", "I", 3],
        ["H", "J", 2],
        ["I", "J", 3],
      ],
    },
    "llm-arena": {
      id: "llm-arena",
      name: "Sparse model arena",
      summary: "Uneven head-to-head voting: popular open models play dozens of matches while frontier models play only a few strong peers.",
      nodes: [
        { id: "F1", label: "Frontier-A" },
        { id: "F2", label: "Frontier-B" },
        { id: "R1", label: "Reasoner-8B" },
        { id: "O1", label: "Open-70B" },
        { id: "O2", label: "Open-32B" },
        { id: "O3", label: "Open-8B" },
        { id: "C1", label: "Coder-14B" },
        { id: "S1", label: "Small-3B" },
        { id: "L1", label: "Legacy-7B" },
      ],
      edges: [
        ["F1", "F2", 2],
        ["F1", "R1", 2],
        ["F2", "O1", 2],
        ["R1", "O1", 3],
        ["R1", "C1", 2],
        ["O1", "O2", 5],
        ["O1", "O3", 6],
        ["O1", "S1", 5],
        ["O1", "L1", 5],
        ["O2", "O3", 4],
        ["O2", "S1", 4],
        ["C1", "O2", 2],
        ["C1", "O3", 3],
        ["O3", "S1", 3],
        ["O3", "L1", 4],
        ["S1", "L1", 2],
        ["F2", "F1", 1],
      ],
    },
    "sparsity-cliff": {
      id: "sparsity-cliff",
      name: "Sparsity cliff (long ladder)",
      summary:
        "A high-diameter directed chain with few shortcuts. Slide alpha and damping to feel the conditioning duality between SpringRank and PageRank.",
      nodes: [
        { id: "N1", label: "Tier 1" },
        { id: "N2", label: "Tier 2" },
        { id: "N3", label: "Tier 3" },
        { id: "N4", label: "Tier 4" },
        { id: "N5", label: "Tier 5" },
        { id: "N6", label: "Tier 6" },
        { id: "N7", label: "Tier 7" },
        { id: "N8", label: "Tier 8" },
        { id: "N9", label: "Tier 9" },
        { id: "N10", label: "Tier 10" },
      ],
      edges: [
        ["N1", "N2", 2],
        ["N2", "N3", 2],
        ["N3", "N4", 2],
        ["N4", "N5", 2],
        ["N5", "N6", 2],
        ["N6", "N7", 2],
        ["N7", "N8", 2],
        ["N8", "N9", 2],
        ["N9", "N10", 2],
        ["N1", "N3", 1],
        ["N5", "N7", 1],
        ["N8", "N10", 1],
      ],
    },
  };

  function buildAdjacency(nodes, edges) {
    const n = nodes.length;
    const indexById = new Map();
    nodes.forEach((node, i) => indexById.set(node.id, i));
    const A = Array.from({ length: n }, () => new Float64Array(n));
    for (const edge of edges) {
      const i = indexById.get(edge[0]);
      const j = indexById.get(edge[1]);
      const w = edge.length > 2 ? Number(edge[2]) : 1;
      if (i === undefined || j === undefined || i === j || !(w > 0)) continue;
      A[i][j] += w;
    }
    return { n, A, indexById };
  }

  function dot(a, b) {
    let s = 0;
    for (let i = 0; i < a.length; i++) s += a[i] * b[i];
    return s;
  }

  function norm2(a) {
    return Math.sqrt(dot(a, a));
  }

  function meanCenter(arr) {
    const n = arr.length;
    if (n === 0) return new Float64Array(0);
    let sum = 0;
    for (let i = 0; i < n; i++) sum += arr[i];
    const m = sum / n;
    const out = new Float64Array(n);
    for (let i = 0; i < n; i++) out[i] = arr[i] - m;
    return out;
  }

  /**
   * SpringRank via Jacobi-preconditioned Conjugate Gradient (JCG).
   * Solves (L_sym + alpha * I) s = d_out - d_in, where edge i -> j means i beats j.
   */
  function solveSpringRank(nodes, edges, opts) {
    const alpha = opts && opts.alpha !== undefined ? Math.max(1e-6, Number(opts.alpha)) : 0.01;
    const tol = opts && opts.tol !== undefined ? Number(opts.tol) : 1e-10;
    const maxIter = opts && opts.maxIter !== undefined ? Number(opts.maxIter) : 500;
    const { n, A } = buildAdjacency(nodes, edges);
    if (n === 0) return { scores: [], iterations: 0, residual: 0, energyPerEdge: 0 };

    const dOut = new Float64Array(n);
    const dIn = new Float64Array(n);
    let totalWeight = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const w = A[i][j];
        if (w > 0) {
          dOut[i] += w;
          dIn[j] += w;
          totalWeight += w;
        }
      }
    }

    const diag = new Float64Array(n);
    const b = new Float64Array(n);
    const invDiag = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      diag[i] = dOut[i] + dIn[i] + alpha;
      invDiag[i] = 1 / diag[i];
      b[i] = dOut[i] - dIn[i];
    }

    function matvec(x) {
      const y = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        let acc = diag[i] * x[i];
        const row = A[i];
        for (let j = 0; j < n; j++) {
          const wSym = row[j] + A[j][i];
          if (wSym !== 0) acc -= wSym * x[j];
        }
        y[i] = acc;
      }
      return y;
    }

    const x = new Float64Array(n);
    const r = Float64Array.from(b);
    const z = new Float64Array(n);
    for (let i = 0; i < n; i++) z[i] = invDiag[i] * r[i];
    const p = Float64Array.from(z);
    let rz = dot(r, z);
    const bNorm = Math.max(1e-12, norm2(b));
    let iters = 0;

    for (let k = 0; k < maxIter; k++) {
      if (norm2(r) / bNorm <= tol) break;
      const Ap = matvec(p);
      const pAp = dot(p, Ap);
      if (pAp <= 1e-18) break;
      const step = rz / pAp;
      for (let i = 0; i < n; i++) {
        x[i] += step * p[i];
        r[i] -= step * Ap[i];
        z[i] = invDiag[i] * r[i];
      }
      const rzNext = dot(r, z);
      const beta = rzNext / Math.max(1e-30, rz);
      for (let i = 0; i < n; i++) {
        p[i] = z[i] + beta * p[i];
      }
      rz = rzNext;
      iters = k + 1;
    }

    const centered = meanCenter(x);
    let energy = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const w = A[i][j];
        if (w > 0) {
          const diff = centered[i] - centered[j] - 1;
          energy += 0.5 * w * diff * diff;
        }
      }
    }

    return {
      scores: Array.from(centered),
      iterations: iters,
      residual: norm2(r) / bNorm,
      energyPerEdge: totalWeight > 0 ? energy / totalWeight : 0,
    };
  }

  /**
   * PageRank via Power Iteration on endorsement-flow A^T:
   * if i -> j (i beats j), loser j transfers endorsement mass to winner i.
   */
  function solvePageRank(nodes, edges, opts) {
    const damping = opts && opts.damping !== undefined ? Math.min(0.99, Math.max(0.1, Number(opts.damping))) : 0.85;
    const tol = opts && opts.tol !== undefined ? Number(opts.tol) : 1e-10;
    const maxIter = opts && opts.maxIter !== undefined ? Number(opts.maxIter) : 500;
    const { n, A } = buildAdjacency(nodes, edges);
    if (n === 0) return { scores: [], iterations: 0, residual: 0 };

    // In endorsement flow, loser j endorses winner i with weight A[i][j].
    const loserTotal = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        loserTotal[j] += A[i][j];
      }
    }

    let r = new Float64Array(n);
    r.fill(1 / n);
    let iters = 0;
    let diff = 1;

    for (let k = 0; k < maxIter; k++) {
      const next = new Float64Array(n);
      let danglingMass = 0;
      for (let j = 0; j < n; j++) {
        if (loserTotal[j] === 0) danglingMass += r[j];
      }
      const base = (1 - damping + damping * danglingMass) / n;
      next.fill(base);

      for (let i = 0; i < n; i++) {
        let incoming = 0;
        const row = A[i];
        for (let j = 0; j < n; j++) {
          const w = row[j];
          if (w > 0 && loserTotal[j] > 0) {
            incoming += (w / loserTotal[j]) * r[j];
          }
        }
        next[i] += damping * incoming;
      }

      diff = 0;
      for (let i = 0; i < n; i++) diff += Math.abs(next[i] - r[i]);
      r = next;
      iters = k + 1;
      if (diff <= tol) break;
    }

    return {
      scores: Array.from(r),
      iterations: iters,
      residual: diff,
    };
  }

  /**
   * HodgeRank: combinatorial Hodge decomposition on pairwise skew-symmetric win flow
   * Y_ij = (A_ij - A_ji) / (A_ij + A_ji) weighted by W_ij = A_ij + A_ji.
   * Gradient potential s solves (L_W + alpha * I) s = div_W(Y).
   * Curl residual c_ij = Y_ij - (s_i - s_j) quantifies cyclic Rock-Paper-Scissors inconsistency.
   */
  function solveHodgeRank(nodes, edges, opts) {
    const alpha = opts && opts.alpha !== undefined ? Math.max(1e-6, Number(opts.alpha)) : 1e-4;
    const { n, A } = buildAdjacency(nodes, edges);
    if (n === 0) return { scores: [], iterations: 0, curlRatio: 0, edgeCurls: [] };

    const W = Array.from({ length: n }, () => new Float64Array(n));
    const Y = Array.from({ length: n }, () => new Float64Array(n));
    const diag = new Float64Array(n);
    const rhs = new Float64Array(n);

    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const w = A[i][j] + A[j][i];
        if (w > 0) {
          const y = (A[i][j] - A[j][i]) / w;
          W[i][j] = w;
          W[j][i] = w;
          Y[i][j] = y;
          Y[j][i] = -y;
          diag[i] += w;
          diag[j] += w;
          rhs[i] += w * y;
          rhs[j] -= w * y;
        }
      }
    }

    for (let i = 0; i < n; i++) diag[i] += alpha;
    const invDiag = Float64Array.from(diag, (v) => 1 / v);

    function matvec(x) {
      const out = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        let acc = diag[i] * x[i];
        for (let j = 0; j < n; j++) {
          if (W[i][j] > 0) acc -= W[i][j] * x[j];
        }
        out[i] = acc;
      }
      return out;
    }

    const x = new Float64Array(n);
    const r = Float64Array.from(rhs);
    const z = new Float64Array(n);
    for (let i = 0; i < n; i++) z[i] = invDiag[i] * r[i];
    const p = Float64Array.from(z);
    let rz = dot(r, z);
    const bNorm = Math.max(1e-12, norm2(rhs));
    let iters = 0;

    for (let k = 0; k < 500; k++) {
      if (norm2(r) / bNorm <= 1e-10) break;
      const Ap = matvec(p);
      const pAp = dot(p, Ap);
      if (pAp <= 1e-18) break;
      const step = rz / pAp;
      for (let i = 0; i < n; i++) {
        x[i] += step * p[i];
        r[i] -= step * Ap[i];
        z[i] = invDiag[i] * r[i];
      }
      const rzNext = dot(r, z);
      const beta = rzNext / Math.max(1e-30, rz);
      for (let i = 0; i < n; i++) p[i] = z[i] + beta * p[i];
      rz = rzNext;
      iters = k + 1;
    }

    const s = meanCenter(x);
    let flowNormSq = 0;
    let curlNormSq = 0;
    const edgeCurls = [];
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const w = W[i][j];
        if (w > 0) {
          const grad = s[i] - s[j];
          const curl = Y[i][j] - grad;
          flowNormSq += w * Y[i][j] * Y[i][j];
          curlNormSq += w * curl * curl;
          edgeCurls.push({
            from: nodes[i].id,
            to: nodes[j].id,
            flow: Y[i][j],
            grad,
            curl,
            absCurl: Math.abs(curl),
            weight: w,
          });
        }
      }
    }

    return {
      scores: Array.from(s),
      iterations: iters,
      curlRatio: flowNormSq > 1e-12 ? Math.sqrt(curlNormSq / flowNormSq) : 0,
      edgeCurls,
    };
  }

  /**
   * Bradley-Terry MLE via Minorization-Maximization (MM) with tiny virtual tie prior
   * so undefeated/winless nodes stay finite and well-conditioned.
   */
  function solveBradleyTerry(nodes, edges, opts) {
    const prior = opts && opts.prior !== undefined ? Number(opts.prior) : 0.05;
    const maxIter = opts && opts.maxIter !== undefined ? Number(opts.maxIter) : 400;
    const tol = opts && opts.tol !== undefined ? Number(opts.tol) : 1e-9;
    const { n, A } = buildAdjacency(nodes, edges);
    if (n === 0) return { scores: [], iterations: 0 };

    const wins = new Float64Array(n);
    const games = Array.from({ length: n }, () => new Float64Array(n));
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const w = A[i][j];
        if (w > 0) {
          wins[i] += w;
          games[i][j] += w;
          games[j][i] += w;
        }
      }
    }

    let pi = new Float64Array(n);
    pi.fill(1);
    let iters = 0;

    for (let k = 0; k < maxIter; k++) {
      const next = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        let denom = prior / (pi[i] + 1);
        for (let j = 0; j < n; j++) {
          if (i !== j && games[i][j] > 0) {
            denom += games[i][j] / (pi[i] + pi[j]);
          }
        }
        next[i] = (wins[i] + 0.5 * prior) / Math.max(1e-12, denom);
      }
      // Normalize geometric mean to 1
      let logSum = 0;
      for (let i = 0; i < n; i++) logSum += Math.log(Math.max(1e-12, next[i]));
      const scale = Math.exp(-logSum / n);
      let maxDelta = 0;
      for (let i = 0; i < n; i++) {
        next[i] *= scale;
        maxDelta = Math.max(maxDelta, Math.abs(Math.log(next[i]) - Math.log(pi[i])));
      }
      pi = next;
      iters = k + 1;
      if (maxDelta <= tol) break;
    }

    const logScores = meanCenter(Float64Array.from(pi, (v) => Math.log(Math.max(1e-12, v))));
    return {
      scores: Array.from(logScores),
      iterations: iters,
    };
  }

  /**
   * Batch-symmetrized Elo: fixed-point gradient ascent on logistic expected score
   * (order-independent Elo on static directed graphs, centered around 1500).
   */
  function solveElo(nodes, edges, opts) {
    const kFactor = opts && opts.kFactor !== undefined ? Number(opts.kFactor) : 24;
    const maxIter = opts && opts.maxIter !== undefined ? Number(opts.maxIter) : 120;
    const { n, A } = buildAdjacency(nodes, edges);
    if (n === 0) return { scores: [], iterations: 0 };

    const rating = new Float64Array(n);
    rating.fill(1500);
    let iters = 0;

    for (let step = 0; step < maxIter; step++) {
      const delta = new Float64Array(n);
      const decay = kFactor / (1 + 0.04 * step);
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const w = A[i][j];
          if (w > 0) {
            const expectedI = 1 / (1 + Math.pow(10, (rating[j] - rating[i]) / 400));
            const move = decay * Math.min(w, 6) * (1 - expectedI) * 0.25;
            delta[i] += move;
            delta[j] -= move;
          }
        }
      }
      let maxMove = 0;
      for (let i = 0; i < n; i++) {
        // Gentle pull toward 1500 prevents unbounded drift on unbeaten nodes
        const pull = 0.004 * (1500 - rating[i]);
        const d = delta[i] + pull;
        rating[i] += d;
        maxMove = Math.max(maxMove, Math.abs(d));
      }
      iters = step + 1;
      if (maxMove < 1e-4) break;
    }

    // Center mean at 1500
    let sum = 0;
    for (let i = 0; i < n; i++) sum += rating[i];
    const shift = 1500 - sum / n;
    for (let i = 0; i < n; i++) rating[i] += shift;

    return {
      scores: Array.from(rating),
      iterations: iters,
    };
  }

  function rankArray(scores) {
    const n = scores.length;
    const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => scores[b] - scores[a]);
    const ranks = new Array(n);
    let i = 0;
    while (i < n) {
      let j = i;
      while (j + 1 < n && Math.abs(scores[order[j + 1]] - scores[order[i]]) < 1e-9) {
        j++;
      }
      const avgRank = (i + j) / 2 + 1;
      for (let k = i; k <= j; k++) ranks[order[k]] = avgRank;
      i = j + 1;
    }
    return ranks;
  }

  function spearmanRho(a, b) {
    const n = a.length;
    if (n < 2) return 1;
    const ra = rankArray(a);
    const rb = rankArray(b);
    let meanA = 0;
    let meanB = 0;
    for (let i = 0; i < n; i++) {
      meanA += ra[i];
      meanB += rb[i];
    }
    meanA /= n;
    meanB /= n;
    let num = 0;
    let denA = 0;
    let denB = 0;
    for (let i = 0; i < n; i++) {
      const da = ra[i] - meanA;
      const db = rb[i] - meanB;
      num += da * db;
      denA += da * da;
      denB += db * db;
    }
    const den = Math.sqrt(denA * denB);
    return den > 1e-12 ? num / den : 0;
  }

  function kendallTau(a, b) {
    const n = a.length;
    if (n < 2) return 1;
    let concordant = 0;
    let discordant = 0;
    let tiesA = 0;
    let tiesB = 0;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const da = a[i] - a[j];
        const db = b[i] - b[j];
        const sa = Math.abs(da) < 1e-9 ? 0 : da > 0 ? 1 : -1;
        const sb = Math.abs(db) < 1e-9 ? 0 : db > 0 ? 1 : -1;
        if (sa === 0 && sb === 0) continue;
        if (sa === 0) tiesA++;
        else if (sb === 0) tiesB++;
        else if (sa === sb) concordant++;
        else discordant++;
      }
    }
    const den = Math.sqrt((concordant + discordant + tiesA) * (concordant + discordant + tiesB));
    return den > 1e-12 ? (concordant - discordant) / den : 0;
  }

  function edgeAccuracy(nodes, edges, scores) {
    const indexById = new Map();
    nodes.forEach((node, i) => indexById.set(node.id, i));
    let correct = 0;
    let total = 0;
    for (const edge of edges) {
      const i = indexById.get(edge[0]);
      const j = indexById.get(edge[1]);
      const w = edge.length > 2 ? Number(edge[2]) : 1;
      if (i === undefined || j === undefined || i === j || !(w > 0)) continue;
      total += w;
      const diff = scores[i] - scores[j];
      if (Math.abs(diff) < 1e-9) correct += 0.5 * w;
      else if (diff > 0) correct += w;
    }
    return total > 0 ? correct / total : 1;
  }

  function solveAll(nodes, edges, opts) {
    const alpha = opts && opts.alpha !== undefined ? Number(opts.alpha) : 0.01;
    const damping = opts && opts.damping !== undefined ? Number(opts.damping) : 0.85;

    const springrank = solveSpringRank(nodes, edges, { alpha });
    const pagerank = solvePageRank(nodes, edges, { damping });
    const hodgerank = solveHodgeRank(nodes, edges, { alpha: Math.min(alpha, 0.01) });
    const bradleyterry = solveBradleyTerry(nodes, edges, {});
    const elo = solveElo(nodes, edges, {});

    const algos = {
      springrank: { ...springrank, name: "SpringRank", edgeAcc: edgeAccuracy(nodes, edges, springrank.scores) },
      pagerank: { ...pagerank, name: "PageRank", edgeAcc: edgeAccuracy(nodes, edges, pagerank.scores) },
      hodgerank: { ...hodgerank, name: "HodgeRank", edgeAcc: edgeAccuracy(nodes, edges, hodgerank.scores) },
      bradleyterry: { ...bradleyterry, name: "Bradley-Terry", edgeAcc: edgeAccuracy(nodes, edges, bradleyterry.scores) },
      elo: { ...elo, name: "Elo", edgeAcc: edgeAccuracy(nodes, edges, elo.scores) },
    };

    const keys = Object.keys(algos);
    const spearman = {};
    const kendall = {};
    for (const k1 of keys) {
      spearman[k1] = {};
      kendall[k1] = {};
      for (const k2 of keys) {
        spearman[k1][k2] = k1 === k2 ? 1 : spearmanRho(algos[k1].scores, algos[k2].scores);
        kendall[k1][k2] = k1 === k2 ? 1 : kendallTau(algos[k1].scores, algos[k2].scores);
      }
    }

    return { algos, keys, spearman, kendall };
  }

  return {
    PRESETS,
    solveSpringRank,
    solvePageRank,
    solveHodgeRank,
    solveBradleyTerry,
    solveElo,
    rankArray,
    spearmanRho,
    kendallTau,
    edgeAccuracy,
    solveAll,
  };
});
