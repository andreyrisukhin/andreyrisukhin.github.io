import { ign, luminance, paletteIndex } from "../ditherer/texture.mjs";
import { ACHIEVEMENTS, createAchievements } from "./achievements.mjs";
import { lightAt } from "./light.mjs";
import { createHearthSound } from "./sound.mjs";
import { FIRE_COLORS, HIGHLIGHT, SUPPLIES, createFire } from "./pixel-fire.mjs";
import { BOARDS, RUG, SCENE, clamp, generator, insideOpening } from "./scene.mjs";

const canvas = document.getElementById("fireplace");
const output = canvas.getContext("2d");
const status = document.getElementById("hearth-status");
const toast = document.getElementById("hearth-toast");
const foundBox = document.getElementById("hearth-found");
const foundCount = document.getElementById("hearth-found-count");
const foundList = document.getElementById("hearth-found-list");
const musicButton = document.getElementById("hearth-music");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const W = canvas.width;
const H = canvas.height;
const surface = document.createElement("canvas");
surface.width = W;
surface.height = H;
const ctx = surface.getContext("2d", { willReadFrequently: true });

if (!output || !ctx) {
  status.textContent = "This browser cannot draw the fire.";
} else {
  // Tuning from the URL, e.g. /fireplace/?flame=1.4&wind=0.4&burn=0.2
  const query = new URLSearchParams(window.location.search);
  const names = {
    seed: "seed",
    flame: "flameHeight",
    turbulence: "turbulence",
    sway: "sway",
    wind: "wind",
    puff: "puffHz",
    burn: "burnScale",
    embers: "emberSeconds",
    friction: "friction",
    logs: "logs",
    lit: "lit",
  };
  const tuning = {};
  for (const [param, option] of Object.entries(names)) if (query.has(param)) tuning[option] = query.get(param);
  const fire = createFire(tuning);
  const sound = createHearthSound();
  const CW = W / SCENE.pixel;
  const CH = H / SCENE.pixel;
  // The room is drawn once as plain surface brightness. Each frame multiplies it
  // by the light from the fire and prints it in a small, warm ink palette.
  const palette = [
    [32, 27, 23],
    [44, 36, 30],
    [58, 46, 37],
    [74, 57, 44],
    [93, 69, 50],
    [115, 83, 55],
    [139, 97, 59],
    [165, 112, 63],
    [190, 129, 68],
    [212, 148, 76],
    [229, 170, 89],
    [241, 192, 109],
    [249, 212, 135],
    [253, 227, 166],
    [255, 240, 198],
    [255, 248, 224],
  ];
  const GAIN = 2.35;
  const CUE_COLOR = "#c8a062";
  // Matches live in a box on the mantel. The mug of water sits on the floor to the right.
  const MATCHBOX = { x: 171, y: 71, width: 16, height: 8 };
  const MUG = { x: 370, y: 244, width: 30, height: 23 };
  const LOG_PILE = { x: 14, y: 268, width: 88, height: 26 };
  const WINDOW = { x: 375, y: 21, w: 93, h: 169, mullionX: 432, mullionY: 96, railY: 169 };
  const SPOTS = {
    logs: { box: LOG_PILE, label: "Spare logs · drag into hearth", hint: "Spare logs on the left: drag one into the hearth." },
    stick: { box: SUPPLIES.stick, label: "Kindling · drag into hearth", hint: "Kindling basket on the left: drag sticks into the fire." },
    matches: {
      box: MATCHBOX,
      label: "Matches · click to take",
      hint: "Matchbox on the mantel beside the candle: click to take a match, then click anywhere to strike it.",
    },
    mug: { box: MUG, label: "Mug of water · click to pick up", hint: "Mug of water on the right: click to pick it up, then press and hold to pour." },
    paper: {
      box: SUPPLIES.paper,
      label: "Newspaper · drag into hearth",
      hint: "Newspaper stack at bottom right: drag a sheet into the hearth for tinder.",
    },
  };
  // Seconds of pouring in a full mug.
  const POUR_SECONDS = 2.5;
  // Held in the hot air over the fire, a full mug boils in several seconds; away from it, it cools slowly.
  const MUG_WARMING = 0.25;
  const MUG_WARM_FROM = 0.25;
  const MUG_COOLING = 0.01;
  const STEAM_COLORS = ["#857e76", "#b3aba1", "#d8d0c4"];
  const inBox = (box, x, y) => x >= box.x - 2 && x <= box.x + box.width + 2 && y >= box.y - 2 && y <= box.y + box.height + 2;
  const gray = (value) => `rgb(${value},${value},${value})`;
  const rect = (x, y, w, h, value) => {
    ctx.fillStyle = gray(value);
    ctx.fillRect(x, y, w, h);
  };
  function polygon(points, value) {
    ctx.beginPath();
    points.forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = gray(value);
    ctx.fill();
  }
  function arch() {
    ctx.beginPath();
    ctx.moveTo(158, 251);
    ctx.lineTo(158, 160);
    ctx.bezierCurveTo(158, 96, 322, 96, 322, 160);
    ctx.lineTo(322, 251);
    ctx.closePath();
  }

  function drawRoom(withMug) {
    rect(0, 0, W, H, 64);
    // Subtle vertical wall paneling and crown/baseboard trim to fill out the room.
    for (let x = 0; x < W; x += 18) rect(x, 6, 1, 256, 58);
    rect(0, 0, W, 6, 88);
    rect(0, 6, W, 2, 48);
    rect(0, 260, 122, 9, 108);
    rect(0, 260, 122, 2, 146);
    rect(358, 260, W - 358, 9, 108);
    rect(358, 260, W - 358, 2, 146);

    rect(0, 269, W, 51, 98);
    for (let y = 277; y < H; y += 13) {
      rect(0, y, W, 1, 124);
      for (let x = (y % 3) * 67; x < W; x += 121) rect(x, y, 1, 13, 68);
    }

    // A woven rug in front of the hearth, with a border, a row of diamonds, and fringed ends.
    const rug = { x: RUG.col0 * BOARDS.width, y: BOARDS.top + RUG.row0 * BOARDS.height };
    rug.w = (RUG.col1 + 1) * BOARDS.width - rug.x;
    rug.h = (RUG.row1 + 1 - RUG.row0) * BOARDS.height;
    rect(rug.x, rug.y, rug.w, rug.h, 130);
    rect(rug.x + 2, rug.y + 2, rug.w - 4, rug.h - 4, 175);
    rect(rug.x + 4, rug.y + 4, rug.w - 8, rug.h - 8, 112);
    for (let x = rug.x + 10; x < rug.x + rug.w - 10; x += 14) {
      for (let k = 0; k < 6; k++) {
        rect(x - k, rug.y + rug.h / 2 - 6 + k, 2 * k + 1, 1, 190);
        rect(x - k, rug.y + rug.h / 2 + 6 - k, 2 * k + 1, 1, 190);
      }
    }
    for (let y = rug.y + 1; y < rug.y + rug.h; y += 2) {
      rect(rug.x - 2, y, 2, 1, 170);
      rect(rug.x + rug.w, y, 2, 1, 170);
    }

    // Chimney breast, individual stones, and a deep arched firebox.
    rect(122, 24, 236, 244, 70);
    for (let row = 0; row < 9; row++) {
      for (let col = -1; col < 5; col++) {
        const x = 124 + col * 57 + (row % 2) * 28;
        const left = Math.max(124, x);
        const right = Math.min(356, x + 54);
        if (right <= left) continue;
        rect(left, 26 + row * 27, right - left, 24, 92 + ign(col + 2, row) * 30);
        rect(left, 26 + row * 27, right - left, 1, 130);
      }
    }
    rect(112, 94, 256, 9, 50);
    rect(103, 82, 274, 12, 140);
    rect(99, 79, 282, 5, 175);
    rect(108, 94, 264, 3, 90);
    arch();
    ctx.fillStyle = gray(58);
    ctx.fill();
    ctx.save();
    arch();
    ctx.clip();
    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 6; col++) rect(140 + col * 36 + (row % 2) * 18, 112 + row * 17, 33, 14, 92 + ign(col, row) * 26);
    }
    rect(158, 244, 164, 7, 70);
    ctx.restore();
    // Cut stones around the arch.
    for (let i = 0; i < 11; i++) {
      const a = Math.PI + (i * Math.PI) / 11;
      const b = a + Math.PI / 11 - 0.022;
      polygon(
        [
          [240 + Math.cos(a) * 85, 160 + Math.sin(a) * 52],
          [240 + Math.cos(a) * 103, 160 + Math.sin(a) * 70],
          [240 + Math.cos(b) * 103, 160 + Math.sin(b) * 70],
          [240 + Math.cos(b) * 85, 160 + Math.sin(b) * 52],
        ],
        138 + i * 3
      );
    }
    for (let y = 161; y < 248; y += 22) {
      rect(137, y, 19, 20, 128);
      rect(324, y, 19, 20, 138);
      rect(154, y, 3, 20, 165);
      rect(323, y, 3, 20, 175);
    }
    rect(125, 251, 231, 10, 140);
    rect(116, 260, 249, 9, 110);
    rect(116, 260, 249, 2, 170);

    // Winter window outer wooden casing and interior sill on the right wall.
    rect(WINDOW.x - 5, WINDOW.y - 5, WINDOW.w + 10, WINDOW.h + 10, 145);
    rect(WINDOW.x - 4, WINDOW.y - 4, WINDOW.w + 8, WINDOW.h + 8, 172);
    rect(WINDOW.x - 1, WINDOW.y - 1, WINDOW.w + 2, WINDOW.h + 2, 72);
    rect(WINDOW.x - 8, WINDOW.y + WINDOW.h + 2, WINDOW.w + 16, 6, 185);
    rect(WINDOW.x - 8, WINDOW.y + WINDOW.h + 8, WINDOW.w + 16, 3, 95);

    // Side table beneath the right window (clear of the mug and newspaper).
    rect(416, 222, 56, 5, 135);
    rect(416, 222, 56, 1, 180);
    rect(421, 227, 4, 41, 102);
    rect(464, 227, 4, 41, 92);
    rect(424, 252, 41, 3, 112);

    // A candle on the mantel. The books beside it are drawn with the fire, since they can burn.
    rect(143, 73, 23, 6, 150);
    rect(151, 49, 8, 24, 225);
    rect(151, 49, 8, 2, 250);
    rect(154, 45, 1, 5, 20);

    // Kindling basket: drag a stick out of it.
    const basket = SUPPLIES.stick;
    polygon(
      [
        [71, 240],
        [108, 240],
        [103, 264],
        [77, 264],
      ],
      100
    );
    for (let x = 78; x < 105; x += 5) rect(x, 243, 1, 19, 140);
    for (let y = 246; y < 263; y += 5) rect(77, y, 28, 1, 60);
    for (const [x0, x1, top, value] of [
      [74, 82, basket.y + 7, 130],
      [86, 92, basket.y + 3, 110],
      [95, 103, basket.y + 10, 150],
    ]) {
      polygon(
        [
          [x0, 240],
          [x0 - 4, top],
          [x0 + 3, top - 2],
          [x1, 240],
        ],
        value
      );
    }

    // A stack of old newspaper: drag a sheet out and crumple it into tinder.
    const paper = SUPPLIES.paper;
    for (let k = 0; k < 4; k++) {
      rect(paper.x + 2 + (k % 2) * 2, paper.y + 12 - k * 3, paper.width - 6, 3, 200 + k * 14);
      rect(paper.x + 6 + (k % 2) * 2, paper.y + 13 - k * 3, paper.width - 16, 1, 138);
    }

    // A matchbox beside the candle.
    rect(MATCHBOX.x, MATCHBOX.y + 2, MATCHBOX.width, MATCHBOX.height - 2, 175);
    rect(MATCHBOX.x, MATCHBOX.y + 2, MATCHBOX.width, 1, 235);
    rect(MATCHBOX.x + 2, MATCHBOX.y + 4, MATCHBOX.width - 4, 2, 92);
    rect(MATCHBOX.x + 10, MATCHBOX.y, 5, 2, 215);

    if (!withMug) return;
    // A mug of water.
    rect(370, 264, 29, 2, 135);
    ctx.strokeStyle = gray(225);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(394, 253, 5, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    polygon(
      [
        [374, 245],
        [392, 245],
        [390, 261],
        [377, 261],
      ],
      232
    );
    rect(376, 245, 14, 2, 72);
  }

  // The room with the mug in its place, and without it while it is in hand.
  const albedos = [false, true].map((withMug) => {
    drawRoom(withMug);
    const values = new Float32Array(W * H);
    const pixels = ctx.getImageData(0, 0, W, H).data;
    for (let i = 0; i < W * H; i++) values[i] = luminance(pixels[i * 4], pixels[i * 4 + 1], pixels[i * 4 + 2]);
    return values;
  });
  const opening = new Uint8Array(CW * CH);
  for (let gy = 0; gy < CH; gy++) {
    for (let gx = 0; gx < CW; gx++) opening[gy * CW + gx] = insideOpening(gx * 2 + 1, gy * 2 + 1) ? 1 : 0;
  }
  const cellLight = new Float32Array(CW * CH);
  const frame = ctx.createImageData(W, H);
  const data = frame.data;
  const rgb = new Map();
  const parse = (hex) => {
    let value = rgb.get(hex);
    if (!value) {
      value = [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
      rgb.set(hex, value);
    }
    return value;
  };
  function pixel(x, y, color) {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const [r, g, b] = parse(color);
    const offset = (y * W + x) * 4;
    data[offset] = r;
    data[offset + 1] = g;
    data[offset + 2] = b;
  }
  function setRgb(x, y, r, g, b) {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const offset = (y * W + x) * 4;
    data[offset] = r;
    data[offset + 1] = g;
    data[offset + 2] = b;
  }
  function litPixel(x, y, r, g, b, boost = 0) {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const light = cellLight[(y >> 1) * CW + (x >> 1)];
    const level = Math.min(1.22, 0.34 + 0.68 * Math.pow(Math.min(1, light), 0.72) + boost);
    const dither = (ign(x, y) - 0.5) * 10;
    const offset = (y * W + x) * 4;
    data[offset] = clamp(Math.round(r * level + dither + light * 10), 0, 255);
    data[offset + 1] = clamp(Math.round(g * level + dither * 0.8 + light * 5), 0, 255);
    data[offset + 2] = clamp(Math.round(b * level + dither * 0.6), 0, 255);
  }
  function addGlow(cx, cy, radius, r, g, b, strength) {
    const r2 = radius * radius;
    const x0 = Math.max(0, Math.floor(cx - radius));
    const x1 = Math.min(W - 1, Math.ceil(cx + radius));
    const y0 = Math.max(0, Math.floor(cy - radius));
    const y1 = Math.min(H - 1, Math.ceil(cy + radius));
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        const d2 = dx * dx + dy * dy;
        if (d2 >= r2) continue;
        const fall = Math.pow(1 - Math.sqrt(d2) / radius, 1.8) * strength;
        const offset = (y * W + x) * 4;
        data[offset] = Math.min(255, data[offset] + Math.round(r * fall));
        data[offset + 1] = Math.min(255, data[offset + 1] + Math.round(g * fall));
        data[offset + 2] = Math.min(255, data[offset + 2] + Math.round(b * fall));
      }
    }
  }
  function cells(list, clip) {
    for (let n = 0; n < list.length; n += 3) {
      const gx = list[n];
      const gy = list[n + 1];
      if (gx < 0 || gy < 0 || gx >= CW || gy >= CH || (clip && !opening[gy * CW + gx])) continue;
      const [r, g, b] = parse(list[n + 2]);
      for (const offset of [
        (gy * 2 * W + gx * 2) * 4,
        (gy * 2 * W + gx * 2 + 1) * 4,
        ((gy * 2 + 1) * W + gx * 2) * 4,
        ((gy * 2 + 1) * W + gx * 2 + 1) * 4,
      ]) {
        data[offset] = r;
        data[offset + 1] = g;
        data[offset + 2] = b;
      }
    }
  }

  // Precompute holiday room geometry (Christmas tree, garland, outdoor winter pines, snow).
  const holidayRand = generator(20261225);
  const treePixels = [];
  const treeLights = [];
  const treeOrnaments = [];
  const TREE_CX = 44;
  const basketOccludes = (x, y) => x >= 68 && x <= 112 && y >= 206 && y <= 266;
  const treeHalfWidthAt = (y) => {
    if (y < 27 || y > 243) return 0;
    const progress = (y - 27) / (243 - 27);
    const tier = (progress * 7.2) % 1;
    const base = 3 + Math.pow(progress, 0.9) * 39 + tier * (4.5 + progress * 6.5);
    return Math.min(43, base);
  };
  for (let y = 27; y <= 243; y++) {
    const hw = treeHalfWidthAt(y);
    const x0 = Math.max(1, Math.floor(TREE_CX - hw));
    const x1 = Math.min(88, Math.ceil(TREE_CX + hw));
    for (let x = x0; x <= x1; x++) {
      if (basketOccludes(x, y)) continue;
      const dx = Math.abs(x - TREE_CX);
      const jagged = (ign(x * 3, y * 2) - 0.5) * 5.2;
      if (dx > hw + jagged) continue;
      // Droop bough shading outward so branches curve naturally instead of striping flat.
      const curvedY = y - 27 - dx * 0.24 + (ign(x >> 1, y >> 1) - 0.5) * 4;
      const tierShade = (((curvedY % 26) + 26) % 26) / 26;
      const edge = dx / Math.max(1, hw);
      const n = ign(x, y);
      let tone = 1;
      if (edge > 0.74 || tierShade < 0.24) tone = n > 0.4 ? 2 : 1;
      else if (tierShade > 0.76) tone = n > 0.35 ? 0 : 1;
      else tone = n > 0.62 ? 2 : n < 0.24 ? 0 : 1;
      treePixels.push(x, y, tone);
    }
  }
  const TREE_GREENS = [
    [22, 52, 34],
    [34, 76, 48],
    [52, 108, 66],
  ];
  // String warm twinkling fairy lights and baubles across the Christmas tree.
  const LIGHT_COLORS = [
    [255, 244, 196],
    [255, 214, 118],
    [255, 236, 174],
    [255, 148, 112],
  ];
  for (let row = 0; row < 12; row++) {
    const yBase = 38 + row * 17;
    const hw = treeHalfWidthAt(yBase) - 4;
    const count = Math.max(2, Math.round(hw / 6.8));
    for (let k = 0; k < count; k++) {
      const frac = count === 1 ? 0.5 : k / (count - 1);
      const x = Math.round(TREE_CX - hw + frac * hw * 2 + (holidayRand() - 0.5) * 3);
      const y = Math.round(yBase + Math.sin(frac * Math.PI) * 5 + (holidayRand() - 0.5) * 3);
      if (basketOccludes(x, y)) continue;
      treeLights.push({
        x,
        y,
        color: LIGHT_COLORS[(row + k) % LIGHT_COLORS.length],
        phase: holidayRand() * Math.PI * 2,
        speed: 1.3 + holidayRand() * 1.8,
      });
    }
  }
  const ORNAMENT_COLORS = [
    [198, 52, 46],
    [226, 174, 72],
    [232, 220, 198],
    [176, 42, 40],
  ];
  for (let k = 0; k < 16; k++) {
    const y = Math.round(52 + k * 11.5);
    const hw = Math.max(3, treeHalfWidthAt(y) - 6);
    const side = k % 2 === 0 ? -1 : 1;
    const x = Math.round(TREE_CX + side * (0.25 + holidayRand() * 0.65) * hw);
    if (basketOccludes(x + 2, y + 2)) continue;
    treeOrnaments.push({ x, y, color: ORNAMENT_COLORS[k % ORNAMENT_COLORS.length] });
  }

  // Precompute winter outdoor pine silhouettes and snow-catching ledges inside the window.
  const winW = WINDOW.w;
  const winH = WINDOW.h;
  const outdoorSky = new Uint8Array(winW * winH * 3);
  const outdoorPine = new Uint8Array(winW * winH);
  const pineLedges = [];
  const outdoorFairyLights = [];
  const PINES = [
    { cx: 23, top: 24, bottom: 162, maxW: 25 },
    { cx: 5, top: 56, bottom: 164, maxW: 16 },
    { cx: 48, top: 48, bottom: 165, maxW: 19 },
    { cx: 77, top: 32, bottom: 164, maxW: 22 },
  ];
  const hillHeightAt = (lx) => 136 + Math.round(Math.sin(lx * 0.055) * 6 + Math.cos(lx * 0.11) * 3);
  for (let ly = 0; ly < winH; ly++) {
    const t = ly / Math.max(1, winH - 1);
    const skyR = Math.round(16 + t * 34);
    const skyG = Math.round(35 + t * 58);
    const skyB = Math.round(66 + t * 76);
    for (let lx = 0; lx < winW; lx++) {
      const idx = (ly * winW + lx) * 3;
      const d = (ign(lx, ly) - 0.5) * 8;
      const hillY = hillHeightAt(lx);
      if (ly >= hillY) {
        const crest = ly - hillY < 3;
        outdoorSky[idx] = crest ? 168 : 42;
        outdoorSky[idx + 1] = crest ? 196 : 70;
        outdoorSky[idx + 2] = crest ? 224 : 102;
      } else {
        outdoorSky[idx] = clamp(Math.round(skyR + d), 0, 255);
        outdoorSky[idx + 1] = clamp(Math.round(skyG + d), 0, 255);
        outdoorSky[idx + 2] = clamp(Math.round(skyB + d), 0, 255);
      }
      // Check pine silhouettes.
      let pineVal = 0;
      for (let p = 0; p < PINES.length; p++) {
        const pine = PINES[p];
        if (ly < pine.top || ly > pine.bottom) continue;
        const prog = (ly - pine.top) / (pine.bottom - pine.top);
        const branch = (prog * 8.5) % 1;
        const half = 1.5 + prog * pine.maxW * 0.78 + branch * (3.5 + prog * 5);
        const jag = (ign(lx * 2 + p * 17, ly * 2) - 0.5) * 3.5;
        if (Math.abs(lx - pine.cx) <= half + jag) {
          pineVal = Math.max(pineVal, p === 0 || p === 3 ? 2 : 1);
        }
      }
      outdoorPine[ly * winW + lx] = pineVal;
    }
  }
  const pineLedgeLookup = new Int16Array(winW * winH).fill(-1);
  for (let ly = 2; ly < winH - 22; ly++) {
    for (let lx = 1; lx < winW - 1; lx++) {
      const i = ly * winW + lx;
      if (outdoorPine[i] && !outdoorPine[(ly - 1) * winW + lx]) {
        const ledgeIndex = pineLedges.length;
        pineLedgeLookup[i] = ledgeIndex;
        // Start with a light initial snow dusting on outdoor pine branches.
        pineLedges.push({ lx, ly, frost: holidayRand() < 0.34 ? 0.35 + holidayRand() * 0.35 : 0 });
      }
    }
  }
  // Tiny warm outdoor fairy lights strung through the pines outside, matching the video.
  for (const pine of [PINES[0], PINES[2], PINES[3]]) {
    for (let k = 0; k < 6; k++) {
      const ly = Math.round(pine.top + 18 + k * 19 + (holidayRand() - 0.5) * 5);
      const prog = (ly - pine.top) / (pine.bottom - pine.top);
      const half = Math.max(2, prog * pine.maxW * 0.65);
      const lx = clamp(Math.round(pine.cx + (holidayRand() * 2 - 1) * half), 2, winW - 3);
      if (outdoorPine[ly * winW + lx]) {
        outdoorFairyLights.push({
          lx,
          ly,
          phase: holidayRand() * Math.PI * 2,
          speed: 1.1 + holidayRand() * 1.4,
        });
      }
    }
  }

  // Falling and sticking snow simulation inside the winter window.
  const sillSnow = new Float32Array(winW);
  const railSnow = new Float32Array(winW);
  const mullionSnow = new Float32Array(winW);
  for (let lx = 0; lx < winW; lx++) {
    sillSnow[lx] = 2.0 + Math.sin(lx * 0.14) * 0.8 + holidayRand() * 0.9;
    railSnow[lx] = 1.2 + Math.cos(lx * 0.18) * 0.4 + holidayRand() * 0.4;
    mullionSnow[lx] = 1.1 + Math.sin(lx * 0.21 + 1.2) * 0.4 + holidayRand() * 0.35;
  }
  const SNOW_COUNT = 96;
  const flakes = Array.from({ length: SNOW_COUNT }, (_, idx) => {
    const layer = idx % 3;
    return {
      x: holidayRand() * winW,
      y: holidayRand() * (winH - 4),
      vy: 13 + layer * 7.5 + holidayRand() * 5,
      vx: -3.5 + holidayRand() * 2.5,
      phase: holidayRand() * Math.PI * 2,
      layer,
      size: layer === 2 && holidayRand() > 0.4 ? 2 : 1,
    };
  });
  function addDrift(arr, col, amount, maxHeight) {
    if (col < 0 || col >= winW) return;
    arr[col] = Math.min(maxHeight, arr[col] + amount);
    // Gentle avalanching keeps snowdrifts smooth and natural instead of spiky.
    for (const n of [col - 1, col + 1]) {
      if (n >= 0 && n < winW && arr[col] - arr[n] > 1.1) {
        const spill = (arr[col] - arr[n] - 1.1) * 0.45;
        arr[col] -= spill;
        arr[n] = Math.min(maxHeight, arr[n] + spill);
      }
    }
  }
  function stepSnow(elapsed) {
    const mullionLocalY = WINDOW.mullionY - WINDOW.y;
    const railLocalY = WINDOW.railY - WINDOW.y;
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      const prevY = f.y;
      const sway = Math.sin(time * (0.8 + f.layer * 0.25) + f.phase) * (3.5 + f.layer * 1.4);
      f.x += (f.vx + sway) * elapsed;
      f.y += f.vy * elapsed;
      if (f.x < 0) f.x += winW;
      else if (f.x >= winW) f.x -= winW;
      const col = clamp(Math.floor(f.x), 0, winW - 1);
      const row = clamp(Math.floor(f.y), 0, winH - 1);
      let stuck = false;
      // Distant & mid flakes stick to the outdoor pine boughs; foreground flakes fall down to the sill and railing.
      if (f.layer < 2) {
        const ledgeIdx = pineLedgeLookup[row * winW + col];
        if (ledgeIdx >= 0 && pineLedges[ledgeIdx].frost < 1 && holidayRand() < 0.24) {
          pineLedges[ledgeIdx].frost = Math.min(1, pineLedges[ledgeIdx].frost + 0.36);
          stuck = true;
        }
      }
      // Stick to the horizontal window mullion crossbar.
      if (!stuck && f.layer >= 1 && prevY < mullionLocalY && f.y >= mullionLocalY && mullionSnow[col] < 6 && holidayRand() < 0.34) {
        addDrift(mullionSnow, col, 0.55, 6);
        stuck = true;
      }
      // Stick to the exterior balcony railing.
      if (!stuck && prevY < railLocalY && f.y >= railLocalY && railSnow[col] < 7 && holidayRand() < 0.42) {
        addDrift(railSnow, col, 0.58, 7);
        stuck = true;
      }
      // Stick to the exterior window sill.
      if (!stuck && f.y >= winH - 1 - sillSnow[col]) {
        addDrift(sillSnow, col, 0.65, 13);
        stuck = true;
      }
      if (stuck || f.y >= winH) {
        f.y = holidayRand() * 3;
        f.x = holidayRand() * winW;
      }
    }
  }

  function drawStocking(x, y, height, toeRight) {
    // Folded cream knit cuff.
    for (let dy = 0; dy < 5; dy++) {
      for (let dx = -1; dx <= 12; dx++) {
        const rib = (dx + dy) % 2 === 0 ? 236 : 216;
        litPixel(x + dx, y + dy, rib, rib - 10, rib - 24, 0.08);
      }
    }
    // Knit leg with Nordic crimson and cream stripes.
    const legH = height - 13;
    for (let dy = 5; dy < 5 + legH; dy++) {
      for (let dx = 1; dx <= 10; dx++) {
        const shade = dx <= 2 ? 0.86 : dx >= 9 ? 0.78 : 1;
        const stripe = dy === 11 || dy === 12 || dy === 20 || dy === 21;
        const nordic = dy === 15 || dy === 16 ? (dx + dy) % 2 === 0 : false;
        if (stripe || nordic) {
          litPixel(x + dx, y + dy, Math.round(230 * shade), Math.round(218 * shade), Math.round(196 * shade), 0.05);
        } else {
          litPixel(x + dx, y + dy, Math.round(186 * shade), Math.round(44 * shade), Math.round(42 * shade), 0.04);
        }
      }
    }
    // Rounded foot & cream toe cap.
    const footY = y + 5 + legH;
    const dir = toeRight ? 1 : -1;
    for (let dy = 0; dy < 8; dy++) {
      const startX = toeRight ? 0 : -5;
      const endX = toeRight ? 16 : 11;
      for (let dx = startX; dx <= endX; dx++) {
        if ((dy === 0 || dy === 7) && (dx === startX || dx === endX)) continue;
        if (dy < 2 && ((toeRight && dx > 12) || (!toeRight && dx < -1))) continue;
        const isHeel = (toeRight && dx <= 2 && dy >= 2 && dy <= 5) || (!toeRight && dx >= 9 && dy >= 2 && dy <= 5);
        const isToe = (toeRight && dx >= 13) || (!toeRight && dx <= -2);
        const edgeShade = dy >= 6 ? 0.78 : 1;
        if (isHeel || isToe) {
          litPixel(x + dx, footY + dy, Math.round(228 * edgeShade), Math.round(216 * edgeShade), Math.round(194 * edgeShade), 0.05);
        } else {
          litPixel(x + dx, footY + dy, Math.round(182 * edgeShade), Math.round(42 * edgeShade), Math.round(40 * edgeShade), 0.04);
        }
      }
    }
    // Subtle dark hook above the cuff.
    litPixel(x + (dir > 0 ? 5 : 6), y - 1, 70, 56, 44);
  }

  function drawWindow(nowTime) {
    const wx = WINDOW.x;
    const wy = WINDOW.y;
    const mullionLocalX = WINDOW.mullionX - wx;
    const mullionLocalY = WINDOW.mullionY - wy;
    const railLocalY = WINDOW.railY - wy;

    // 1. Twilight winter sky, snowy hillside, and outdoor evergreen pine silhouettes.
    for (let ly = 0; ly < winH; ly++) {
      for (let lx = 0; lx < winW; lx++) {
        const i = ly * winW + lx;
        const p = outdoorPine[i];
        if (p) {
          const base = p === 2 ? [17, 42, 62] : [25, 55, 80];
          const tex = (ign(lx, ly) - 0.5) * 10;
          setRgb(wx + lx, wy + ly, clamp(base[0] + tex, 0, 255), clamp(base[1] + tex, 0, 255), clamp(base[2] + tex, 0, 255));
        } else {
          const s = i * 3;
          setRgb(wx + lx, wy + ly, outdoorSky[s], outdoorSky[s + 1], outdoorSky[s + 2]);
        }
      }
    }

    // 2. Sticking snow frost along the outdoor pine boughs.
    for (let k = 0; k < pineLedges.length; k++) {
      const ledge = pineLedges[k];
      if (ledge.frost <= 0.12) continue;
      const f = ledge.frost;
      const r = Math.round(150 + f * 90);
      const g = Math.round(184 + f * 64);
      const b = Math.round(214 + f * 41);
      setRgb(wx + ledge.lx, wy + ledge.ly, r, g, b);
      if (f > 0.65 && ledge.ly + 1 < winH) setRgb(wx + ledge.lx, wy + ledge.ly + 1, Math.round(r * 0.82), Math.round(g * 0.86), Math.round(b * 0.92));
    }

    // 3. Twinkling warm outdoor fairy lights on the pines (from the video).
    for (let k = 0; k < outdoorFairyLights.length; k++) {
      const bulb = outdoorFairyLights[k];
      const pulse = 0.55 + 0.45 * Math.sin(nowTime * bulb.speed + bulb.phase);
      const px = wx + bulb.lx;
      const py = wy + bulb.ly;
      setRgb(px, py, Math.round(220 + 35 * pulse), Math.round(190 + 50 * pulse), Math.round(115 + 65 * pulse));
      if (pulse > 0.72) addGlow(px, py, 2.5, 255, 224, 148, 0.25 * pulse);
    }

    // 4. Exterior balcony railing & snow sticking along the top rail.
    for (let lx = 0; lx < winW; lx++) {
      setRgb(wx + lx, wy + railLocalY, 168, 192, 214);
      setRgb(wx + lx, wy + railLocalY + 1, 126, 152, 178);
      setRgb(wx + lx, wy + railLocalY + 2, 76, 100, 128);
      if (lx % 12 === 4 || lx % 12 === 5) {
        const col = lx % 12 === 4 ? [136, 162, 186] : [86, 112, 138];
        for (let ly = railLocalY + 3; ly < winH; ly++) setRgb(wx + lx, wy + ly, col[0], col[1], col[2]);
      }
      const hRail = Math.round(railSnow[lx]);
      for (let dy = 1; dy <= hRail; dy++) {
        const py = wy + railLocalY - dy;
        if (py < wy) break;
        const top = dy === hRail;
        setRgb(wx + lx, py, top ? 236 : 194, top ? 246 : 216, top ? 255 : 238);
      }
    }

    // 5. Falling snowflakes (drifting behind the interior mullions).
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      const lx = Math.floor(f.x);
      const ly = Math.floor(f.y);
      if (lx < 0 || lx >= winW || ly < 0 || ly >= winH) continue;
      const shade = f.layer === 2 ? [242, 249, 255] : f.layer === 1 ? [204, 226, 246] : [156, 188, 218];
      setRgb(wx + lx, wy + ly, shade[0], shade[1], shade[2]);
      if (f.size === 2) {
        if (lx + 1 < winW) setRgb(wx + lx + 1, wy + ly, shade[0] - 12, shade[1] - 8, shade[2]);
        if (ly + 1 < winH) setRgb(wx + lx, wy + ly + 1, shade[0] - 18, shade[1] - 12, shade[2]);
      }
    }

    // 6. Sticking snowdrift accumulating along the exterior window sill.
    for (let lx = 0; lx < winW; lx++) {
      const hSill = Math.round(sillSnow[lx]);
      for (let dy = 0; dy < hSill; dy++) {
        const py = wy + winH - 1 - dy;
        const top = dy >= hSill - 2;
        const c = top ? [238, 247, 255] : [188, 212, 236];
        setRgb(wx + lx, py, c[0], c[1], c[2]);
      }
    }

    // 7. Interior wooden window mullions (vertical panoramic divider + horizontal transom).
    for (let ly = 0; ly < winH; ly++) {
      for (let dx = 0; dx < 4; dx++) {
        const tone = dx === 0 ? [184, 154, 120] : dx === 3 ? [104, 82, 62] : [148, 120, 92];
        litPixel(wx + mullionLocalX + dx, wy + ly, tone[0], tone[1], tone[2], 0.08);
      }
    }
    for (let lx = 0; lx < winW; lx++) {
      for (let dy = 0; dy < 4; dy++) {
        const tone = dy === 0 ? [188, 158, 124] : dy === 3 ? [96, 74, 56] : [148, 120, 92];
        litPixel(wx + lx, wy + mullionLocalY + dy, tone[0], tone[1], tone[2], 0.08);
      }
      // Snow stuck along the outside of the horizontal mullion bar.
      if (lx < mullionLocalX || lx >= mullionLocalX + 4) {
        const hMul = Math.round(mullionSnow[lx]);
        for (let dy = 1; dy <= hMul; dy++) {
          const py = wy + mullionLocalY - dy;
          const top = dy === hMul;
          setRgb(wx + lx, py, top ? 236 : 190, top ? 246 : 214, top ? 255 : 238);
        }
      }
    }
  }

  function drawHolidayRoom(nowTime) {
    // 1. 2x2 Framed botanical prints above the mantel (centered between candle and books).
    for (const [fx, fy] of [
      [204, 10],
      [244, 10],
      [204, 41],
      [244, 41],
    ]) {
      const fw = 32;
      const fh = 25;
      for (let dy = 0; dy < fh; dy++) {
        for (let dx = 0; dx < fw; dx++) {
          const border = dx < 2 || dx >= fw - 2 || dy < 2 || dy >= fh - 2;
          const inner = dx === 2 || dx === fw - 3 || dy === 2 || dy === fh - 3;
          if (border) litPixel(fx + dx, fy + dy, 74, 56, 42);
          else if (inner) litPixel(fx + dx, fy + dy, 138, 114, 88);
          else litPixel(fx + dx, fy + dy, 214, 198, 168, 0.05);
        }
      }
      // Delicate botanical sprig silhouette inside each frame.
      for (let k = 0; k < 13; k++) {
        const sx = fx + 15 + Math.round(Math.sin(k * 0.45) * 2);
        const sy = fy + 6 + k;
        litPixel(sx, sy, 108, 100, 82);
        if (k > 1 && k < 11 && k % 3 === 0) {
          litPixel(sx - 3, sy - 1, 118, 112, 92);
          litPixel(sx - 2, sy, 114, 108, 88);
          litPixel(sx + 2, sy, 114, 108, 88);
          litPixel(sx + 3, sy - 1, 118, 112, 92);
        }
      }
    }

    // 2. Two warm wall sconces flanking the framed prints on the chimney breast.
    for (const sx of [132, 348]) {
      addGlow(sx, 36, 18, 255, 196, 110, 0.24);
      for (let dy = 0; dy < 10; dy++) {
        const half = dy < 4 ? 2 : 3;
        for (let dx = -half; dx <= half; dx++) {
          const bright = Math.abs(dx) <= 1 && dy >= 2 && dy <= 7;
          setRgb(sx + dx, 31 + dy, bright ? 255 : 244, bright ? 242 : 210, bright ? 202 : 148);
        }
      }
      for (let dy = 0; dy < 6; dy++) {
        litPixel(sx - 1, 41 + dy, 164, 130, 78, 0.15);
        litPixel(sx, 41 + dy, 196, 158, 92, 0.18);
        litPixel(sx + 1, 41 + dy, 132, 102, 62, 0.12);
      }
    }

    // 3. Christmas tree trunk, velvet tree skirt, and wrapped gifts on the left.
    for (let y = 242; y <= 258; y++) {
      for (let x = 40; x <= 48; x++) litPixel(x, y, 92, 62, 38);
    }
    for (let y = 257; y <= 266; y++) {
      const half = 18 + (y - 257) * 0.8;
      for (let x = Math.round(TREE_CX - half); x <= Math.round(TREE_CX + half); x++) {
        if (basketOccludes(x, y)) continue;
        litPixel(x, y, 136, 36, 34, 0.04);
      }
    }
    // Lush layered Christmas tree foliage.
    for (let i = 0; i < treePixels.length; i += 3) {
      const c = TREE_GREENS[treePixels[i + 2]];
      litPixel(treePixels[i], treePixels[i + 1], c[0], c[1], c[2], 0.05);
    }
    // Ornaments.
    for (let i = 0; i < treeOrnaments.length; i++) {
      const o = treeOrnaments[i];
      const [r, g, b] = o.color;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (Math.abs(dx) === 1 && Math.abs(dy) === 1) continue;
          const spec = dx === 0 && dy === -1;
          litPixel(o.x + dx, o.y + dy, spec ? Math.min(255, r + 55) : r, spec ? Math.min(255, g + 55) : g, spec ? Math.min(255, b + 55) : b, 0.12);
        }
      }
    }
    // Twinkling Christmas tree lights.
    for (let i = 0; i < treeLights.length; i++) {
      const l = treeLights[i];
      const pulse = 0.62 + 0.38 * Math.sin(nowTime * l.speed + l.phase);
      const [r, g, b] = l.color;
      setRgb(l.x, l.y, Math.round(r * pulse), Math.round(g * pulse), Math.round(b * pulse));
      if (pulse > 0.78) setRgb(l.x + 1, l.y, Math.round(r * pulse * 0.85), Math.round(g * pulse * 0.85), Math.round(b * pulse * 0.85));
      if (pulse > 0.62) addGlow(l.x, l.y, 3.8, r, g, b, 0.3 * pulse);
    }
    // Glowing star topper.
    const starPulse = 0.85 + 0.15 * Math.sin(nowTime * 2.6);
    addGlow(TREE_CX, 22, 9, 255, 222, 132, 0.32 * starPulse);
    for (const [dx, dy] of [
      [0, -4],
      [0, -3],
      [-1, -2],
      [0, -2],
      [1, -2],
      [-3, -1],
      [-2, -1],
      [-1, -1],
      [0, -1],
      [1, -1],
      [2, -1],
      [3, -1],
      [-2, 0],
      [-1, 0],
      [0, 0],
      [1, 0],
      [2, 0],
      [-1, 1],
      [0, 1],
      [1, 1],
      [-2, 2],
      [2, 2],
    ]) {
      const core = Math.abs(dx) <= 1 && Math.abs(dy) <= 1;
      setRgb(TREE_CX + dx, 22 + dy, 255, core ? 246 : 216, core ? 204 : 118);
    }
    // Wrapped holiday presents tucked cleanly under the tree (clear of logs and basket).
    const gifts = [
      { x: 9, y: 245, w: 17, h: 19, box: [176, 44, 42], rib: [232, 190, 92] },
      { x: 29, y: 250, w: 14, h: 14, box: [42, 98, 60], rib: [236, 224, 196] },
      { x: 46, y: 247, w: 17, h: 17, box: [204, 158, 72], rib: [182, 42, 40] },
    ];
    for (const gift of gifts) {
      const midX = gift.x + (gift.w >> 1);
      const midY = gift.y + (gift.h >> 1);
      for (let dy = 0; dy < gift.h; dy++) {
        for (let dx = 0; dx < gift.w; dx++) {
          const isRibbon = Math.abs(gift.x + dx - midX) <= 1 || Math.abs(gift.y + dy - midY) <= 1;
          const topLid = dy <= 2;
          const shade = dx >= gift.w - 2 ? 0.75 : topLid ? 1.08 : 1;
          const c = isRibbon ? gift.rib : gift.box;
          litPixel(
            gift.x + dx,
            gift.y + dy,
            Math.min(255, Math.round(c[0] * shade)),
            Math.min(255, Math.round(c[1] * shade)),
            Math.min(255, Math.round(c[2] * shade)),
            0.06
          );
        }
      }
      // Small bow loops on top of each gift.
      for (const [bx, by] of [
        [-2, -2],
        [-1, -1],
        [0, -1],
        [1, -1],
        [2, -2],
      ]) {
        litPixel(midX + bx, gift.y + by, gift.rib[0], gift.rib[1], gift.rib[2], 0.1);
      }
    }

    // 4. Evergreen mantel garland with red berries and twinkling fairy lights.
    for (let x = 101; x <= 379; x++) {
      const swag = Math.sin(((x - 101) / 278) * Math.PI * 5);
      const topY = 82 + Math.round(Math.abs(swag) * 2.5);
      const thick = 5 + Math.round((1 - Math.abs(swag)) * 3);
      for (let dy = 0; dy < thick; dy++) {
        const y = topY + dy;
        const n = ign(x * 2, y * 2);
        const g = dy === 0 && n > 0.4 ? TREE_GREENS[2] : dy >= thick - 2 ? TREE_GREENS[0] : TREE_GREENS[1];
        litPixel(x, y, g[0], g[1], g[2], 0.06);
      }
    }
    for (let x = 112; x <= 368; x += 22) {
      const y = 86 + Math.round(Math.abs(Math.sin(((x - 101) / 278) * Math.PI * 5)) * 2);
      const pulse = 0.6 + 0.4 * Math.sin(nowTime * 2.1 + x * 0.17);
      setRgb(x, y, Math.round(255 * pulse), Math.round(226 * pulse), Math.round(140 * pulse));
      if (pulse > 0.68) addGlow(x, y, 3, 255, 210, 118, 0.22 * pulse);
      litPixel(x + 9, y + 1, 196, 46, 40, 0.1);
      litPixel(x + 10, y + 2, 172, 34, 32, 0.08);
    }

    // 5. Three red-and-white Nordic knit stockings hanging along the mantel (clear of the arch).
    drawStocking(126, 92, 42, true);
    drawStocking(318, 92, 36, false);
    drawStocking(340, 92, 42, false);

    // 6. Winter night window with falling & sticking snow.
    drawWindow(nowTime);

    // 7. Warm table lamp & glossy red holiday ornament on the right side table.
    const lampX = 455;
    addGlow(lampX, 192, 26, 255, 206, 128, 0.22);
    // Clear glass lamp base.
    for (let y = 203; y <= 221; y++) {
      const half = y < 208 ? 2 : y > 218 ? 6 : 4 + Math.round(Math.sin(((y - 208) / 10) * Math.PI) * 1.5);
      for (let dx = -half; dx <= half; dx++) {
        const spec = dx === -half + 1;
        litPixel(lampX + dx, y, spec ? 235 : 158, spec ? 235 : 168, spec ? 232 : 176, 0.16);
      }
    }
    // Warm glowing linen lampshade.
    for (let y = 178; y <= 202; y++) {
      const prog = (y - 178) / 24;
      const half = Math.round(8 + prog * 5);
      for (let dx = -half; dx <= half; dx++) {
        const centerGlow = 1 - (Math.abs(dx) / Math.max(1, half)) * 0.25;
        const rim = y === 178 || y === 202;
        const r = Math.round((rim ? 228 : 255) * centerGlow);
        const g = Math.round((rim ? 186 : 228) * centerGlow);
        const b = Math.round((rim ? 128 : 168) * centerGlow);
        setRgb(lampX + dx, y, r, g, b);
      }
    }
    // Red holiday ornament resting on the side table.
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        if (dx * dx + dy * dy > 18) continue;
        const spec = dx === -1 && dy === -2;
        litPixel(430 + dx, 217 + dy, spec ? 250 : 192, spec ? 188 : 42, spec ? 172 : 40, 0.12);
      }
    }
    litPixel(430, 212, 224, 186, 98, 0.14);
  }

  // The mug in hand, upright or tipped to pour, lit like the room. Its rim is at (x, y).
  function mugSprite(x, y, tipped) {
    const lit = (px, py, value) => {
      if (px < 0 || py < 0 || px >= W || py >= H) return;
      const shade = value * lightAt(layers.light, px, py) * GAIN;
      const color = palette[paletteIndex(shade, palette.length, ign(px, py))];
      const offset = (py * W + px) * 4;
      data[offset] = color[0];
      data[offset + 1] = color[1];
      data[offset + 2] = color[2];
    };
    if (!tipped) {
      for (let dy = 0; dy < 11; dy++) for (let dx = 0; dx < 9; dx++) lit(x + dx, y + dy, dy === 0 ? 0.2 : dx === 0 ? 0.95 : dx > 6 ? 0.6 : 0.8);
      if (water > 0) for (let dx = 1; dx < 8; dx++) pixel(x + dx, y + 1, "#5f7f92");
      for (const [dx, dy] of [
        [9, 2],
        [10, 2],
        [11, 3],
        [11, 4],
        [11, 5],
        [11, 6],
        [10, 7],
        [9, 7],
      ])
        lit(x + dx, y + dy, 0.75);
      return;
    }
    // Tipped onto its side, mouth toward the pointer.
    for (let dy = -4; dy <= 4; dy++) for (let dx = 0; dx < 11; dx++) lit(x + dx, y + dy, dx === 0 ? 0.2 : dy === -4 ? 0.95 : dy > 2 ? 0.6 : 0.8);
    for (const [dx, dy] of [
      [3, -5],
      [3, -6],
      [4, -7],
      [5, -7],
      [6, -7],
      [7, -7],
      [8, -6],
      [8, -5],
    ])
      lit(x + dx, y + dy, 0.75);
  }

  let layers = null;
  function draw(nowTime) {
    layers = fire.render(hovered?.type === "item" ? hovered.id : 0, fire.blend());
    const albedo = albedos[holdingMug ? 0 : 1];
    for (let gy = 0; gy < CH; gy++) {
      for (let gx = 0; gx < CW; gx++) cellLight[gy * CW + gx] = lightAt(layers.light, gx * 2 + 1, gy * 2 + 1) * GAIN;
    }
    for (let y = 0; y < H; y++) {
      const row = (y >> 1) * CW;
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        const lit = Math.pow(Math.min(1, albedo[i] * cellLight[row + (x >> 1)]), 0.76);
        const color = palette[paletteIndex(lit, palette.length, ign(x, y))];
        data[i * 4] = color[0];
        data[i * 4 + 1] = color[1];
        data[i * 4 + 2] = color[2];
        data[i * 4 + 3] = 255;
      }
    }
    // Holiday room decor, winter window, and falling/sticking snow behind interactive items.
    drawHolidayRoom(nowTime);
    // Inside the firebox, from the back wall forward.
    cells(layers.bed, true);
    cells(layers.back, true);
    cells(layers.flames, true);
    cells(layers.front, true);
    cells(layers.floor, false);
    cells(layers.room, false);
    cells(layers.outer, false);
    cells(layers.outline, false);
    cells(layers.sparks, false);
    cells(layers.water, false);
    cells(layers.steam, false);
    const drawCorners = (target, size, color) => {
      for (const [cx, cy, dx, dy] of [
        [target.x - 2, target.y - 2, 1, 1],
        [target.x + target.width + 1, target.y - 2, -1, 1],
        [target.x - 2, target.y + target.height + 1, 1, -1],
        [target.x + target.width + 1, target.y + target.height + 1, -1, -1],
      ]) {
        for (let k = 0; k < size; k++) {
          pixel(cx + k * dx, cy, color);
          pixel(cx, cy + k * dy, color);
        }
      }
    };
    // Subtle resting cues so interactive stations stay discoverable in a bright room.
    for (const target of [LOG_PILE, SUPPLIES.stick, SUPPLIES.paper, MATCHBOX, ...(holdingMug ? [] : [MUG])]) {
      drawCorners(target, 2, CUE_COLOR);
    }
    // Supplies, the matchbox, the mug, and spotlighted guide items show crisp gold brackets.
    const spotBox = spotlight && SPOTS[spotlight] ? SPOTS[spotlight].box : null;
    const box =
      hovered?.type === "supply" ? SUPPLIES[hovered.kind] : hovered?.type === "matches" ? MATCHBOX : hovered?.type === "mug" ? MUG : spotBox;
    if (box) drawCorners(box, 5, HIGHLIGHT);
    // An unstruck match follows the pointer while it is in hand.
    if (holdingMatch && pointer) {
      const x = Math.round(pointer.x);
      const y = Math.round(pointer.y);
      for (let k = 0; k < 9; k++) pixel(x + 2 + Math.floor(k * 0.6), y + 2 + k, "#c9a56a");
      for (const [dx, dy] of [
        [1, 1],
        [2, 1],
        [1, 2],
        [2, 2],
      ])
        pixel(x + dx, y + dy, "#b8321f");
    }
    if (holdingMug && pointer) mugSprite(Math.round(pointer.x), Math.round(pointer.y), pouring);
    if (mugHeat > 0.4 && water > 0 && !pouring && (pointer || !holdingMug)) {
      const [mx, my] = holdingMug ? [Math.round(pointer.x) + 1, Math.round(pointer.y) - 1] : [MUG.x + 5, MUG.y];
      const wisps = Math.round(1 + mugHeat * 3);
      for (let n = 0; n < wisps; n++) {
        const rise = (nowTime * 9 + n * 5.3) % 14;
        const sway = Math.round(Math.sin(nowTime * 2 + n * 1.7 + rise * 0.4) * 1.5);
        const fade = 1 - rise / 14;
        if (fade * mugHeat < 0.15) continue;
        pixel(mx + 1 + ((n * 3) % 7) + sway, my - Math.round(rise), STEAM_COLORS[fade > 0.6 ? 2 : fade > 0.3 ? 1 : 0]);
      }
      if (holdingMug && boiled) for (let dx = 1; dx < 8; dx++) if (Math.sin(nowTime * 13 + dx * 2.1) > 0.6) pixel(mx - 1 + dx, my + 2, "#b9d2de");
    }
    // The candle flame, one canvas pixel at a time.
    const lean = Math.sin(nowTime * 2.3) > 0.6 ? 1 : 0;
    for (let y = 38; y < 45; y++) {
      const core = y > 40;
      pixel(154 + (y < 41 ? lean : 0), y, core ? FIRE_COLORS[9] : FIRE_COLORS[6]);
      if (y > 40 && y < 44) pixel(155, y, FIRE_COLORS[7]);
    }
    const match = fire.match();
    if (match) {
      const x = Math.round(match.x);
      const y = Math.round(match.y);
      for (let k = 0; k < 9; k++) pixel(x + 2 + Math.floor(k * 0.6), y + 2 + k, k < 2 ? "#3a1f17" : "#c9a56a");
      const flare = match.life > 1.3 ? 2 : 0;
      for (let k = 0; k < 4 + flare; k++) {
        pixel(x + 1, y + 1 - k, FIRE_COLORS[k < 2 ? 9 : k < 4 ? 7 : 5]);
        if (k < 3) pixel(x + 2, y + 1 - k, FIRE_COLORS[k < 1 ? 8 : 6]);
      }
    }
    output.putImageData(frame, 0, 0);
    const state = fire.stats();
    if (state.burning + state.floor > 0) everLit = true;
    const out = everLit && state.burning + state.floor + state.coals === 0 && state.embers < 0.05;
    if (out !== burnedOut) {
      burnedOut = out;
      if (out) say("The fire has burned down. Add wood and strike a match to start again.");
    }
  }

  // Frames are drawn at up to about 60 a second. The fire advances in fixed steps of 1/24 s,
  // and each frame is drawn part way between the last two steps, so motion stays even
  // whatever the display's refresh rate.
  const FRAME_MS = 1000 / 60 - 2;
  let paused = reducedMotion.matches;
  let animation = 0;
  let last = null;
  let time = 4;
  let burnedOut = false;
  let everLit = false;
  let holdingMatch = false;
  let holdingMug = false;
  let pouring = false;
  let water = 1;
  // How hot the water in the mug is: 1 boils.
  let mugHeat = 0;
  let boiled = false;
  let toastTimer = 0;
  let dragging = null;
  let pointer = null;
  let hovered = null;
  let spotlight = null;
  const labelBox = document.getElementById("hearth-label");
  const say = (message) => {
    status.textContent = message;
  };
  let lastMusicUi = "";
  const syncMusicButton = () => {
    if (!musicButton) return;
    const enabled = sound.musicEnabled ? sound.musicEnabled() : true;
    const active = enabled && !paused && Boolean(sound.isRunning?.());
    const label = !enabled ? "Music: Off" : active ? "Music: On" : "Play holiday music";
    const key = `${label}|${active}`;
    if (key === lastMusicUi) return;
    lastMusicUi = key;
    musicButton.textContent = label;
    musicButton.setAttribute("aria-pressed", active ? "true" : "false");
    musicButton.classList?.toggle("is-active", active);
  };
  const toggleMusic = () => {
    if (paused) {
      say("Press Space on the scene to resume motion and audio.");
      syncMusicButton();
      return;
    }
    const enabled = sound.musicEnabled ? sound.musicEnabled() : true;
    const running = Boolean(sound.isRunning?.());
    if (enabled && !running) {
      sound.wake();
      sound.setMusicEnabled?.(true);
      say("Holiday music playing.");
    } else {
      const next = sound.setMusicEnabled ? sound.setMusicEnabled(!enabled) : !enabled;
      if (next) sound.wake();
      say(next ? "Holiday music on." : "Holiday music muted.");
    }
    syncMusicButton();
  };
  if (musicButton) musicButton.addEventListener("click", toggleMusic);

  const updateLabel = () => {
    if (!labelBox) return;
    let text = "";
    if (holdingMatch) text = "Holding match · click anywhere to strike (Esc to put back)";
    else if (holdingMug) text = pouring ? "Pouring water" : "Holding mug · press and hold to pour (Esc to set down)";
    else if (hovered?.type === "matches") text = SPOTS.matches.label;
    else if (hovered?.type === "mug") text = SPOTS.mug.label;
    else if (hovered?.type === "supply" && SPOTS[hovered.kind]) text = SPOTS[hovered.kind].label;
    else if (hovered?.type === "item") text = "Wood · drag into or out of the fire";
    else if (spotlight && SPOTS[spotlight]) text = SPOTS[spotlight].label;
    labelBox.textContent = text;
    labelBox.hidden = !text;
  };
  let storage = null;
  try {
    storage = window.localStorage;
  } catch {
    // Storage is blocked: secrets are kept for this visit only.
  }
  const achievements = createAchievements(storage);
  function showFound() {
    const found = achievements.found();
    // Secrets stay secret: the list appears only once one has been found.
    foundBox.hidden = !found.length;
    foundCount.textContent = `${found.length} of ${ACHIEVEMENTS.length} found`;
    foundList.innerHTML = found.map((entry) => `<li><strong>${entry.title}.</strong> ${entry.text}</li>`).join("");
  }
  function notice(found) {
    if (!found.length) return;
    showFound();
    toast.textContent = found.map((entry) => `Secret found: ${entry.title}. ${entry.text}`).join(" ");
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 5000);
  }
  showFound();
  function tick(now) {
    animation = 0;
    if (paused || document.hidden) return;
    if (last === null) last = now;
    if (now - last >= FRAME_MS) {
      const elapsed = Math.min((now - last) / 1000, 0.1);
      time += elapsed;
      last = now;
      if (pouring && water > 0 && pointer) {
        const amount = Math.min(water, elapsed / POUR_SECONDS);
        fire.pour(pointer.x - 1, pointer.y + 1, amount);
        water -= amount;
        achievements.watered();
        if (water <= 0) say("The mug is empty. Set it back down to fill it again.");
      }
      const mugEvents = [];
      const warmth = holdingMug && pointer && water > 0 ? fire.warmthAt(pointer.x + 4, pointer.y + 6) : 0;
      mugHeat = Math.max(0, Math.min(1, mugHeat + elapsed * (Math.max(0, warmth - MUG_WARM_FROM) * MUG_WARMING - MUG_COOLING)));
      if (mugHeat >= 1 && !boiled) {
        boiled = true;
        mugEvents.push({ type: "boil" });
        say("The water in the mug is boiling. Time for tea.");
      } else if (mugHeat < 0.9) boiled = false;
      fire.step(elapsed);
      stepSnow(elapsed);
      const events = [...fire.events(), ...mugEvents],
        state = fire.stats();
      sound.tick(events, state);
      syncMusicButton();
      notice(achievements.observe(events, state, elapsed));
      draw(time);
    }
    animation = requestAnimationFrame(tick);
  }
  function syncAnimation() {
    cancelAnimationFrame(animation);
    last = null;
    if (!paused && !document.hidden) {
      sound.wake();
      animation = requestAnimationFrame(tick);
    } else sound.pause();
    syncMusicButton();
  }
  // A still scene still answers the pointer.
  const refresh = () => {
    if (paused || document.hidden) draw(time);
  };

  function scenePoint(event) {
    const box = canvas.getBoundingClientRect();
    return { x: ((event.clientX - box.left) * W) / box.width, y: ((event.clientY - box.top) * H) / box.height };
  }
  function aim(point) {
    pointer = point;
    if (dragging !== null) {
      hovered = { type: "item", id: fire.held() };
      canvas.style.cursor = "grabbing";
      return;
    }
    if (!point) hovered = null;
    else if (inBox(MUG, point.x, point.y)) hovered = { type: "mug" };
    else if (holdingMug) hovered = null;
    else if (inBox(MATCHBOX, point.x, point.y)) hovered = { type: "matches" };
    else hovered = holdingMatch ? null : fire.hover(point.x, point.y);
    const tool = hovered?.type === "matches" || hovered?.type === "mug";
    canvas.style.cursor = holdingMatch || holdingMug ? "none" : hovered ? (tool ? "pointer" : "grab") : "";
    updateLabel();
  }
  const guideButtons = typeof document.querySelectorAll === "function" ? [...document.querySelectorAll("[data-hearth-spot]")] : [];
  for (const btn of guideButtons) {
    const key = btn.dataset.hearthSpot;
    const setSpot = (active) => {
      spotlight = active ? key : spotlight === key ? null : spotlight;
      guideButtons.forEach((b) => b.classList.toggle("is-active", b.dataset.hearthSpot === spotlight));
      updateLabel();
      refresh();
    };
    btn.addEventListener("pointerenter", () => setSpot(true));
    btn.addEventListener("pointerleave", () => setSpot(false));
    btn.addEventListener("focus", () => setSpot(true));
    btn.addEventListener("blur", () => setSpot(false));
    btn.addEventListener("click", () => {
      setSpot(true);
      if (SPOTS[key]) say(SPOTS[key].hint);
    });
  }
  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    const point = scenePoint(event);
    event.preventDefault();
    if (holdingMug) {
      if (inBox(MUG, point.x, point.y)) setMugDown();
      else {
        pouring = true;
        if (!paused && water > 0) sound.play("pour");
        canvas.setPointerCapture(event.pointerId);
        if (water <= 0) say("The mug is empty. Set it back down to fill it again.");
      }
    } else if (inBox(MUG, point.x, point.y)) {
      holdingMug = true;
      holdingMatch = false;
      say("You pick up the mug of water. Press and hold to pour.");
    } else if (inBox(MATCHBOX, point.x, point.y)) {
      holdingMatch = !holdingMatch;
      say(holdingMatch ? "You take a match. Click anywhere to strike it." : "You put the match back.");
    } else if (holdingMatch) {
      fire.strike(point.x, point.y);
      if (!paused) sound.play("strike");
      holdingMatch = false;
      say("You strike the match.");
    } else if (fire.grab(point.x, point.y)) {
      dragging = event.pointerId;
      canvas.setPointerCapture(event.pointerId);
    }
    aim(point);
    refresh();
  });
  canvas.addEventListener("pointermove", (event) => {
    const point = scenePoint(event);
    if (dragging === event.pointerId) fire.drag(point.x, point.y);
    aim(point);
    refresh();
  });
  canvas.addEventListener("pointerleave", () => {
    if (dragging !== null) return;
    aim(null);
    refresh();
  });
  function setMugDown() {
    holdingMug = false;
    pouring = false;
    mugHeat *= Math.max(0, water);
    water = 1;
    say("You set the mug down, and it is full again.");
  }
  const letGo = (event) => {
    if (pouring) {
      pouring = false;
      refresh();
    }
    if (dragging !== event.pointerId) return;
    dragging = null;
    // The held item keeps the speed of the hand, so a quick flick throws it.
    fire.release();
    aim(event.type === "pointercancel" ? null : scenePoint(event));
    refresh();
  };
  canvas.addEventListener("pointerup", letGo);
  canvas.addEventListener("pointercancel", letGo);
  // Space pauses and resumes the fire when the scene has keyboard focus.
  canvas.addEventListener("keydown", (event) => {
    // Escape puts back whatever is in hand.
    if (event.key === "Escape" && (holdingMatch || holdingMug)) {
      if (holdingMug) setMugDown();
      else say("You put the match back.");
      holdingMatch = false;
      aim(pointer);
      refresh();
      return;
    }
    if (event.key === "m" || event.key === "M") {
      event.preventDefault();
      toggleMusic();
      return;
    }
    if (event.key !== " ") return;
    event.preventDefault();
    paused = !paused;
    say(paused ? "Paused. Press Space to resume." : "");
    syncAnimation();
  });

  reducedMotion.addEventListener("change", (event) => {
    paused = event.matches;
    say(paused ? "Motion is off to match your device setting." : "");
    syncAnimation();
  });
  document.addEventListener("visibilitychange", syncAnimation);
  // If autoplay was blocked, retry in the gesture itself (touch activates on release).
  for (const gesture of ["pointerdown", "pointerup", "keydown"]) {
    document.addEventListener(
      gesture,
      () => {
        if (!paused && !document.hidden) {
          sound.wake();
          syncMusicButton();
        }
      },
      true
    );
  }
  if (paused) say("Motion is off to match your device setting. Press Space on the scene to play.");
  draw(time);
  syncAnimation();
}
