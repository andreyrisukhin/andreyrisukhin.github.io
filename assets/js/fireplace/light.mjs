// Light comes only from hot gas, embers, the candle, and a struck match.
// Inside the firebox, rays are marched toward each light through the items
// behind it, so logs throw shadows on the brick. Light reaches the room floor
// only through the hearth opening and between the grate bars.
import { DEPTH_LIFT, GRATE, HEARTH, ROOM_FLOOR, SCENE, insideOpening } from "./scene.mjs";

export const LIGHT_CELL = 4;
export const LIGHT_W = SCENE.width / LIGHT_CELL;
export const LIGHT_H = SCENE.height / LIGHT_CELL;
export const SURFACE = Object.freeze({ FACE: 0, INTERIOR: 1, FLOOR: 2 });
export const CANDLE = Object.freeze({ x: 155, y: 42 });

export function surfaceMap() {
  const map = new Uint8Array(LIGHT_W * LIGHT_H);
  for (let gy = 0; gy < LIGHT_H; gy++) {
    for (let gx = 0; gx < LIGHT_W; gx++) {
      const x = (gx + 0.5) * LIGHT_CELL;
      const y = (gy + 0.5) * LIGHT_CELL;
      let type = SURFACE.FACE;
      if (insideOpening(x, y) && y < HEARTH.floor) type = SURFACE.INTERIOR;
      else if (y >= ROOM_FLOOR || (y >= 251 && y < 255 && x >= 125 && x <= 356) || (y >= 260 && y < 264 && x >= 116 && x <= 365)) {
        type = SURFACE.FLOOR;
      }
      map[gy * LIGHT_W + gx] = type;
    }
  }
  return map;
}

const surfaceCache = new WeakMap();

function getSurfaceMeta(surfaces) {
  let meta = surfaceCache.get(surfaces);
  if (meta) return meta;
  const interior = [];
  const floor = [];
  const archReveal = [];
  const candleCells = [];
  const nonInterior = [];
  for (let gy = 0; gy < LIGHT_H; gy++) {
    const y = (gy + 0.5) * LIGHT_CELL;
    for (let gx = 0; gx < LIGHT_W; gx++) {
      const i = gy * LIGHT_W + gx;
      const x = (gx + 0.5) * LIGHT_CELL;
      const type = surfaces[i];
      if (type === SURFACE.INTERIOR) {
        interior.push(i, x, y);
      } else {
        nonInterior.push(i, x, y);
        if (type === SURFACE.FLOOR) {
          const fy = y >= ROOM_FLOOR ? ROOM_FLOOR : y >= 260 ? 260 : HEARTH.floor;
          const fz = y >= ROOM_FLOOR ? Math.min(-14, -(y - ROOM_FLOOR) / DEPTH_LIFT) : y >= 260 ? -10 : -3;
          floor.push(i, x, fy, fz);
        } else {
          if (insideOpening(x, y + 8) || insideOpening(x - 8, y) || insideOpening(x + 8, y)) archReveal.push(i);
          if (y < 80) {
            const dx = x - CANDLE.x;
            const dy = y - CANDLE.y;
            candleCells.push(i, 1 / (1 + (dx * dx + dy * dy) / 160));
          }
        }
      }
    }
  }
  const nInt = interior.length / 3;
  const intIdx = new Int32Array(nInt);
  const intX = new Float32Array(nInt);
  const intY = new Float32Array(nInt);
  for (let k = 0; k < nInt; k++) {
    intIdx[k] = interior[k * 3];
    intX[k] = interior[k * 3 + 1];
    intY[k] = interior[k * 3 + 2];
  }
  const nFlr = floor.length / 4;
  const flrIdx = new Int32Array(nFlr);
  const flrX = new Float32Array(nFlr);
  const flrY = new Float32Array(nFlr);
  const flrZ = new Float32Array(nFlr);
  for (let k = 0; k < nFlr; k++) {
    flrIdx[k] = floor[k * 4];
    flrX[k] = floor[k * 4 + 1];
    flrY[k] = floor[k * 4 + 2];
    flrZ[k] = floor[k * 4 + 3];
  }
  const nCan = candleCells.length / 2;
  const canIdx = new Int32Array(nCan);
  const canFalloff = new Float32Array(nCan);
  for (let k = 0; k < nCan; k++) {
    canIdx[k] = candleCells[k * 2];
    canFalloff[k] = candleCells[k * 2 + 1];
  }
  const nNon = nonInterior.length / 3;
  const nonIdx = new Int32Array(nNon);
  const nonX = new Float32Array(nNon);
  const nonY = new Float32Array(nNon);
  for (let k = 0; k < nNon; k++) {
    nonIdx[k] = nonInterior[k * 3];
    nonX[k] = nonInterior[k * 3 + 1];
    nonY[k] = nonInterior[k * 3 + 2];
  }
  meta = {
    intIdx,
    intX,
    intY,
    flrIdx,
    flrX,
    flrY,
    flrZ,
    archIdx: new Int32Array(archReveal),
    canIdx,
    canFalloff,
    nonIdx,
    nonX,
    nonY,
  };
  surfaceCache.set(surfaces, meta);
  return meta;
}

// The hottest regions of a fluid become point lights at their heat centroid.
export function findLights(fluid, z, count = 7, bin = 8) {
  const bins = [];
  const w = fluid.w;
  const h = fluid.h;
  const ft = fluid.t;
  const cell = fluid.cell;
  const cell2 = cell * cell;
  for (let by = 0; by < h; by += bin) {
    const yEnd = Math.min(h, by + bin);
    for (let bx = 0; bx < w; bx += bin) {
      const xEnd = Math.min(w, bx + bin);
      let sum = 0;
      let sx = 0;
      let sy = 0;
      for (let gy = by; gy < yEnd; gy++) {
        const row = gy * w;
        for (let gx = bx; gx < xEnd; gx++) {
          const t = ft[row + gx];
          if (t < 0.08) continue;
          const weight = t * t * cell2;
          sum += weight;
          sx += weight * gx;
          sy += weight * gy;
        }
      }
      if (sum > 2) bins.push({ x: fluid.x + (sx / sum + 0.5) * cell, y: fluid.y + (sy / sum + 0.5) * cell, z, power: sum });
    }
  }
  bins.sort((a, b) => b.power - a.power);
  const out = [];
  const limit = Math.min(count, bins.length);
  for (let k = 0; k < limit; k++) {
    const light = bins[k];
    out.push({ x: light.x, y: light.y, z: light.z, power: Math.min(1.6, light.power / 110) });
  }
  return out;
}

const GRATE_BAR_LIMIT = GRATE.radius + 0.4;
const GRATE_MIN_X = GRATE.left - 2;
const GRATE_MAX_X = GRATE.right + 2;
const GRATE_MIN_Y = GRATE.top - GRATE.radius;

function throughOpening(lx, ly, lz, x, y, z) {
  const dz = lz - z;
  if (dz === 0) return true;
  const invDz = 1 / dz;
  let t = (lz - GRATE.z) * invDz;
  if (t > 0 && t < 1) {
    const cx = lx + (x - lx) * t;
    const cy = ly + (y - ly) * t;
    if (cx >= GRATE_MIN_X && cx <= GRATE_MAX_X && cy >= GRATE_MIN_Y) {
      const along = (cx - GRATE.left) % GRATE.spacing;
      if (along < GRATE_BAR_LIMIT || GRATE.spacing - along < GRATE_BAR_LIMIT) return false;
      if (Math.abs(cy - GRATE.top) < GRATE_BAR_LIMIT || Math.abs(cy - GRATE.top - 9) < GRATE_BAR_LIMIT) return false;
    }
  }
  t = lz * invDz;
  if (t > 0 && t < 1) {
    const cx = lx + (x - lx) * t;
    const cy = ly + (y - ly) * t;
    if (!insideOpening(cx, cy) || cy > HEARTH.floor) return false;
  }
  return true;
}

// occluders: farthest depth of an item covering each light cell (-Infinity when empty).
export function lightField(out, { surfaces, inner, outer, occluders, candle, time }) {
  const nInner = inner.length;
  const nOuter = outer.length;
  let innerTotal = 0;
  for (let k = 0; k < nInner; k++) innerTotal += inner[k].power;
  const ambient06 = (0.17 + 0.04 * Math.min(3, innerTotal)) * 0.6;
  const n = out.length;
  for (let i = 0; i < n; i++) out[i] = out[i] * 0.4 + ambient06;

  const { intIdx, intX, intY, flrIdx, flrX, flrY, flrZ, archIdx, canIdx, canFalloff, nonIdx, nonX, nonY } = getSurfaceMeta(surfaces);
  const invCell = 1 / LIGHT_CELL;

  if (nInner > 0) {
    const reveal06 = innerTotal * 0.12 * 0.6;
    for (let m = 0, len = archIdx.length; m < len; m++) out[archIdx[m]] += reveal06;

    for (let k = 0; k < nInner; k++) {
      const s = inner[k];
      const sx = s.x;
      const sy = s.y;
      const sz = s.z;
      const ly = sy + sz * DEPTH_LIFT;
      const p06 = s.power * 0.6;
      const pFloor06 = s.power * 2.4 * 0.6;
      const zCut = sz - 6;

      for (let m = 0, len = intIdx.length; m < len; m++) {
        const i = intIdx[m];
        const dx = intX[m] - sx;
        const dy = intY[m] - sy;
        const d2 = dx * dx + dy * dy;
        const steps = Math.floor(Math.sqrt(d2) * invCell);
        let shade = 1;
        if (steps > 2) {
          const invSteps = 1 / steps;
          for (let step = 2; step < steps; step++) {
            const f = step * invSteps;
            const cx = Math.floor((sx + dx * f) * invCell);
            const cy = Math.floor((sy + dy * f) * invCell);
            const j = cy * LIGHT_W + cx;
            if (j !== i && occluders[j] > zCut) {
              shade = 0.18;
              break;
            }
          }
        }
        out[i] += (p06 * shade) / (1 + d2 / 1600);
      }

      for (let m = 0, len = flrIdx.length; m < len; m++) {
        const x = flrX[m];
        const fy = flrY[m];
        const fz = flrZ[m];
        const dy = fy - ly;
        if (dy <= 0) continue;
        if (!throughOpening(sx, ly, sz, x, fy, fz)) continue;
        const dx = x - sx;
        const dz = fz - sz;
        const d2 = dx * dx + dy * dy + dz * dz;
        out[flrIdx[m]] += (pFloor06 * (dy / Math.sqrt(d2))) / (1 + d2 / 9000);
      }
    }
  }

  if (nOuter > 0) {
    for (let k = 0; k < nOuter; k++) {
      const s = outer[k];
      const sx = s.x;
      const sy = s.y;
      const p06 = s.power * 0.6;
      for (let m = 0, len = nonIdx.length; m < len; m++) {
        const dx = nonX[m] - sx;
        const dy = nonY[m] - sy;
        out[nonIdx[m]] += p06 / (1 + (dx * dx + dy * dy) / 2500);
      }
    }
  }

  if (candle) {
    const candle06 = 0.5 * 0.6 * (0.92 + 0.08 * Math.sin(time * 7.3) * Math.sin(time * 3.1));
    for (let m = 0, len = canIdx.length; m < len; m++) out[canIdx[m]] += candle06 * canFalloff[m];
  }

  return innerTotal;
}

export function lightAt(field, x, y) {
  const gx = Math.min(LIGHT_W - 1.001, Math.max(0, x / LIGHT_CELL - 0.5));
  const gy = Math.min(LIGHT_H - 1.001, Math.max(0, y / LIGHT_CELL - 0.5));
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const fx = gx - x0;
  const fy = gy - y0;
  const i = y0 * LIGHT_W + x0;
  const j = Math.min(i + LIGHT_W, field.length - 2);
  return (field[i] * (1 - fx) + field[i + 1] * fx) * (1 - fy) + (field[j] * (1 - fx) + field[j + 1] * fx) * fy;
}
