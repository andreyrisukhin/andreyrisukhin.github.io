// The fireplace simulation: physical logs, sticks, and paper (world.mjs) feed
// hot gas into two small fluid solvers, one inside the firebox and one for the
// room in front of it. Light is computed from that gas (light.mjs). Everything
// is drawn as solid 2×2 pixel cells from fixed palettes.
import { Fluid } from "./fluid.mjs";
import { LIGHT_H, LIGHT_W, findLights, lightAt, lightField, surfaceMap } from "./light.mjs";
import { BOARDS, HEARTH, SCENE, archTopAt, boardCenter, clamp, generator, hash, insideOpening, noise, screenY } from "./scene.mjs";
import { EMBER_COLUMNS, MATERIALS, STEP, SUPPLIES, World, flameStrength, inHearth, segmentAt, segmentFlame } from "./world.mjs";

export { MATERIALS, STEP, SUPPLIES };
export const HIGHLIGHT = "#ffd994";
export const FIRE_COLORS = [null, "#7b1810", "#b82c12", "#e05212", "#f67d1a", "#ffa62b", "#ffca4e", "#ffe382", "#fff3bd", "#fffce6"];
const BARK = ["#3c271a", "#563826", "#70492f", "#895c3a", "#a47449"];
const TWIG = ["#483223", "#654730", "#825d3e", "#9e774f", "#b99262"];
const CHAR = ["#161210", "#221a16", "#30231d", "#402f26", "#523c30"];
const GRAIN = ["#543a24", "#745032", "#936940", "#b28754", "#cca067"];
const PAPER = ["#666053", "#877f6d", "#ada38c", "#cfc4a9", "#efe6ce"];
const IRON = ["#201a18", "#2d2421", "#3c2f29", "#4f3b31", "#66493a"];
const ASH = ["#362e2a", "#473c37", "#5c4e48"];
const BOOK_COVERS = [
  ["#3b1a16", "#58261c", "#773523", "#96462d", "#b55a39"],
  ["#1e2c1e", "#2d422a", "#3f5b3a", "#52754a", "#678f5c"],
  ["#1f2735", "#2d3a4e", "#3f516c", "#52698a", "#6882a6"],
  ["#3b2d16", "#57411d", "#765726", "#966f30", "#b4883d"],
];
const WATER = ["#5f7f92", "#8db0c2"];
const STEAM = ["#5a5550", "#857e76", "#b3aba1"];
const VISIBLE = 0.1;
const CELLS_W = SCENE.width / SCENE.pixel;
const CELLS_H = SCENE.height / SCENE.pixel;
const FLAME_LIMIT = 3200;
const FLAME_EDGE = 0.16;
// A cell already showing flame stays lit down to this, so edges do not blink on and off.
const FLAME_HOLD = 0.12;
const POCKET_REACH = 6;

export const DEFAULTS = Object.freeze({
  seed: 7,
  flameHeight: 1,
  turbulence: 1,
  sway: 0.6,
  wind: 0,
  puffHz: 2.6,
  burnScale: 1,
  emberSeconds: 300,
  friction: 1,
  logs: 3,
  lit: 1,
});

const LIMITS = {
  seed: [0, 2147483647],
  flameHeight: [0.3, 3],
  turbulence: [0, 3],
  sway: [0, 3],
  wind: [-3, 3],
  puffHz: [0.5, 8],
  burnScale: [0.01, 100],
  emberSeconds: [1, 86400],
  friction: [0, 2],
  logs: [0, 3],
  lit: [0, 1],
};

export function fireOptions(overrides = {}) {
  const options = { ...DEFAULTS };
  for (const [key, [low, high]] of Object.entries(LIMITS)) {
    const raw = overrides[key];
    const value = Number(raw);
    if (raw === undefined || raw === null || raw === "" || !Number.isFinite(value)) continue;
    options[key] = clamp(value, low, high);
  }
  options.seed = Math.floor(options.seed);
  options.logs = Math.round(options.logs);
  options.lit = Math.round(options.lit);
  return options;
}

export function heatIndex(heat) {
  if (!(heat >= VISIBLE)) return 0;
  const norm = clamp((heat - VISIBLE) / (1 - VISIBLE), 0, 1);
  return Math.min(FIRE_COLORS.length - 1, 1 + Math.floor(Math.pow(norm, 0.82) * (FIRE_COLORS.length - 1)));
}

const smooth = (low, high, value) => {
  const t = clamp((value - low) / (high - low), 0, 1);
  return t * t * (3 - 2 * t);
};

// Visit every grid cell covered by an item's on-screen capsule. v is the signed
// distance across the rod in radii; negative is the upper side, or the side
// facing the fire for an upright rod.
export function raster(item, ox, oy, cell, gw, gh, pad, visit) {
  const ax = item.a.x;
  const ay = screenY(item.a.y, item.a.z);
  const dx = item.b.x - ax;
  const dy = screenY(item.b.y, item.b.z) - ay;
  const len2 = dx * dx + dy * dy;
  const len = Math.sqrt(len2);
  const r = item.r + pad;
  let nx = len > 1e-6 ? -dy / len : 0;
  let ny = len > 1e-6 ? dx / len : 1;
  if (Math.abs(ny) > 0.3 ? ny < 0 : nx * ((ax + item.b.x) / 2 - HEARTH.center) < 0) {
    nx = -nx;
    ny = -ny;
  }
  const x0 = Math.max(0, Math.floor((Math.min(ax, ax + dx) - r - ox) / cell));
  const x1 = Math.min(gw - 1, Math.floor((Math.max(ax, ax + dx) + r - ox) / cell));
  const y0 = Math.max(0, Math.floor((Math.min(ay, ay + dy) - r - oy) / cell));
  const y1 = Math.min(gh - 1, Math.floor((Math.max(ay, ay + dy) + r - oy) / cell));
  for (let gy = y0; gy <= y1; gy++) {
    for (let gx = x0; gx <= x1; gx++) {
      const px = ox + (gx + 0.5) * cell;
      const py = oy + (gy + 0.5) * cell;
      const rx = px - ax;
      const ry = py - ay;
      const s = len2 > 1e-9 ? (rx * dx + ry * dy) / len2 : 0.5;
      const sc = s < 0 ? 0 : s > 1 ? 1 : s;
      const qx = ax + dx * sc - px;
      const qy = ay + dy * sc - py;
      if (qx * qx + qy * qy > r * r) continue;
      const z = item.a.z + (item.b.z - item.a.z) * sc;
      visit(gx, gy, s, (rx * nx + ry * ny) / Math.max(0.5, item.r), z, s * len, gy * gw + gx, len);
    }
  }
}

// Steep rods show their cut at the top; lying rods at the end nearer the viewer.
function faceEnd(item) {
  const dz = item.b.z - item.a.z;
  const steep = Math.abs(item.b.y - item.a.y) > Math.abs(item.b.x - item.a.x);
  if (steep) return item.a.y < item.b.y ? "a" : "b";
  if (Math.abs(dz) > 2) return dz > 0 ? "a" : "b";
  return "b";
}

function itemColor(item, s, v, along, len, light, time, gx, gy) {
  const level = clamp(Math.floor(light * 4), 0, 4);
  if (item.kind === "iron") return IRON[v < -0.2 ? Math.min(4, level + 1) : Math.max(0, level - 1)];
  const k = segmentAt(item, s);
  const char = item.chars[k];
  const burning = item.fire[k] > 0;
  const temp = item.heat[k];
  const coal = item.coal ? item.coal[k] : 0;
  // How brightly charred wood glows here: flame heat while it burns, then the coal it leaves.
  const glow = burning ? temp : Math.max(coal, temp > 0.3 ? temp : 0);
  const key = item.seed;
  const gu = Math.floor(along / 2);
  const gv = Math.floor((v + 1) * item.r * 0.5);
  const pulse = 0.45 + 0.35 * Math.sin(time * 1.8 + gu * 0.85 + gv * 2.1) + 0.2 * Math.sin(time * 4.3 + gu * 1.7 - gv * 1.3);
  const ember = (amount) => FIRE_COLORS[1 + Math.min(6, Math.floor((0.35 + 0.65 * pulse) * 5.8 * clamp(amount, 0, 1)))];
  if (item.kind === "paper") {
    if (Math.abs(v) > 0.55 && hash(gx * 3 + key, gy * 7) < 0.22) return null;
    const grain = hash(gx + key, gy * 5 + 3);
    if (grain < char) return burning && hash(gx * 5, gy + key) < 0.3 ? ember(0.6) : ASH[clamp(level - 1, 0, 2)];
    if (burning && grain < char + 0.18) return FIRE_COLORS[5 + Math.floor(pulse * 3)];
    return PAPER[hash(gx * 7 + key, gy * 3) < 0.3 ? Math.max(0, level - 1) : level];
  }
  if (item.kind === "book") {
    const cover = BOOK_COVERS[(-item.id - 1) % BOOK_COVERS.length];
    const grain = hash(gx * 5 + key, gy * 11 + 1);
    if (grain < char * 1.2 - 0.1) return burning && hash(gx * 3 + key, gy + 2) < 0.35 ? ember(0.7) : CHAR[level];
    if (burning && grain < char * 1.2 + 0.08) return FIRE_COLORS[4 + Math.floor(pulse * 3)];
    if (v < -0.45) return cover[Math.min(4, level + 1)];
    if (Math.abs(s - 0.18) < 0.03 || Math.abs(s - 0.82) < 0.03) return cover[Math.max(0, level - 1)];
    return cover[level];
  }
  const face = faceEnd(item);
  if ((s < 0 && face === "a") || (s > 1 && face === "b")) {
    const ring = Math.hypot(s < 0 ? -along : along - len, v * item.r) / Math.max(0.5, item.r);
    if (char > 0.3 && ring > 0.7) return CHAR[level];
    if ((burning || coal > 0.15) && char > 0.55 && ring < 0.5) return ember(glow);
    return GRAIN[clamp(level - (Math.floor(ring * 4) % 2), 0, 4)];
  }
  // Bark flakes off a burning log in patches, showing paler inner wood that splits into glowing alligator char.
  if (item.kind === "log" && hash(key + (gu >> 1) * 5, (gv >> 1) * 11 + 7) >= item.bark[k]) {
    const deep = clamp((char - 0.18) * 1.65, 0, 1);
    if (hash(gu * 11 + key, gv * 3 + 5) < deep * 1.3 - (v + 1) * 0.15) {
      const crack = gu % 3 === 0 || (gv + Math.floor(gu / 3)) % 3 === 0;
      if (glow > 0.12 && crack) return ember(Math.max(glow * 1.15, 0.55));
      return CHAR[clamp(v < -0.5 ? level + 1 : level, 0, 4)];
    }
    return GRAIN[clamp(level + (v < -0.55 ? 1 : 0) - (hash(gv * 13 + key, gu >> 3) < 0.3 ? 1 : 0), 0, 4)];
  }
  if (hash(gu * 7 + key, gv * 13) < char * 1.35 - (v + 1) * 0.3 + 0.1) {
    // Hot char glows along fissure seams even after its flame has died.
    const seam = (gu + gv) % 3 === 0;
    if (glow > 0.12 && (seam ? hash(gu * 3 + key, gv * 5 + 1) < (0.42 + 0.35 * coal) * char : hash(gu * 3 + key, gv * 5 + 1) < 0.18 * char)) {
      return ember(Math.max(glow, burning ? 0.55 : 0));
    }
    return CHAR[clamp(v < -0.55 && burning ? Math.min(4, level + 1) : level, 0, 4)];
  }
  // Fire-facing rim highlight gives logs cylindrical 3D depth in the firelight.
  const rim = v < -0.58 && light > 0.25 ? 1 : v > 0.55 ? -1 : 0;
  const index = clamp(level + rim - (hash(key + (gu >> 2), gv * 7 + 3) < 0.3 ? 1 : 0), 0, 4);
  return (item.kind === "stick" ? TWIG : BARK)[index];
}

export function createFire(overrides = {}, savedState = null) {
  const options = fireOptions(overrides);
  const random = generator(options.seed);
  const world = new World(options, random);
  if (!savedState) {
    world.buildTeepee({ logs: options.logs, lit: options.lit > 0 });
    world.spawnSpare();
    world.spawnSpare();
  }
  const inner = new Fluid({
    x: HEARTH.left,
    y: 100,
    cell: 2,
    width: (HEARTH.right - HEARTH.left) / 2,
    height: 75,
    solid: (x, y) => y < archTopAt(x) + 1,
    // The flue above the arch draws hot gas up the chimney.
    sink: (x, y) => (y < archTopAt(x) + 10 && Math.abs(x - HEARTH.center) < 34 ? 0.15 : 0),
  });
  const outer = new Fluid({ x: 0, y: 0, cell: 4, width: SCENE.width / 4, height: SCENE.height / 4 });
  for (const fluid of [inner, outer]) {
    const n = fluid.w * fluid.h;
    fluid.owner = new Int32Array(n);
    fluid.along = new Float32Array(n);
    fluid.depth = new Float32Array(n);
    fluid.part = new Float32Array(n);
  }
  const surfaces = surfaceMap();
  // Light is worked out once per step; frames between steps blend the last two.
  const light = new Float32Array(LIGHT_W * LIGHT_H).fill(0.13);
  const lightBefore = new Float32Array(LIGHT_W * LIGHT_H).fill(0.13);
  const lightAfter = new Float32Array(LIGHT_W * LIGHT_H).fill(0.13);
  const occluders = new Float32Array(LIGHT_W * LIGHT_H);
  const cellsZ = new Float32Array(CELLS_W * CELLS_H);
  const cellItem = new Int32Array(CELLS_W * CELLS_H);
  const cellS = new Float32Array(CELLS_W * CELLS_H);
  const cellV = new Float32Array(CELLS_W * CELLS_H);
  const cellAlong = new Float32Array(CELLS_W * CELLS_H);
  const cellLength = new Float32Array(CELLS_W * CELLS_H);
  const touched = new Int32Array(CELLS_W * CELLS_H);
  const salt = options.seed % 997;
  const flames = [];
  const innerGrid = new Float32Array(CELLS_W * CELLS_H);
  const outerGrid = new Float32Array(CELLS_W * CELLS_H);
  const flameZ = new Float32Array(CELLS_W * CELLS_H);
  const roots = new Map([
    [innerGrid, new Uint8Array(CELLS_W * CELLS_H)],
    [outerGrid, new Uint8Array(CELLS_W * CELLS_H)],
  ]);
  const attached = new Uint8Array(CELLS_W * CELLS_H);
  const outlined = new Uint8Array(CELLS_W * CELLS_H);
  const queue = new Int32Array(CELLS_W * CELLS_H);
  const wet = new Uint8Array(CELLS_W * CELLS_H);
  const shown = new Map([
    [innerGrid, new Uint8Array(CELLS_W * CELLS_H)],
    [outerGrid, new Uint8Array(CELLS_W * CELLS_H)],
  ]);
  // Where things were at the start of the current step, for drawing between steps.
  const startOfStep = new Map();
  let steps = 0;
  let pending = 0;
  let output = 0;
  let lightDirty = false;
  let stepsSinceLight = 0;

  // Items become obstacles in the gas, and burning ones release heat from their upper surfaces.
  function feed(fluid, isInner, exposure, time) {
    const { w, h, owner, along, depth, part } = fluid;
    fluid.block.set(fluid.wall);
    owner.fill(0);
    depth.fill(Infinity);
    const items = [...world.items, ...world.fixtures];
    items.forEach((item, k) =>
      raster(item, fluid.x, fluid.y, fluid.cell, w, h, fluid.cell * 0.35, (gx, gy, s, v, z, distance, i) => {
        if (isInner ? z < -item.r : z >= -item.r) return;
        fluid.block[i] = 1;
        if (z < depth[i]) {
          depth[i] = z;
          owner[i] = k + 1;
          along[i] = distance;
          part[i] = s;
        }
      })
    );
    const low = items.map((item) => Math.max(screenY(item.a.y, item.a.z), screenY(item.b.y, item.b.z)) + item.r);
    const high = items.map((item) => Math.min(screenY(item.a.y, item.a.z), screenY(item.b.y, item.b.z)) - item.r);
    const phase = 2 * Math.PI * options.puffHz * time;
    const t = fluid.t;
    const block = fluid.block;
    for (let i = w; i < w * h - w; i++) {
      const k = owner[i] - 1;
      if (k < 0) continue;
      const item = items[k];
      const segment = segmentAt(item, part[i]);
      const gx = i % w;
      const strength = segmentFlame(item, segment);
      if (!strength) {
        // Glowing coal warms the air just above it, without flame.
        const coal = item.coal ? item.coal[segment] : 0;
        if (coal > 0.05) fluid.add(i - w, coal * 0.22, 0.05);
        continue;
      }
      // Burning gas leaves any exposed face; one tucked under another item escapes through the first gap above it.
      let j = i - w;
      for (let up = 0; up < 4 && j >= w && block[j] && owner[j] !== owner[i] && !fluid.wall[j]; up++) j -= w;
      if (block[j]) j = gx > 0 && !block[i - 1] ? i - 1 : gx < w - 1 && !block[i + 1] ? i + 1 : -1;
      if (j < 0) continue;
      const py = fluid.y + (Math.floor(i / w) + 0.5) * fluid.cell;
      const rise = clamp((low[k] - py) / Math.max(24, low[k] - high[k]), 0, 1);
      // Flame sheets crawl and surge upward along the wood grain instead of pulsing in place.
      const travel = along[i] * 0.095 - time * 1.45;
      const grainWave = 0.65 * noise(travel + (item.seed % 89), time * 0.65) + 0.35 * noise(travel * 2.05 + 17, time * 1.3);
      const jet = item.kind === "paper" ? 1 : smooth(0.24, 0.66, grainWave);
      const pulse = 0.62 + 0.38 * Math.sin(phase + along[i] * 0.075 - time * 1.9 + item.seed);
      const value = Math.min(1.05, strength * (1 - 0.48 * rise) * (0.18 + 0.82 * jet) * pulse);
      fluid.add(j, value * 0.7, (value * 2) / fluid.cell);
      if (random() < 0.64 * (0.28 + 0.72 * jet)) emit(fluid, j, Math.min(1, value * 1.25), isInner, depth[i] + (random() * 2 - 1) * item.r);
    }
    if (!isInner) {
      // Burning floorboards give off low, flickering flame.
      const boards = world.boards.fire;
      for (let n = 0; n < boards.length; n++) {
        if (!boards[n]) continue;
        const center = boardCenter(n);
        const j = fluid.cellAt(center.x + (random() - 0.5) * BOARDS.width, center.sy - BOARDS.height / 2 - 1);
        if (j < 0) continue;
        const value = boards[n] * 0.75 * (0.6 + 0.4 * noise(n * 0.37, time * 1.3));
        fluid.add(j, value * 0.7, (value * 2) / fluid.cell);
        if (random() < 0.45 * boards[n]) emit(fluid, j, Math.min(1, value * 1.2), false, center.z);
      }
    }
    if (isInner) {
      for (let c = 0; c < EMBER_COLUMNS; c++) {
        const glow = world.embers[c];
        if (glow > 0.02) fluid.add((h - 1) * w + c, glow * 0.45 * (0.35 + 0.65 * noise(c * 0.4, time * 1.2)), 0.1);
      }
    }
    const match = world.match;
    if (match && match.z >= 0 === isInner) {
      const i = fluid.cellAt(match.x, match.y - 3);
      if (i >= 0) {
        for (const j of [i - 1, i, i + 1]) fluid.add(j, 0.95, 0.5);
        if (random() < 0.7) emit(fluid, i, 0.75, isInner, match.z);
      }
    }
  }

  // The gas just around each section of wood: above it, to each side, and below.
  // Sampled in place, so wood hidden behind other wood still feels the heat.
  function expose(exposure) {
    const floor = new Float32Array(world.boards.fire.length);
    for (let n = 0; n < floor.length; n++) {
      const center = boardCenter(n);
      floor[n] = outer.temperatureAt(center.x, center.sy - BOARDS.height);
    }
    exposure.floor = floor;
    for (const item of [...world.items, ...world.fixtures]) {
      const n = item.heat.length;
      const felt = new Float32Array(n);
      for (let k = 0; k < n; k++) {
        const s = (k + 0.5) / n;
        const z = item.a.z + (item.b.z - item.a.z) * s;
        const fluid = z >= -item.r ? inner : outer;
        const x = item.a.x + (item.b.x - item.a.x) * s;
        const y = screenY(item.a.y + (item.b.y - item.a.y) * s, z);
        const reach = item.r + fluid.cell * 1.5;
        felt[k] = Math.max(
          fluid.temperatureAt(x, y - reach),
          fluid.temperatureAt(x - reach, y),
          fluid.temperatureAt(x + reach, y),
          0.6 * fluid.temperatureAt(x, y + reach)
        );
      }
      exposure.set(item, felt);
    }
  }

  // Flame is drawn from small parcels of burning gas. Each one rides the
  // solver's velocity, rises on its own buoyancy, licks around solid items,
  // and cools as it goes. Parcels also heat the gas they pass through, which
  // feeds the updraft that carries them.
  function emit(fluid, j, heat, isInner, z) {
    if (flames.length >= FLAME_LIMIT) return;
    const x = fluid.x + ((j % fluid.w) + random()) * fluid.cell;
    const y = fluid.y + (Math.floor(j / fluid.w) + random()) * fluid.cell;
    flames.push({
      x,
      y,
      px: x,
      py: y,
      vx: 0,
      vy: -(0.8 + heat * 1.4),
      heat,
      ph: heat,
      z,
      age: 0,
      cool: 0.045 + 0.045 * random(),
      wobble: random() * 1000,
      inner: isInner,
    });
  }

  function moveFlames(time) {
    let kept = 0;
    for (const parcel of flames) {
      const fluid = parcel.inner ? inner : outer;
      const gx = (parcel.x - fluid.x) / fluid.cell - 0.5;
      const gy = (parcel.y - fluid.y) / fluid.cell - 0.5;
      // Rising fire tongues curl in smooth upward-traveling S-waves and converge toward the chimney flue.
      const wander = noise(parcel.wobble, parcel.age * 0.28) - 0.5;
      const ribbonCurl = Math.sin(parcel.y * 0.095 + time * 4.6 + parcel.wobble * 0.025) * 0.26 * (0.45 + 0.55 * clamp(parcel.age / 10, 0, 1));
      const draftPull = parcel.inner ? (HEARTH.center - parcel.x) * 0.0082 * clamp((242 - parcel.y) / 85, 0, 1) : 0;
      parcel.vx +=
        (fluid.sample(fluid.u, gx, gy) * fluid.cell - parcel.vx) * 0.32 +
        draftPull +
        (wander * 0.58 + ribbonCurl + (random() - 0.5) * 0.1) * options.turbulence;
      parcel.vy += (fluid.sample(fluid.v, gx, gy) * fluid.cell - parcel.vy) * 0.045 - 0.31 * parcel.heat;
      parcel.vx = clamp(parcel.vx, -6, 6);
      parcel.vy = clamp(parcel.vy, -9, 3);
      parcel.px = parcel.x;
      parcel.py = parcel.y;
      parcel.ph = parcel.heat;
      parcel.x += parcel.vx;
      parcel.y += parcel.vy;
      let i = fluid.cellAt(parcel.x, parcel.y);
      if (i >= 0 && fluid.block[i] && !fluid.wall[i]) {
        // Blocked by wood: slide along it instead of passing through.
        parcel.y = parcel.py;
        parcel.x += parcel.vx >= 0 ? 1.5 : -1.5;
        parcel.vy *= 0.3;
        parcel.heat *= 0.94;
        i = fluid.cellAt(parcel.x, parcel.y);
      }
      parcel.heat *= 1 - parcel.cool / options.flameHeight;
      parcel.age++;
      if (parcel.heat < 0.08 || i < 0 || fluid.wall[i]) continue;
      if (!fluid.block[i] && fluid.t[i] < parcel.heat * 0.85) fluid.t[i] = parcel.heat * 0.85;
      flames[kept++] = parcel;
    }
    flames.length = kept;
  }

  // Falling water cools the gas it passes through and knocks down flame around it.
  function quench() {
    wet.fill(0);
    for (const drop of world.drops) {
      const fluid = drop.z >= 0 ? inner : outer;
      const i = fluid.cellAt(drop.x, drop.y);
      if (i >= 0) fluid.t[i] *= 0.6;
      const gx = Math.floor(drop.x / SCENE.pixel);
      const gy = Math.floor(drop.y / SCENE.pixel);
      for (let y = Math.max(0, gy - 2); y <= Math.min(CELLS_H - 1, gy + 2); y++) {
        for (let x = Math.max(0, gx - 2); x <= Math.min(CELLS_W - 1, gx + 2); x++) wet[y * CELLS_W + x] = 1;
      }
    }
    for (const parcel of flames) {
      const gx = Math.floor(parcel.x / SCENE.pixel);
      const gy = Math.floor(parcel.y / SCENE.pixel);
      if (gx >= 0 && gy >= 0 && gx < CELLS_W && gy < CELLS_H && wet[gy * CELLS_W + gx]) parcel.heat *= 0.5;
    }
  }

  function flowAt(x, y) {
    const fluid = insideOpening(x, y) ? inner : outer;
    if (fluid.cellAt(x, y) < 0) return null;
    const gx = (x - fluid.x) / fluid.cell - 0.5;
    const gy = (y - fluid.y) / fluid.cell - 0.5;
    const scale = fluid.cell / STEP;
    return { u: fluid.sample(fluid.u, gx, gy) * scale, v: fluid.sample(fluid.v, gx, gy) * scale, t: fluid.sample(fluid.t, gx, gy) };
  }

  function advance(physicsOnly = false) {
    startOfStep.clear();
    for (const item of world.items) startOfStep.set(item, [{ ...item.a }, { ...item.b }]);
    world.physics(STEP);
    if (physicsOnly) {
      world.impacts = [];
      return;
    }
    steps++;
    const time = steps * STEP;
    world.kick();
    const exposure = new Map();
    feed(inner, true, exposure, time);
    feed(outer, false, exposure, time);
    const gas = {
      vorticity: 0.28 * options.turbulence,
      cooling: 0.075 / options.flameHeight,
      decay: 0.004,
      sway: options.sway,
      wind: options.wind,
      time,
      salt,
    };
    inner.step({ ...gas, buoyancy: 0.3 });
    outer.step({ ...gas, buoyancy: 0.15 });
    moveFlames(time);
    expose(exposure);
    world.burn(STEP, exposure);
    world.updateDrops(STEP);
    if (world.drops.length) quench();
    world.updateSparks(STEP, flowAt);
    for (const item of world.items) {
      if (!item.burning || random() > flameStrength(item) * 0.12) continue;
      const point = { x: item.a.x + (item.b.x - item.a.x) * random(), y: Math.min(item.a.y, item.b.y) };
      world.burst(point.x, screenY(point.y, (item.a.z + item.b.z) / 2) - item.r, 1, 0.5);
      if (item.kind === "log" && inHearth(item) && random() < 0.04) world.pop(point.x, screenY(point.y, (item.a.z + item.b.z) / 2) - item.r);
    }
    lightDirty = true;
    stepsSinceLight++;
  }

  // Each solid's nearest surface in every 2×2 cell it covers. Returns how many cells were touched.
  function rasterSolids(solids) {
    let count = 0;
    cellsZ.fill(Infinity);
    solids.forEach((item, k) =>
      raster(item, 0, 0, SCENE.pixel, CELLS_W, CELLS_H, 0, (gx, gy, s, v, z, distance, i, len) => {
        if (z >= cellsZ[i]) return;
        if (cellsZ[i] === Infinity) touched[count++] = i;
        cellsZ[i] = z;
        cellItem[i] = k;
        cellS[i] = s;
        cellV[i] = v;
        cellAlong[i] = distance;
        cellLength[i] = len;
      })
    );
    return count;
  }

  function updateLight(field, solids, count, time) {
    occluders.fill(-Infinity);
    for (let n = 0; n < count; n++) {
      const i = touched[n];
      if (cellsZ[i] < 0 || solids[cellItem[i]].static) continue;
      const j = ((i / CELLS_W) >> 1) * LIGHT_W + (i % CELLS_W >> 1);
      if (cellsZ[i] > occluders[j]) occluders[j] = cellsZ[i];
    }
    const outerLights = outer.active > 0 ? findLights(outer, -20, 4, 4) : [];
    if (world.match) outerLights.push({ ...world.match, power: 0.35 });
    return lightField(field, { surfaces, inner: findLights(inner, HEARTH.depth / 2), outer: outerLights, occluders, candle: true, time });
  }

  // An item as it stands part way through the current step. The item in hand is drawn where it is.
  function between(item, blend) {
    const start = startOfStep.get(item);
    if (!start || blend >= 1 || world.grab?.item === item) return item;
    const at = (from, to) => ({ x: from.x + (to.x - from.x) * blend, y: from.y + (to.y - from.y) * blend, z: from.z + (to.z - from.z) * blend });
    const view = Object.create(item);
    view.a = at(start[0], item.a);
    view.b = at(start[1], item.b);
    return view;
  }

  const cloneItem = (item) => ({
    ...item,
    a: { ...item.a },
    b: { ...item.b },
    heat: Float32Array.from(item.heat),
    fire: Float32Array.from(item.fire),
    chars: Float32Array.from(item.chars),
    bark: Float32Array.from(item.bark),
    coal: Float32Array.from(item.coal),
    wet: Float32Array.from(item.wet),
  });

  function saveState() {
    const startById = new Map();
    for (const [item, pair] of startOfStep) startById.set(item.id, [{ ...pair[0] }, { ...pair[1] }]);
    return {
      randomState: random.getState(),
      world: {
        items: world.items.map(cloneItem),
        fixtures: world.fixtures.map(cloneItem),
        sparks: world.sparks.map((s) => ({ ...s })),
        impacts: world.impacts.map((imp) => ({ ...imp })),
        contacts: world.contacts.map((c) => [c[0], c[1]]),
        embers: Float32Array.from(world.embers),
        ash: Float32Array.from(world.ash),
        grab: world.grab ? { ...world.grab, itemId: world.grab.item.id } : null,
        match: world.match ? { ...world.match } : null,
        ids: world.ids,
        spareTimer: world.spareTimer,
        drops: world.drops.map((d) => ({ ...d })),
        steam: world.steam.map((s) => ({ ...s })),
        events: world.events.map((e) => ({ ...e })),
        pourCarry: world.pourCarry,
        sparkBudget: world.sparkBudget,
        ticks: world.ticks,
        knocks: new Map(world.knocks),
        boards: {
          heat: Float32Array.from(world.boards.heat),
          fire: Float32Array.from(world.boards.fire),
          fuel: Float32Array.from(world.boards.fuel),
          char: Float32Array.from(world.boards.char),
          vigor: Float32Array.from(world.boards.vigor),
          contact: Float32Array.from(world.boards.contact),
          wet: Float32Array.from(world.boards.wet),
          rug: Uint8Array.from(world.boards.rug),
        },
      },
      inner: { u: Float32Array.from(inner.u), v: Float32Array.from(inner.v), t: Float32Array.from(inner.t), active: inner.active },
      outer: { u: Float32Array.from(outer.u), v: Float32Array.from(outer.v), t: Float32Array.from(outer.t), active: outer.active },
      flames: flames.map((f) => ({ ...f })),
      lightBefore: Float32Array.from(lightBefore),
      lightAfter: Float32Array.from(lightAfter),
      shownInner: Uint8Array.from(shown.get(innerGrid)),
      shownOuter: Uint8Array.from(shown.get(outerGrid)),
      startById,
      steps,
      pending,
      output,
      lightDirty,
      stepsSinceLight,
    };
  }

  if (savedState) {
    random.setState(savedState.randomState);
    world.items = savedState.world.items.map(cloneItem);
    world.fixtures = savedState.world.fixtures.map(cloneItem);
    world.sparks = savedState.world.sparks.map((s) => ({ ...s }));
    world.impacts = savedState.world.impacts.map((imp) => ({ ...imp }));
    world.contacts = savedState.world.contacts.map((c) => [c[0], c[1]]);
    world.embers.set(savedState.world.embers);
    world.ash.set(savedState.world.ash);
    world.grab = savedState.world.grab
      ? { ...savedState.world.grab, item: world.items.find((it) => it.id === savedState.world.grab.itemId) || null }
      : null;
    world.match = savedState.world.match ? { ...savedState.world.match } : null;
    world.ids = savedState.world.ids;
    world.spareTimer = savedState.world.spareTimer;
    world.drops = savedState.world.drops.map((d) => ({ ...d }));
    world.steam = savedState.world.steam.map((s) => ({ ...s }));
    world.events = savedState.world.events.map((e) => ({ ...e }));
    world.pourCarry = savedState.world.pourCarry;
    world.sparkBudget = savedState.world.sparkBudget;
    world.ticks = savedState.world.ticks;
    world.knocks = new Map(savedState.world.knocks);
    for (const key of ["heat", "fire", "fuel", "char", "vigor", "contact", "wet", "rug"]) {
      world.boards[key].set(savedState.world.boards[key]);
    }
    inner.u.set(savedState.inner.u);
    inner.v.set(savedState.inner.v);
    inner.t.set(savedState.inner.t);
    inner.active = savedState.inner.active;
    outer.u.set(savedState.outer.u);
    outer.v.set(savedState.outer.v);
    outer.t.set(savedState.outer.t);
    outer.active = savedState.outer.active;
    flames.push(...savedState.flames.map((f) => ({ ...f })));
    lightBefore.set(savedState.lightBefore);
    lightAfter.set(savedState.lightAfter);
    shown.get(innerGrid).set(savedState.shownInner);
    shown.get(outerGrid).set(savedState.shownOuter);
    for (const item of world.items) {
      const pair = savedState.startById.get(item.id);
      if (pair) startOfStep.set(item, [{ ...pair[0] }, { ...pair[1] }]);
    }
    steps = savedState.steps;
    pending = savedState.pending;
    output = savedState.output;
    lightDirty = savedState.lightDirty;
    stepsSinceLight = savedState.stepsSinceLight;
  } else {
    for (let i = 0; i < 60; i++) advance(true);
    for (let i = 0; i < 24; i++) advance();
  }

  function ensureLight() {
    if (!lightDirty) return;
    const time = steps * STEP;
    const solids = [...world.items, ...world.fixtures, ...world.statics];
    const count = rasterSolids(solids);
    const passes = Math.min(stepsSinceLight, 8);
    for (let k = 0; k < passes; k++) {
      lightBefore.set(lightAfter);
      output = updateLight(lightAfter, solids, count, time);
    }
    lightDirty = false;
    stepsSinceLight = 0;
  }

  // highlight: id of an item to outline, such as the one under the pointer.
  // blend: how far the frame falls between the previous step (0) and the latest (1).
  function render(highlight = 0, blend = 1) {
    ensureLight();
    blend = clamp(blend, 0, 1);
    const time = (steps - 1 + blend) * STEP;
    const solids = [...world.items.map((item) => between(item, blend)), ...world.fixtures, ...world.statics];
    const count = rasterSolids(solids);
    for (let i = 0; i < light.length; i++) light[i] = lightBefore[i] + (lightAfter[i] - lightBefore[i]) * blend;

    const layers = {
      back: [],
      bed: [],
      flames: [],
      front: [],
      floor: [],
      room: [],
      outer: [],
      sparks: [],
      water: [],
      steam: [],
      smoke: [],
      blue: [],
    };
    innerGrid.fill(0);
    outerGrid.fill(0);
    flameZ.fill(Infinity);
    for (const root of roots.values()) root.fill(0);
    for (const parcel of flames) splat(parcel.inner ? innerGrid : outerGrid, parcel, blend);
    for (const [grid, was] of shown) {
      for (let i = 0; i < grid.length; i++) if (was[i] && grid[i] >= FLAME_HOLD && grid[i] < FLAME_EDGE) grid[i] = FLAME_EDGE;
    }
    attach(innerGrid);
    attach(outerGrid);
    for (const [grid, was] of shown) for (let i = 0; i < grid.length; i++) was[i] = grid[i] >= FLAME_EDGE ? 1 : 0;
    for (const [grid, list] of [
      [innerGrid, layers.flames],
      [outerGrid, layers.outer],
    ]) {
      for (let i = 0; i < grid.length; i++) {
        if (grid[i] >= FLAME_EDGE) list.push(i % CELLS_W, Math.floor(i / CELLS_W), FIRE_COLORS[heatIndex(grid[i])]);
      }
    }
    for (let n = 0; n < count; n++) {
      const i = touched[n];
      const gx = i % CELLS_W;
      const gy = (i / CELLS_W) | 0;
      const item = solids[cellItem[i]];
      const color = itemColor(item, cellS[i], cellV[i], cellAlong[i], cellLength[i], lightAt(light, gx * 2 + 1, gy * 2 + 1), time, gx, gy);
      if (!color) continue;
      const z = cellsZ[i];
      // Wood behind the flame in this cell shows through only where the flame is thin.
      const behind = innerGrid[i] >= FLAME_EDGE && flameZ[i] < z;
      (z < 0 ? layers.room : behind ? layers.back : layers.front).push(gx, gy, color);
    }
    layers.outline = [];
    if (highlight) {
      outlined.fill(0);
      for (let n = 0; n < count; n++) if (solids[cellItem[touched[n]]].id === highlight) outlined[touched[n]] = 1;
      for (let n = 0; n < count; n++) {
        const i = touched[n];
        if (outlined[i] !== 1) continue;
        const gx = i % CELLS_W;
        for (const j of [i - CELLS_W, i + CELLS_W, gx > 0 ? i - 1 : -1, gx < CELLS_W - 1 ? i + 1 : -1]) {
          if (j < 0 || j >= outlined.length || outlined[j]) continue;
          outlined[j] = 2;
          layers.outline.push(j % CELLS_W, Math.floor(j / CELLS_W), HIGHLIGHT);
        }
      }
    }
    // Subtle rising chimney smoke wisps from warm cooling gas above the flames.
    const innerRoot = roots.get(innerGrid);
    const flueLeft = HEARTH.left / SCENE.pixel;
    const flueTop = 100 / SCENE.pixel;
    for (let gy = 0; gy < inner.h; gy++) {
      for (let gx = 0; gx < inner.w; gx++) {
        const fi = gy * inner.w + gx;
        const temp = inner.t[fi];
        if (temp < 0.035 || temp > 0.24 || inner.block[fi]) continue;
        const cx = flueLeft + gx;
        const cy = flueTop + gy;
        const ci = cy * CELLS_W + cx;
        if (innerGrid[ci] >= FLAME_EDGE) continue;
        const wisp = noise(cx * 0.24, cy * 0.18 + time * 1.65);
        if (wisp > 0.56) {
          const density = clamp(((wisp - 0.56) / 0.44) * Math.min(1, temp * 7), 0, 1);
          layers.smoke.push(cx, cy, density);
        }
      }
    }
    // Delicate oxygen-rich blue wood-gas pyrolysis kisses along the bottom base of active flame roots.
    for (let i = CELLS_W; i < innerGrid.length - CELLS_W; i++) {
      if (!innerRoot[i] || innerGrid[i] < 0.36) continue;
      if (innerGrid[i + CELLS_W] >= FLAME_EDGE) continue;
      const gx = i % CELLS_W;
      const gy = (i / CELLS_W) | 0;
      if (noise(gx * 0.65, time * 3.1 + gy * 0.4) > 0.52) {
        layers.blue.push(gx, gy, clamp(innerGrid[i], 0, 1));
      }
    }
    // Deep glowing coal mound with breathing orange-gold core and pale ash crust under the grate.
    const left = HEARTH.left / SCENE.pixel;
    const floorRow = Math.floor(HEARTH.floor / SCENE.pixel);
    for (let c = 0; c < EMBER_COLUMNS; c++) {
      const glow = world.embers[c];
      const ash = world.ash[c];
      if (glow < 0.02 && ash < 0.03) continue;
      const centerBoost = 1 - Math.abs(c - EMBER_COLUMNS * 0.5) / (EMBER_COLUMNS * 0.55);
      const height = 1 + Math.round(glow * 3.2 + ash * 1.7 + Math.max(0, centerBoost) * glow * 1.1);
      for (let k = 0; k < height; k++) {
        if (k === height - 1 && k > 0 && hash(c, 11 + k) > 0.62) continue;
        const draft = 0.42 + 0.58 * noise(c * 0.55 + k * 2.3, time * 1.05);
        const heat = glow * draft * (k === 0 ? 1.18 : k === 1 ? 0.96 : 0.72);
        const level = clamp(Math.floor(lightAt(light, (left + c) * 2, (floorRow - k) * 2) * 3), 0, 2);
        layers.bed.push(left + c, floorRow - k, heat > 0.14 ? FIRE_COLORS[Math.min(7, 1 + Math.floor((heat - 0.14) * 9))] : ASH[level]);
      }
    }
    for (const spark of world.sparks) {
      const lifeLeft = 1 - spark.age / spark.life;
      const sx = spark.px + (spark.x - spark.px) * blend;
      const sy = spark.py + (spark.y - spark.py) * blend;
      const gx = Math.floor(sx / 2);
      const gy = Math.floor(sy / 2);
      layers.sparks.push(gx, gy, FIRE_COLORS[lifeLeft > 0.75 ? 9 : lifeLeft > 0.5 ? 7 : lifeLeft > 0.28 ? 5 : 2]);
      const speed = Math.hypot(spark.x - spark.px, spark.y - spark.py);
      if (speed > 1.4 && lifeLeft > 0.35) {
        layers.sparks.push(Math.floor(spark.px / 2), Math.floor(spark.py / 2), FIRE_COLORS[lifeLeft > 0.65 ? 4 : 2]);
      }
    }
    // Scorched and burning floorboards.
    const { fire: boardFire, char: boardChar } = world.boards;
    for (let n = 0; n < boardFire.length; n++) {
      if (boardChar[n] < 0.04 && !boardFire[n]) continue;
      const x0 = ((n % BOARDS.cols) * BOARDS.width) / SCENE.pixel;
      const y0 = (BOARDS.top + Math.floor(n / BOARDS.cols) * BOARDS.height) / SCENE.pixel;
      for (let dy = 0; dy < BOARDS.height / SCENE.pixel; dy++) {
        for (let dx = 0; dx < BOARDS.width / SCENE.pixel; dx++) {
          const gx = x0 + dx;
          const gy = y0 + dy;
          const grain = hash(gx * 7 + 3, gy * 13 + 5);
          if (boardFire[n] && grain < 0.2 + 0.6 * boardFire[n]) {
            const glow = noise(gx * 0.8, time * 2 + gy);
            layers.floor.push(gx, gy, FIRE_COLORS[1 + Math.floor(glow * 4.99 * boardFire[n])]);
          } else if (grain < boardChar[n]) {
            layers.floor.push(gx, gy, CHAR[clamp(Math.floor(lightAt(light, gx * 2 + 1, gy * 2 + 1) * 4), 0, 4)]);
          }
        }
      }
    }
    for (const drop of world.drops)
      layers.water.push(Math.floor(drop.x / 2), Math.floor(drop.y / 2), WATER[hash(Math.floor(drop.x), Math.floor(drop.y)) < 0.4 ? 1 : 0]);
    for (const puff of world.steam) {
      const left = 1 - puff.age / puff.life;
      layers.steam.push(Math.floor(puff.x / 2), Math.floor(puff.y / 2), STEAM[left > 0.6 ? 2 : left > 0.3 ? 1 : 0]);
    }
    layers.light = light;
    return layers;
  }

  // A parcel paints an upward-tapering teardrop plume stretched along its rising draft,
  // so flames pinch into licking tongues and merge into incandescent white-yellow cores.
  function splat(grid, parcel, blend) {
    const dx = parcel.x - parcel.px;
    const dy = parcel.y - parcel.py;
    const hx = parcel.px + dx * blend;
    const hy = parcel.py + dy * blend;
    const now = parcel.ph + (parcel.heat - parcel.ph) * blend;
    const ageFade = 1 - clamp(parcel.age / 18, 0, 0.42);
    const rxBase = (0.58 + now * 1.28) * ageFade;
    const ryBase = 0.92 + now * 2.05;
    const moved = Math.hypot(dx, dy) / SCENE.pixel;
    const samples = Math.min(5, Math.ceil(moved / Math.max(0.65, rxBase)));
    for (let k = 0; k <= samples; k++) {
      const f = samples ? k / samples : 1;
      const cx = (hx - dx * (1 - f)) / SCENE.pixel;
      const cy = (hy - dy * (1 - f)) / SCENE.pixel;
      const heat = now * (0.78 + 0.22 * f);
      const rx = rxBase * (0.85 + 0.15 * f);
      const ry = ryBase * (0.88 + 0.12 * f);
      // Shear each teardrop along the parcel's horizontal lean so curling tongues bend smoothly into the draft.
      const lean = clamp(dx / Math.max(1.2, Math.abs(dy) + 0.8), -0.95, 0.95);
      for (let gy = Math.max(0, Math.floor(cy - ry)); gy <= Math.min(CELLS_H - 1, Math.floor(cy + ry)); gy++) {
        const relY = gy + 0.5 - cy;
        const ny = relY / ry;
        if (ny <= -1 || ny >= 1) continue;
        // Pinch the upper half sharply so flame tongues taper into sinuous pointed tips.
        const taper = ny < 0 ? Math.max(0.22, 1 + ny * 0.64) : 1 - ny * 0.14;
        const effRx = rx * taper;
        const rowCx = cx - ny * lean * ry * 0.42;
        for (let gx = Math.max(0, Math.floor(rowCx - effRx)); gx <= Math.min(CELLS_W - 1, Math.floor(rowCx + effRx)); gx++) {
          const nx = (gx + 0.5 - rowCx) / effRx;
          const d2 = nx * nx + ny * ny;
          if (d2 >= 1) continue;
          const i = gy * CELLS_W + gx;
          const falloff = (1 - d2) * (1 - 0.18 * d2);
          const value = heat * falloff;
          // Overlapping buoyant plumes build real core incandescence inside the heart of the fire.
          grid[i] = Math.min(1, Math.max(grid[i], value) + value * 0.16);
          if (value > FLAME_EDGE && parcel.z < flameZ[i]) flameZ[i] = parcel.z;
          if (value > FLAME_EDGE && parcel.age < 3) roots.get(grid)[i] = 1;
        }
      }
    }
  }

  // A flame stays joined to its fuel. Only near a tongue's tip do pockets break
  // away, and those burn out within a few frames; nothing floats free above the fire.
  function attach(grid) {
    const root = roots.get(grid);
    attached.fill(0);
    let head = 0;
    let tail = 0;
    for (let i = 0; i < grid.length; i++) {
      if (root[i] && grid[i] >= FLAME_EDGE) {
        attached[i] = 1;
        queue[tail++] = i;
      }
    }
    while (head < tail) {
      const i = queue[head++];
      const gx = i % CELLS_W;
      for (const j of [i - CELLS_W, i + CELLS_W, gx > 0 ? i - 1 : -1, gx < CELLS_W - 1 ? i + 1 : -1]) {
        if (j < 0 || j >= grid.length || attached[j] || grid[j] < FLAME_EDGE) continue;
        attached[j] = 1;
        queue[tail++] = j;
      }
    }
    for (let i = 0; i < grid.length; i++) {
      if (grid[i] < FLAME_EDGE || attached[i]) continue;
      const gx = i % CELLS_W;
      const gy = Math.floor(i / CELLS_W);
      let near = false;
      for (let d = 1; d <= POCKET_REACH && !near && gy + d < CELLS_H; d++) {
        for (let dx = -1; dx <= 1; dx++) {
          const x = gx + dx;
          if (x >= 0 && x < CELLS_W && attached[(gy + d) * CELLS_W + x]) near = true;
        }
      }
      // A breakaway pocket keeps its color until it is gone, rather than dimming into a red puff.
      grid[i] = near && heatIndex(grid[i]) >= 3 ? grid[i] : 0;
    }
  }

  const snapshot = (item) => ({
    id: item.id,
    kind: item.kind,
    a: { x: item.a.x, y: item.a.y, z: item.a.z },
    b: { x: item.b.x, y: item.b.y, z: item.b.z },
    r: item.r,
    length: item.length,
    mass: item.mass,
    char: item.char,
    temp: item.temp,
    burning: item.burning,
    inHearth: inHearth(item),
    fire: Array.from(item.fire),
    heat: Array.from(item.heat),
    bark: Array.from(item.bark),
    coal: Array.from(item.coal),
  });

  return {
    options,
    saveState,
    step(dt) {
      pending = Math.min(pending + Math.max(0, dt), STEP * 4);
      while (pending >= STEP) {
        pending -= STEP;
        advance();
      }
    },
    render,
    // Where the next frame falls between the last two steps, for render's blend.
    blend: () => pending / STEP,
    stats: () => {
      if (lightDirty) {
        let sum = 0;
        for (const l of findLights(inner, HEARTH.depth / 2)) sum += l.power;
        output = sum;
      }
      return {
        output,
        items: world.items.length,
        burning: world.items.filter((item) => item.burning).length + world.fixtures.filter((item) => item.burning).length,
        floor: world.boardsBurning(),
        heldBurning: !!world.grab?.item.burning,
        barkBurning: world.items.some((item) => item.kind === "log" && item.burning && item.bark.some((bark, k) => bark > 0.1 && item.fire[k] > 0)),
        embers: world.embers.reduce((sum, value) => sum + value, 0) / EMBER_COLUMNS,
        coals: world.items.filter((item) => item.coals > 0.02).length,
        sparks: world.sparks.length,
        outside: outer.active > 0,
      };
    },
    items: () => world.items.map(snapshot),
    books: () => world.fixtures.map(snapshot),
    boards: () => ({
      fire: Float32Array.from(world.boards.fire),
      char: Float32Array.from(world.boards.char),
      rug: Uint8Array.from(world.boards.rug),
    }),
    // What happened since the last call: things catching, water putting out flame, a log breaking, a throw.
    events: () => world.events.splice(0),
    // Pour water at a point on screen. amount: the share of a full mug poured this frame.
    pour: (x, y, amount) => world.pour(x, y, amount),
    water: () => world.drops.length + world.steam.length,
    // How hot it is at a point on screen, 0 to about 1: hot gas there, flames licking at it,
    // and heat off burning wood, strongest above it.
    warmthAt(x, y) {
      let warmth = Math.max(insideOpening(x, y) ? inner.temperatureAt(x, y) : 0, outer.temperatureAt(x, y));
      for (const parcel of flames) {
        const d2 = (x - parcel.x) ** 2 + (y - parcel.y) ** 2;
        if (d2 < 100) warmth += (parcel.heat * 0.05) / (1 + d2 / 16);
      }
      for (const item of [...world.items, ...world.fixtures]) {
        if (!item.burning) continue;
        const n = item.fire.length;
        for (let k = 0; k < n; k++) {
          const flame = segmentFlame(item, k);
          if (!flame) continue;
          const s = (k + 0.5) / n;
          const px = item.a.x + (item.b.x - item.a.x) * s;
          const sy = screenY(item.a.y + (item.b.y - item.a.y) * s, item.a.z + (item.b.z - item.a.z) * s);
          const d2 = (x - px) ** 2 + (y - sy) ** 2;
          warmth += (flame * (y < sy ? 0.25 : 0.1)) / (1 + d2 / 150);
        }
      }
      return Math.min(1.2, warmth);
    },
    heat: () => Float32Array.from(inner.t),
    outerHeat: () => Float32Array.from(outer.t),
    // What the pointer is over: an item (with its id) or a supply to take from.
    hover(x, y) {
      const hit = world.hitTest(x, y);
      if (hit) return { type: "item", id: hit.item.id, kind: hit.item.kind };
      const supply = world.supplyAt(x, y);
      return supply ? { type: "supply", kind: supply } : null;
    },
    held: () => world.grab?.item.id ?? 0,
    grab: (x, y) => world.grabAt(x, y),
    drag: (x, y) => world.dragTo(x, y),
    release: () => world.release(),
    holding: () => !!world.grab,
    match: () => (world.match ? { x: world.match.x, y: world.match.y, life: world.match.life } : null),
    strike: (x, y) => world.strike(x, y),
    drop: (kind) => !!world.drop(kind),
    lightHearth: () => world.strike(HEARTH.center, HEARTH.floor - 6),
  };
}
