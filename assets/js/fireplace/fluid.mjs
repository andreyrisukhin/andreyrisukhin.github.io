// A small stable-fluids solver (Stam 1999) for hot gas: semi-Lagrangian
// advection, buoyancy from temperature, vorticity confinement, and a pressure
// projection that keeps the flow incompressible. Velocities are cells per step.
import { noise } from "./scene.mjs";

export class Fluid {
  constructor({ x, y, cell, width, height, solid = () => false, sink = () => 0 }) {
    Object.assign(this, { x, y, cell, w: width, h: height });
    const n = width * height;
    for (const name of ["u", "v", "t", "u2", "v2", "t2", "p", "div", "curl", "sinks"]) this[name] = new Float32Array(n);
    this.openCount = new Uint8Array(n);
    this.wall = new Uint8Array(n);
    this.block = new Uint8Array(n);
    this.interiorOpen = new Uint8Array(n);
    for (let gy = 0; gy < height; gy++) {
      for (let gx = 0; gx < width; gx++) {
        const px = x + (gx + 0.5) * cell;
        const py = y + (gy + 0.5) * cell;
        this.wall[gy * width + gx] = solid(px, py) ? 1 : 0;
        this.sinks[gy * width + gx] = sink(px, py);
      }
    }
    this.block.set(this.wall);
    this.active = 0;
  }

  cellAt(px, py) {
    const gx = Math.floor((px - this.x) / this.cell);
    const gy = Math.floor((py - this.y) / this.cell);
    return gx < 0 || gy < 0 || gx >= this.w || gy >= this.h ? -1 : gy * this.w + gx;
  }

  // Bilinear sample at cell coordinates; cell centers sit on integers.
  sample(field, gx, gy, open = false) {
    const { w, h } = this;
    if (open && (gy < -0.5 || gx < -0.5 || gx > w - 0.5)) return 0;
    gx = Math.min(w - 1, Math.max(0, gx));
    gy = Math.min(h - 1, Math.max(0, gy));
    const x0 = Math.min(w - 2, Math.floor(gx));
    const y0 = Math.min(h - 2, Math.floor(gy));
    const fx = gx - x0;
    const fy = gy - y0;
    const i = y0 * w + x0;
    return (field[i] * (1 - fx) + field[i + 1] * fx) * (1 - fy) + (field[i + w] * (1 - fx) + field[i + w + 1] * fx) * fy;
  }

  temperatureAt(px, py) {
    return this.sample(this.t, (px - this.x) / this.cell - 0.5, (py - this.y) / this.cell - 0.5, true);
  }

  add(i, temperature, kick) {
    if (i < 0 || this.block[i]) return;
    if (temperature > this.t[i]) this.t[i] = temperature;
    if (-kick < this.v[i]) this.v[i] = -kick;
    this.active = 48;
  }

  step({ buoyancy, vorticity, cooling, decay, sway, wind, time, salt }) {
    if (this.active <= 0) return;
    const { w, h, u, v, t, block, curl } = this;
    const scale = this.cell * 0.035;
    const windTerm = wind * 0.03;
    const swayScale = sway * 0.06;
    const timeShift = time * 0.9;
    for (let gy = 0; gy < h; gy++) {
      const row = gy * w;
      const nyCoord = gy * scale - timeShift;
      for (let gx = 0; gx < w; gx++) {
        const i = row + gx;
        if (block[i]) {
          u[i] = v[i] = 0;
          continue;
        }
        const ti = t[i];
        v[i] -= buoyancy * ti;
        if (ti > 0.02) u[i] += windTerm + swayScale * (noise(gx * scale + salt, nyCoord) - 0.5);
      }
    }
    for (let gy = 1; gy < h - 1; gy++) {
      const row = gy * w;
      for (let gx = 1; gx < w - 1; gx++) {
        const i = row + gx;
        curl[i] = 0.5 * (v[i + 1] - v[i - 1] - (u[i + w] - u[i - w]));
      }
    }
    if (vorticity > 0) {
      for (let gy = 2; gy < h - 2; gy++) {
        const row = gy * w;
        for (let gx = 2; gx < w - 2; gx++) {
          const i = row + gx;
          if (block[i]) continue;
          const nx = 0.5 * (Math.abs(curl[i + 1]) - Math.abs(curl[i - 1]));
          const ny = 0.5 * (Math.abs(curl[i + w]) - Math.abs(curl[i - w]));
          const length = Math.hypot(nx, ny) + 1e-5;
          u[i] += vorticity * (ny / length) * curl[i];
          v[i] -= vorticity * (nx / length) * curl[i];
        }
      }
    }
    this.advect(u, this.u2, false);
    this.advect(v, this.v2, false);
    [this.u, this.u2] = [this.u2, this.u];
    [this.v, this.v2] = [this.v2, this.v];
    this.project();
    this.advect(this.t, this.t2, true);
    [this.t, this.t2] = [this.t2, this.t];
    const temp = this.t;
    const uCur = this.u;
    const vCur = this.v;
    const sinks = this.sinks;
    const baseCool = 1 - cooling;
    let hottest = 0;
    for (let i = 0, n = w * h; i < n; i++) {
      const value = block[i] ? 0 : temp[i] * (baseCool - sinks[i]) - decay;
      const clamped = value > 0 ? value : 0;
      temp[i] = clamped;
      if (clamped > hottest) hottest = clamped;
      uCur[i] *= 0.985;
      vCur[i] *= 0.985;
    }
    this.active = hottest > 0.02 ? 48 : this.active - 1;
    if (this.active <= 0) {
      uCur.fill(0);
      vCur.fill(0);
      temp.fill(0);
    }
  }

  advect(source, target, open) {
    const { w, h, u, v, block } = this;
    const w1 = w - 1;
    const h1 = h - 1;
    const w2 = w - 2;
    const h2 = h - 2;
    const maxOpenX = w - 0.5;
    for (let gy = 0; gy < h; gy++) {
      const row = gy * w;
      for (let gx = 0; gx < w; gx++) {
        const i = row + gx;
        if (block[i]) {
          target[i] = 0;
          continue;
        }
        let sx = gx - u[i];
        let sy = gy - v[i];
        let value;
        if (open && (sy < -0.5 || sx < -0.5 || sx > maxOpenX)) {
          value = 0;
        } else {
          if (sx < 0) sx = 0;
          else if (sx > w1) sx = w1;
          if (sy < 0) sy = 0;
          else if (sy > h1) sy = h1;
          let x0 = sx | 0;
          if (x0 > w2) x0 = w2;
          let y0 = sy | 0;
          if (y0 > h2) y0 = h2;
          const fx = sx - x0;
          const fy = sy - y0;
          const idx = y0 * w + x0;
          const top = source[idx] * (1 - fx) + source[idx + 1] * fx;
          const bot = source[idx + w] * (1 - fx) + source[idx + w + 1] * fx;
          value = top * (1 - fy) + bot * fy;
        }
        if (open) target[i] = value;
        else target[i] = value < -8 ? -8 : value > 8 ? 8 : value;
      }
    }
  }

  project() {
    const { w, h, u, v, p, div, block, openCount, interiorOpen } = this;
    const w1 = w - 1;
    const h1 = h - 1;
    const rowHasBlock = this.rowHasBlock || (this.rowHasBlock = new Uint8Array(h));
    const rowMinX = this.rowMinX || (this.rowMinX = new Int32Array(h));
    const rowMaxX = this.rowMaxX || (this.rowMaxX = new Int32Array(h));
    p.fill(0);
    for (let gy = 0; gy < h; gy++) {
      const row = gy * w;
      const topRow = gy === 0;
      const botRow = gy === h1;
      let anyBlock = 0;
      let minX = w;
      let maxX = -1;
      for (let gx = 0; gx < w; gx++) {
        const i = row + gx;
        if (block[i]) {
          div[i] = 0;
          interiorOpen[i] = 0;
          openCount[i] = 0;
          anyBlock = 1;
          continue;
        }
        if (gx < minX) minX = gx;
        maxX = gx;
        const bL = gx === 0 || block[i - 1];
        const bR = gx === w1 || block[i + 1];
        const bD = botRow || block[i + w];
        const bU = !topRow && block[i - w];
        const uR = bR ? 0 : u[i + 1];
        const uL = bL ? 0 : u[i - 1];
        const vD = bD ? 0 : v[i + w];
        const vU = topRow ? v[i] : bU ? 0 : v[i - w];
        div[i] = -0.5 * (uR - uL + vD - vU);
        if (!topRow && !bL && !bR && !bD && !bU) {
          interiorOpen[i] = 1;
          openCount[i] = 4;
        } else {
          interiorOpen[i] = 0;
          openCount[i] = (bL ? 0 : 1) + (bR ? 0 : 1) + (bD ? 0 : 1) + (topRow || !bU ? 1 : 0);
        }
      }
      rowHasBlock[gy] = anyBlock;
      rowMinX[gy] = minX;
      rowMaxX[gy] = maxX;
    }
    const rowAllOpen = this.rowAllOpen || (this.rowAllOpen = new Uint8Array(h));
    rowAllOpen.fill(0);
    for (let gy = 1; gy < h1; gy++) {
      if (!rowHasBlock[gy] && !rowHasBlock[gy - 1] && !rowHasBlock[gy + 1]) rowAllOpen[gy] = 1;
    }
    for (let iteration = 0; iteration < 18; iteration++) {
      // Top row (gy = 0)
      for (let gx = rowMinX[0], maxX = rowMaxX[0]; gx <= maxX; gx++) {
        if (block[gx]) continue;
        const open = openCount[gx];
        if (!open) {
          p[gx] = 0;
          continue;
        }
        let sum = div[gx];
        if (gx > 0 && !block[gx - 1]) sum += p[gx - 1];
        if (gx < w1 && !block[gx + 1]) sum += p[gx + 1];
        if (h > 1 && !block[gx + w]) sum += p[gx + w];
        p[gx] = sum / open;
      }
      // Interior rows (1 .. h - 2)
      for (let gy = 1; gy < h1; gy++) {
        const minX = rowMinX[gy];
        const maxX = rowMaxX[gy];
        if (minX > maxX) continue;
        const row = gy * w;
        if (rowAllOpen[gy]) {
          p[row] = (div[row] + p[row + 1] + p[row - w] + p[row + w]) / openCount[row];
          for (let i = row + 1, end = row + w1; i < end; i++) {
            p[i] = (div[i] + p[i - 1] + p[i + 1] + p[i - w] + p[i + w]) * 0.25;
          }
          const last = row + w1;
          p[last] = (div[last] + p[last - 1] + p[last - w] + p[last + w]) / openCount[last];
        } else {
          for (let gx = minX; gx <= maxX; gx++) {
            const i = row + gx;
            if (interiorOpen[i]) {
              p[i] = (div[i] + p[i - 1] + p[i + 1] + p[i - w] + p[i + w]) * 0.25;
            } else if (!block[i]) {
              const open = openCount[i];
              if (!open) {
                p[i] = 0;
                continue;
              }
              let sum = div[i];
              if (gx > 0 && !block[i - 1]) sum += p[i - 1];
              if (gx < w1 && !block[i + 1]) sum += p[i + 1];
              if (!block[i + w]) sum += p[i + w];
              if (!block[i - w]) sum += p[i - w];
              p[i] = sum / open;
            }
          }
        }
      }
      // Bottom row (gy = h - 1)
      if (h > 1) {
        const row = h1 * w;
        for (let gx = rowMinX[h1], maxX = rowMaxX[h1]; gx <= maxX; gx++) {
          const i = row + gx;
          if (block[i]) continue;
          const open = openCount[i];
          if (!open) {
            p[i] = 0;
            continue;
          }
          let sum = div[i];
          if (gx > 0 && !block[i - 1]) sum += p[i - 1];
          if (gx < w1 && !block[i + 1]) sum += p[i + 1];
          if (!block[i - w]) sum += p[i - w];
          p[i] = sum / open;
        }
      }
    }
    for (let gy = 0; gy < h; gy++) {
      const row = gy * w;
      const topRow = gy === 0;
      const botRow = gy === h1;
      for (let gx = 0; gx < w; gx++) {
        const i = row + gx;
        if (block[i]) continue;
        const center = p[i];
        const pR = gx === w1 || block[i + 1] ? center : p[i + 1];
        const pL = gx === 0 || block[i - 1] ? center : p[i - 1];
        const pD = botRow || block[i + w] ? center : p[i + w];
        const pU = topRow ? 0 : block[i - w] ? center : p[i - w];
        u[i] -= 0.5 * (pR - pL);
        v[i] -= 0.5 * (pD - pU);
      }
    }
  }
}
