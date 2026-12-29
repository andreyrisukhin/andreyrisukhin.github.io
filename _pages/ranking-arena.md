---
layout: page
title: Ranking Arena
permalink: /ranking-arena/
description: >-
  SpringRank vs. PageRank, HodgeRank, Bradley-Terry, and Elo on live directed graphs, built for The 10-Year Remake.
nav: false
---

<div class="ra" data-ranking-arena>
  <div class="ra-toolbar" role="region" aria-label="Algorithm and graph preset controls">
    <div class="ra-algos" role="group" aria-label="Ranking algorithm">
      <button type="button" class="ra-btn is-active" data-ra-algo="springrank" aria-pressed="true">SpringRank</button>
      <button type="button" class="ra-btn" data-ra-algo="pagerank" aria-pressed="false">PageRank</button>
      <button type="button" class="ra-btn" data-ra-algo="hodgerank" aria-pressed="false">HodgeRank</button>
      <button type="button" class="ra-btn" data-ra-algo="bradleyterry" aria-pressed="false">Bradley-Terry</button>
      <button type="button" class="ra-btn" data-ra-algo="elo" aria-pressed="false">Elo</button>
    </div>

    <div class="ra-actions">
      <label class="sr-only" for="ra-preset">Graph preset</label>
      <select id="ra-preset" class="ra-select" aria-label="Graph preset">
        <option value="hub-trap" selected>Hub trap (citation cartel)</option>
        <option value="rps-league">Rock-Paper-Scissors league</option>
        <option value="wolf-pack">Dominance hierarchy (noisy)</option>
        <option value="llm-arena">Sparse model arena</option>
        <option value="sparsity-cliff">Sparsity cliff (long ladder)</option>
      </select>
      <button type="button" class="ra-btn ra-btn--primary" id="ra-share">Copy link</button>
    </div>

  </div>

  <div class="ra-stage">
    <canvas id="ra-canvas" class="ra-canvas" role="img" aria-label="Interactive directed graph ranked vertically by the selected algorithm"></canvas>
  </div>

  <div class="ra-stats" role="region" aria-label="Live solver metrics">
    <div class="ra-stat">
      <span class="ra-stat__label">Edge accuracy</span>
      <span class="ra-stat__value" id="ra-stat-acc">0.0%</span>
    </div>
    <div class="ra-stat">
      <span class="ra-stat__label">Spring energy / edge</span>
      <span class="ra-stat__value" id="ra-stat-energy">0.000</span>
    </div>
    <div class="ra-stat">
      <span class="ra-stat__label">Hodge curl</span>
      <span class="ra-stat__value" id="ra-stat-curl">0.0%</span>
    </div>
    <div class="ra-stat">
      <span class="ra-stat__label">Solver iterations</span>
      <span class="ra-stat__value" id="ra-stat-iters">0</span>
    </div>
  </div>

  <div class="ra-meta-bar">
    <p class="ra-summary" id="ra-preset-summary"></p>
    <p class="ra-status" id="ra-status" role="status" aria-live="polite"></p>
  </div>

  <div class="ra-controls-row">
    <div class="ra-sliders">
      <label class="ra-slider-field" for="ra-alpha">
        <span>SpringRank alpha</span>
        <input id="ra-alpha" type="range" min="-4" max="0" step="0.25" value="-2">
        <output id="ra-alpha-val">0.01</output>
      </label>
      <label class="ra-slider-field" for="ra-damping">
        <span>PageRank damping d</span>
        <input id="ra-damping" type="range" min="0.50" max="0.99" step="0.01" value="0.85">
        <output id="ra-damping-val">0.85</output>
      </label>
    </div>
    <div class="ra-actions">
      <button type="button" class="ra-btn" id="ra-upset">Inject upset</button>
      <button type="button" class="ra-btn" id="ra-add-node">Add node</button>
      <button type="button" class="ra-btn" id="ra-reset">Reset</button>
    </div>
  </div>

  <hr class="ra-divider">

  <section class="ra-section">
    <div class="ra-section-head">
      <h2>Side-by-side ranks</h2>
    </div>
    <div class="ra-table-wrap">
      <table class="ra-table">
        <thead>
          <tr>
            <th>Node</th>
            <th>SpringRank</th>
            <th>PageRank</th>
            <th>HodgeRank</th>
            <th>Bradley-Terry</th>
            <th>Elo</th>
            <th>PR vs. SR</th>
          </tr>
        </thead>
        <tbody id="ra-table-body"></tbody>
      </table>
    </div>
  </section>

  <section class="ra-section">
    <div class="ra-section-head">
      <h2>Algorithm agreement</h2>
      <div class="ra-actions" role="group" aria-label="Correlation metric">
        <button type="button" class="ra-btn is-active" data-ra-metric="spearman" aria-pressed="true">Spearman rho</button>
        <button type="button" class="ra-btn" data-ra-metric="kendall" aria-pressed="false">Kendall tau</button>
      </div>
    </div>
    <div class="ra-table-wrap">
      <table class="ra-table">
        <thead id="ra-matrix-head"></thead>
        <tbody id="ra-matrix-body"></tbody>
      </table>
    </div>
  </section>

  <hr class="ra-divider">

  <section class="ra-section">
    <div class="ra-section-head">
      <h2>Scaling to 200k nodes (2M edges)</h2>
    </div>
    <p>
      The original SpringRank reference code solves the linear system with BiCGSTAB. On heavy-tailed graphs, hub degrees inflate the largest eigenvalue of the symmetrized Laplacian and stall unpreconditioned solvers. Adding diagonal Jacobi preconditioning to Conjugate Gradient (JCG) cuts runtime by <strong>45x</strong> at 100k nodes, bringing SpringRank within a ~4.5x constant factor of PageRank Power Iteration while scaling linearly in edges.
    </p>

    <div class="ra-bench-bars" aria-label="Solver runtime comparison on 100k-node scale-free directed graph">
      <div class="ra-bar-row">
        <span>PageRank (Power Iter)</span>
        <div class="ra-bar-track"><div class="ra-bar-fill" style="width: 1.5%"></div></div>
        <span class="ra-bar-val">0.08 s</span>
      </div>
      <div class="ra-bar-row">
        <span>SpringRank (Jacobi CG)</span>
        <div class="ra-bar-track"><div class="ra-bar-fill is-accent" style="width: 4.5%"></div></div>
        <span class="ra-bar-val">0.38 s</span>
      </div>
      <div class="ra-bar-row">
        <span>SpringRank (Plain CG)</span>
        <div class="ra-bar-track"><div class="ra-bar-fill" style="width: 59%"></div></div>
        <span class="ra-bar-val">10.09 s</span>
      </div>
      <div class="ra-bar-row">
        <span>SpringRank (BiCGSTAB)</span>
        <div class="ra-bar-track"><div class="ra-bar-fill" style="width: 100%"></div></div>
        <span class="ra-bar-val">17.11 s</span>
      </div>
    </div>

    <div class="ra-table-wrap">
      <table class="ra-table">
        <thead>
          <tr>
            <th>Topology</th>
            <th>Nodes / Edges</th>
            <th>PageRank Power</th>
            <th>SpringRank JCG</th>
            <th>Reference / Pitfall</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Scale-free (Zipf)</td>
            <td>100k / 971k</td>
            <td>0.08 s (24 iters)</td>
            <td class="is-active">0.38 s (21 iters)</td>
            <td>BiCGSTAB: 17.11 s (45x slower)</td>
          </tr>
          <tr>
            <td>Scale-free (Zipf)</td>
            <td>200k / 1.95M</td>
            <td>0.25 s (26 iters)</td>
            <td class="is-active">1.07 s (22 iters)</td>
            <td>Plain CG: 22.36 s (21x slower)</td>
          </tr>
          <tr>
            <td>Erdős-Rényi</td>
            <td>200k / 2.00M</td>
            <td>0.19 s (15 iters)</td>
            <td class="is-active">0.94 s (19 iters)</td>
            <td>Direct LU at 5k: 13.35 s (1,335x slower)</td>
          </tr>
          <tr>
            <td>2D Grid (low gap)</td>
            <td>200k / 797k</td>
            <td>0.26 s (79 iters)</td>
            <td class="is-active">2.76 s (251 iters)</td>
            <td>Use AMG preconditioner as alpha -> 0</td>
          </tr>
        </tbody>
      </table>
    </div>

    <details class="ra-details">
      <summary>Math & solver notes</summary>
      <div class="ra-details-body">
        <p>
          <strong>SpringRank</strong> (De Bacco, Larremore, and Moore, 2018) treats every directed win <code>i -> j</code> as a physical spring of rest length 1 and minimizes total energy <code>0.5 * sum A_ij * (s_i - s_j - 1)^2 + 0.5 * alpha * ||s||^2</code>. Setting the gradient to zero yields the symmetric positive definite linear system <code>(L_sym + alpha * I) s = d_out - d_in</code>.
        </p>
        <p>
          <strong>HodgeRank</strong> (Jiang et al., 2011) decomposes pairwise skew-symmetric win flow <code>Y_ij</code> into a globally consistent gradient <code>s_i - s_j</code> plus a divergence-free cyclic curl <code>c_ij</code>. High curl tells you the graph contains Rock-Paper-Scissors loops that no 1D ranking can resolve.
        </p>
        <p>
          Benchmarks measured in single-process Python 3.12 (<code>numpy 2.5.1</code>, <code>scipy 1.18.0</code>, tolerance <code>1e-8</code>, <code>alpha = 1e-2</code>, <code>d = 0.85</code>). On synthetic hierarchical tournaments (<code>N = 2,000</code>, mean degree 10), SpringRank beats PageRank by +0.04 to +0.17 Spearman rho and lands within 2.4 percentage points of Bayes-optimal edge prediction.
        </p>
      </div>
    </details>

  </section>

  <div class="ra-remake-banner">
    <p>
      <strong>Built for The 10-Year Remake:</strong> revisiting a favorite CS idea from ~10 years ago and pushing it 100x further with AI.
    </p>
    <a class="ra-btn ra-btn--primary" href="{{ '/remake/' | relative_url }}">See The 10-Year Remake</a>
  </div>
</div>

<script src="{{ '/assets/js/ranking-arena-core.js' | relative_url }}"></script>
<script src="{{ '/assets/js/ranking-arena-ui.js' | relative_url }}"></script>
