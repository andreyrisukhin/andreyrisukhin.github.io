const assert = require("node:assert/strict");
const core = require("../assets/js/ranking-arena-core.js");

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
}

test("SpringRank recovers exact linear chain spacing", () => {
  const nodes = [
    { id: "A", label: "A" },
    { id: "B", label: "B" },
    { id: "C", label: "C" },
    { id: "D", label: "D" },
  ];
  const edges = [
    ["A", "B", 1],
    ["B", "C", 1],
    ["C", "D", 1],
  ];
  const res = core.solveSpringRank(nodes, edges, { alpha: 1e-6 });
  assert.ok(res.scores[0] > res.scores[1]);
  assert.ok(res.scores[1] > res.scores[2]);
  assert.ok(res.scores[2] > res.scores[3]);
  assert.ok(Math.abs(res.scores[0] - res.scores[1] - 1) < 1e-3);
  assert.ok(res.energyPerEdge < 1e-4);
});

test("PageRank sums to 1 and ranks dominant winner highest", () => {
  const nodes = [
    { id: "A", label: "A" },
    { id: "B", label: "B" },
    { id: "C", label: "C" },
  ];
  const edges = [
    ["A", "B", 1],
    ["A", "C", 1],
    ["B", "C", 1],
  ];
  const res = core.solvePageRank(nodes, edges, { damping: 0.85 });
  const total = res.scores.reduce((acc, v) => acc + v, 0);
  assert.ok(Math.abs(total - 1) < 1e-6);
  assert.ok(res.scores[0] > res.scores[1]);
  assert.ok(res.scores[1] > res.scores[2]);
});

test("HodgeRank detects 100% curl on pure Rock-Paper-Scissors cycle and 0% on transitive chain", () => {
  const rpsNodes = [
    { id: "R", label: "Rock" },
    { id: "P", label: "Paper" },
    { id: "S", label: "Scissors" },
  ];
  const rpsEdges = [
    ["R", "S", 2],
    ["S", "P", 2],
    ["P", "R", 2],
  ];
  const rps = core.solveHodgeRank(rpsNodes, rpsEdges);
  assert.ok(rps.curlRatio > 0.99, `expected curlRatio > 0.99, got ${rps.curlRatio}`);

  const chainEdges = [
    ["R", "P", 1],
    ["P", "S", 1],
  ];
  const chain = core.solveHodgeRank(rpsNodes, chainEdges);
  assert.ok(chain.curlRatio < 1e-3, `expected curlRatio < 1e-3, got ${chain.curlRatio}`);
});

test("Hub trap preset separates SpringRank from PageRank", () => {
  const preset = core.PRESETS["hub-trap"];
  const all = core.solveAll(preset.nodes, preset.edges, { alpha: 0.01, damping: 0.85 });
  const srRanks = core.rankArray(all.algos.springrank.scores);
  const prRanks = core.rankArray(all.algos.pagerank.scores);
  // Apex (index 0) is #1 in SpringRank
  assert.equal(srRanks[0], 1);
  // Hub (index 3) is ranked higher by PageRank than by SpringRank
  assert.ok(prRanks[3] < srRanks[3], `expected Hub rank higher in PageRank (${prRanks[3]}) than SpringRank (${srRanks[3]})`);
});

test("All presets solve cleanly with finite scores and valid correlations", () => {
  for (const [id, preset] of Object.entries(core.PRESETS)) {
    const all = core.solveAll(preset.nodes, preset.edges, { alpha: 0.01, damping: 0.85 });
    for (const key of all.keys) {
      const a = all.algos[key];
      assert.equal(a.scores.length, preset.nodes.length, `${id}:${key} score count`);
      assert.ok(a.scores.every(Number.isFinite), `${id}:${key} finite scores`);
      assert.ok(a.edgeAcc >= 0 && a.edgeAcc <= 1, `${id}:${key} edgeAcc bounds`);
      for (const k2 of all.keys) {
        const rho = all.spearman[key][k2];
        const tau = all.kendall[key][k2];
        assert.ok(rho >= -1.0001 && rho <= 1.0001, `${id} spearman bounds`);
        assert.ok(tau >= -1.0001 && tau <= 1.0001, `${id} kendall bounds`);
      }
    }
  }
});

console.log(`ranking-arena-test: ${passed} passed`);
