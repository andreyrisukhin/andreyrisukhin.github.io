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
  // Muted 5-stop warm ink ramps matching the fireplace's existing book covers, wood, and paper.
  const RAMP = {
    pine: [
      [22, 34, 24],
      [34, 52, 34],
      [48, 74, 46],
      [66, 98, 60],
      [86, 122, 74],
    ],
    red: [
      [59, 26, 22],
      [88, 38, 28],
      [119, 53, 35],
      [150, 70, 45],
      [181, 90, 57],
    ],
    gold: [
      [59, 45, 22],
      [87, 65, 29],
      [118, 87, 38],
      [150, 111, 48],
      [180, 136, 61],
    ],
    cream: [
      [102, 96, 83],
      [135, 127, 109],
      [173, 163, 140],
      [207, 196, 169],
      [239, 230, 206],
    ],
    slate: [
      [31, 39, 53],
      [45, 58, 78],
      [63, 81, 108],
      [82, 105, 138],
      [104, 130, 166],
    ],
    wood: [
      [44, 34, 26],
      [68, 50, 36],
      [96, 70, 48],
      [126, 92, 60],
      [156, 116, 74],
    ],
  };
  // Winter exterior twilight and snow stops (muted nocturnal slate-blue so it sits naturally beside warm firelight).
  const SKY_RAMP = [
    [18, 25, 38],
    [25, 36, 54],
    [34, 49, 73],
    [45, 65, 94],
    [58, 82, 114],
  ];
  const OUTDOOR_PINE = [
    [16, 26, 33],
    [23, 37, 45],
    [31, 49, 58],
  ];
  const SNOW_TONES = [
    [136, 156, 178],
    [182, 199, 216],
    [224, 233, 240],
  ];
  const GAIN = 2.35;
  // Matches live in a box on the mantel. The mug of water sits on the floor to the right.
  const MATCHBOX = { x: 171, y: 71, width: 16, height: 8 };
  const MUG = { x: 374, y: 249, width: 22, height: 17 };
  const LOG_PILE = { x: 14, y: 268, width: 88, height: 26 };
  // Tall living-room picture window on the right wall, cropping off the top and right edges in 2x2 cell units.
  const WIN = { gx0: 188, gy0: 0, gx1: 240, gy1: 104, mullionGx: 223, mullionGy: 50 };
  const WIN_W = WIN.gx1 - WIN.gx0;
  const WIN_H = WIN.gy1 - WIN.gy0;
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
    rect(0, 0, W, H, 62);
    // Subtle vertical wainscoting/panel seams and wood baseboard trim (no ceiling crown so the room feels full height).
    for (let x = 18; x < W; x += 24) rect(x, 0, 1, 260, 56);
    rect(0, 259, 122, 10, 104);
    rect(0, 259, 122, 2, 142);
    rect(358, 259, W - 358, 10, 104);
    rect(358, 259, W - 358, 2, 142);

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
    rect(122, 0, 236, 268, 70);
    for (let row = -1; row < 9; row++) {
      for (let col = -1; col < 5; col++) {
        const x = 124 + col * 57 + ((row + 2) % 2) * 28;
        const left = Math.max(124, x);
        const right = Math.min(356, x + 54);
        if (right <= left) continue;
        const y = 26 + row * 27;
        rect(left, y, right - left, 24, 92 + ign(col + 2, row + 2) * 30);
        rect(left, y, right - left, 1, 130);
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

    // Tall picture window wooden casing and deep sill on the right wall (extending past top & right edges).
    const winX = WIN.gx0 * 2;
    const winBottom = WIN.gy1 * 2;
    rect(winX - 10, 0, 10, winBottom + 2, 136);
    rect(winX - 8, 0, 6, winBottom + 2, 168);
    rect(winX - 2, 0, 2, winBottom + 2, 74);
    rect(winX - 14, winBottom, W - (winX - 14), 8, 184);
    rect(winX - 14, winBottom + 8, W - (winX - 14), 4, 92);
    rect(winX - 10, winBottom + 12, W - (winX - 10), 4, 52);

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
    // A ceramic mug of water on a small saucer, proportioned to the hearth.
    rect(375, 264, 20, 2, 140);
    ctx.strokeStyle = gray(220);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(391, 256, 3.5, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    polygon(
      [
        [378, 250],
        [391, 250],
        [389, 263],
        [380, 263],
      ],
      232
    );
    rect(380, 250, 9, 2, 72);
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
  function cellRgb(gx, gy, r, g, b) {
    if (gx < 0 || gy < 0 || gx >= CW || gy >= CH) return;
    const x = gx * 2;
    const y = gy * 2;
    for (const offset of [(y * W + x) * 4, (y * W + x + 1) * 4, ((y + 1) * W + x) * 4, ((y + 1) * W + x + 1) * 4]) {
      data[offset] = r;
      data[offset + 1] = g;
      data[offset + 2] = b;
    }
  }
  function cellHex(gx, gy, hex) {
    const [r, g, b] = parse(hex);
    cellRgb(gx, gy, r, g, b);
  }
  // Draw one 2x2 cell from a 5-stop warm ramp, lit by the room's firelight and dithered with IGN.
  function litCell(gx, gy, ramp, tone = 0.5) {
    if (gx < 0 || gy < 0 || gx >= CW || gy >= CH) return;
    const light = clamp(cellLight[gy * CW + gx], 0, 1.35);
    const shade = clamp(tone * (0.42 + 0.65 * Math.pow(Math.min(1, light), 0.72)), 0, 0.999);
    const color = ramp[paletteIndex(shade, ramp.length, ign(gx, gy))];
    cellRgb(gx, gy, color[0], color[1], color[2]);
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

  // Precompute cohesive 2x2-cell holiday room geometry at true ~40 px/ft hearth scale.
  const holidayRand = generator(20261225);

  // 1. Full-scale Christmas tree on the left (gx center 15, cropping naturally at the left edge).
  const TREE_GCX = 15;
  const basketCellOccludes = (gx, gy) => gx >= 34 && gx <= 56 && gy >= 103 && gy <= 133;
  const treeHalfCellsAt = (gy) => {
    if (gy < 8 || gy > 121) return 0;
    const progress = (gy - 8) / (121 - 8);
    const tier = (progress * 6.5) % 1;
    const base = 2 + Math.pow(progress, 0.92) * 26 + tier * (2.5 + progress * 3.8);
    return Math.min(32, base);
  };
  const treeCells = [];
  for (let gy = 8; gy <= 121; gy++) {
    const hw = treeHalfCellsAt(gy);
    const gx0 = Math.max(0, Math.floor(TREE_GCX - hw));
    const gx1 = Math.min(48, Math.ceil(TREE_GCX + hw));
    for (let gx = gx0; gx <= gx1; gx++) {
      if (basketCellOccludes(gx, gy)) continue;
      const dx = Math.abs(gx - TREE_GCX);
      const jag = (ign(gx * 3, gy * 2) - 0.5) * 2.6;
      if (dx > hw + jag) continue;
      // Droop evergreen bough tone outward so branches cascade naturally.
      const curved = gy - 8 - dx * 0.25 + (ign(gx, gy) - 0.5) * 2.2;
      const band = (((curved % 14) + 14) % 14) / 14;
      const edge = dx / Math.max(1, hw);
      let tone = 0.56;
      if (edge > 0.72 || band < 0.26) tone = 0.84;
      else if (band > 0.74) tone = 0.3;
      treeCells.push(gx, gy, tone);
    }
  }
  const treeLights = [];
  for (let row = 0; row < 10; row++) {
    const gyBase = 16 + row * 10;
    const hw = treeHalfCellsAt(gyBase) - 2.5;
    const count = Math.max(2, Math.round(hw / 4.5));
    for (let k = 0; k < count; k++) {
      const frac = count === 1 ? 0.5 : k / (count - 1);
      const gx = Math.round(TREE_GCX - hw + frac * hw * 2 + (holidayRand() - 0.5) * 1.6);
      const gy = Math.round(gyBase + Math.sin(frac * Math.PI) * 2.8 + (holidayRand() - 0.5) * 1.4);
      if (gx < 1 || gx > 46 || basketCellOccludes(gx, gy)) continue;
      treeLights.push({
        gx,
        gy,
        warm: (row + k) % 4 === 3 ? 6 : (row + k) % 2 === 0 ? 8 : 7,
        phase: holidayRand() * Math.PI * 2,
        speed: 1.2 + holidayRand() * 1.6,
      });
    }
  }
  const treeOrnaments = [];
  const ORNAMENT_RAMPS = [RAMP.red, RAMP.gold, RAMP.cream, RAMP.red];
  for (let k = 0; k < 12; k++) {
    const gy = Math.round(22 + k * 8.2);
    const hw = Math.max(2, treeHalfCellsAt(gy) - 4);
    const side = k % 2 === 0 ? 1 : -1;
    const gx = Math.round(TREE_GCX + side * (0.2 + holidayRand() * 0.65) * hw);
    if (gx < 1 || gx > 44 || basketCellOccludes(gx + 1, gy + 1)) continue;
    treeOrnaments.push({ gx, gy, ramp: ORNAMENT_RAMPS[k % ORNAMENT_RAMPS.length] });
  }

  // 2. Lush 17-inch evergreen wreath centered above the mantel (2x2 cells, clear of candle & books).
  const WREATH_GCX = 120;
  const WREATH_GCY = 17;
  const wreathCells = [];
  const wreathLights = [];
  for (let gy = 2; gy <= 32; gy++) {
    for (let gx = 104; gx <= 136; gx++) {
      const dx = gx - WREATH_GCX;
      const dy = gy - WREATH_GCY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const jag = (ign(gx * 2, gy * 2) - 0.5) * 1.6;
      if (dist < 7.2 + jag * 0.5 || dist > 13.8 + jag) continue;
      const outer = (dist - 7.2) / 6.6;
      const tone = outer > 0.72 || dy < -5 ? 0.82 : outer < 0.25 ? 0.34 : 0.58;
      wreathCells.push(gx, gy, tone);
    }
  }
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + 0.35;
    wreathLights.push({
      gx: Math.round(WREATH_GCX + Math.cos(a) * 10.6),
      gy: Math.round(WREATH_GCY + Math.sin(a) * 10.6),
      phase: holidayRand() * Math.PI * 2,
      speed: 1.4 + holidayRand() * 1.4,
    });
  }

  // 3. Close-up snowy evergreen boughs outside the tall right window (2x2 cells).
  const outdoorSkyIdx = new Uint8Array(WIN_W * WIN_H);
  const outdoorPine = new Uint8Array(WIN_W * WIN_H);
  const pineLedges = [];
  const pineLedgeLookup = new Int16Array(WIN_W * WIN_H).fill(-1);
  const outdoorFairyLights = [];

  for (let ly = 0; ly < WIN_H; ly++) {
    const t = ly / Math.max(1, WIN_H - 1);
    for (let lx = 0; lx < WIN_W; lx++) {
      outdoorSkyIdx[ly * WIN_W + lx] = paletteIndex(t * 0.86, SKY_RAMP.length, ign(lx, ly));
    }
  }
  // Sweeping close-up Pacific Northwest pine boughs framing the winter twilight window.
  const boughProfiles = [
    // Upper-left sweeping evergreen canopy
    { anchorX: -4, anchorY: 16, reach: 30, droop: 0.48, thick: 6, depth: 2 },
    { anchorX: -2, anchorY: 36, reach: 38, droop: 0.36, thick: 7, depth: 2 },
    { anchorX: -4, anchorY: 62, reach: 32, droop: 0.42, thick: 8, depth: 1 },
    { anchorX: -2, anchorY: 86, reach: 28, droop: 0.3, thick: 8, depth: 2 },
    // Right-side sweeping evergreen boughs across the side & main panes
    { anchorX: WIN_W + 3, anchorY: 22, reach: 28, droop: 0.44, thick: 6, depth: 2 },
    { anchorX: WIN_W + 2, anchorY: 46, reach: 34, droop: 0.38, thick: 7, depth: 1 },
    { anchorX: WIN_W + 3, anchorY: 74, reach: 36, droop: 0.34, thick: 8, depth: 2 },
    { anchorX: WIN_W + 2, anchorY: 94, reach: 26, droop: 0.25, thick: 7, depth: 2 },
  ];
  // Soft distant winter treeline silhouette near the bottom of the window.
  for (let lx = 0; lx < WIN_W; lx++) {
    const ridge = 92 + Math.round(Math.sin(lx * 0.16) * 4 + Math.cos(lx * 0.33) * 3);
    for (let ly = ridge; ly < WIN_H; ly++) outdoorPine[ly * WIN_W + lx] = 1;
  }
  for (let b = 0; b < boughProfiles.length; b++) {
    const bp = boughProfiles[b];
    const fromLeft = bp.anchorX < WIN_W / 2;
    for (let step = 0; step <= bp.reach; step++) {
      const lx = Math.round(fromLeft ? bp.anchorX + step : bp.anchorX - step);
      if (lx < 0 || lx >= WIN_W) continue;
      const frac = step / bp.reach;
      const centerY = bp.anchorY + step * bp.droop + Math.sin(frac * Math.PI * 2.5) * 2.2;
      const halfH = Math.max(1.2, bp.thick * (1 - frac * 0.72));
      for (let ly = Math.max(0, Math.floor(centerY - halfH)); ly <= Math.min(WIN_H - 1, Math.ceil(centerY + halfH)); ly++) {
        const jag = (ign(lx * 2 + b * 11, ly * 2) - 0.5) * 2.4;
        if (Math.abs(ly - centerY) <= halfH + jag) {
          outdoorPine[ly * WIN_W + lx] = Math.max(outdoorPine[ly * WIN_W + lx], bp.depth);
        }
      }
    }
  }
  for (let ly = 2; ly < WIN_H - 6; ly++) {
    for (let lx = 0; lx < WIN_W; lx++) {
      const i = ly * WIN_W + lx;
      if (outdoorPine[i] && !outdoorPine[(ly - 1) * WIN_W + lx]) {
        const idx = pineLedges.length;
        pineLedgeLookup[i] = idx;
        pineLedges.push({ lx, ly, frost: holidayRand() < 0.42 ? 0.4 + holidayRand() * 0.35 : 0 });
      }
    }
  }
  // Twinkling warm outdoor fairy lights tucked along the evergreen boughs.
  for (let k = 0; k < 16; k++) {
    const lx = clamp(Math.floor(holidayRand() * WIN_W), 1, WIN_W - 2);
    const ly = clamp(Math.floor(10 + holidayRand() * (WIN_H - 22)), 2, WIN_H - 8);
    if (outdoorPine[ly * WIN_W + lx]) {
      outdoorFairyLights.push({
        lx,
        ly,
        phase: holidayRand() * Math.PI * 2,
        speed: 1.0 + holidayRand() * 1.4,
      });
    }
  }

  // 4. Falling and sticking snow simulation on the 2x2 cell grid inside the window.
  const sillSnow = new Float32Array(WIN_W);
  const mullionSnow = new Float32Array(WIN_W);
  for (let lx = 0; lx < WIN_W; lx++) {
    sillSnow[lx] = 1.6 + Math.sin(lx * 0.2) * 0.5 + holidayRand() * 0.5;
    mullionSnow[lx] = 1.0 + Math.cos(lx * 0.24) * 0.3 + holidayRand() * 0.3;
  }
  const SNOW_COUNT = 56;
  const flakes = Array.from({ length: SNOW_COUNT }, (_, idx) => {
    const layer = idx % 3;
    return {
      x: holidayRand() * WIN_W,
      y: holidayRand() * (WIN_H - 3),
      vy: 6.5 + layer * 4.2 + holidayRand() * 2.5,
      vx: -2.0 + holidayRand() * 1.4,
      phase: holidayRand() * Math.PI * 2,
      layer,
    };
  });
  function addDrift(arr, col, amount, maxHeight) {
    if (col < 0 || col >= WIN_W) return;
    arr[col] = Math.min(maxHeight, arr[col] + amount);
    for (const n of [col - 1, col + 1]) {
      if (n >= 0 && n < WIN_W && arr[col] - arr[n] > 0.9) {
        const spill = (arr[col] - arr[n] - 0.9) * 0.45;
        arr[col] -= spill;
        arr[n] = Math.min(maxHeight, arr[n] + spill);
      }
    }
  }
  function stepSnow(elapsed) {
    const mullionLocalY = WIN.mullionGy - WIN.gy0;
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      const prevY = f.y;
      const sway = Math.sin(time * (0.8 + f.layer * 0.25) + f.phase) * (2.2 + f.layer * 0.8);
      f.x += (f.vx + sway) * elapsed;
      f.y += f.vy * elapsed;
      if (f.x < 0) f.x += WIN_W;
      else if (f.x >= WIN_W) f.x -= WIN_W;
      const col = clamp(Math.floor(f.x), 0, WIN_W - 1);
      const row = clamp(Math.floor(f.y), 0, WIN_H - 1);
      let stuck = false;
      // Distant & mid flakes stick onto the sweeping outdoor pine boughs.
      if (f.layer < 2) {
        const ledgeIdx = pineLedgeLookup[row * WIN_W + col];
        if (ledgeIdx >= 0 && pineLedges[ledgeIdx].frost < 1 && holidayRand() < 0.26) {
          pineLedges[ledgeIdx].frost = Math.min(1, pineLedges[ledgeIdx].frost + 0.34);
          stuck = true;
        }
      }
      // Stick onto the horizontal window muntin bar.
      if (!stuck && f.layer >= 1 && prevY < mullionLocalY && f.y >= mullionLocalY && mullionSnow[col] < 4.5 && holidayRand() < 0.36) {
        addDrift(mullionSnow, col, 0.38, 4.5);
        stuck = true;
      }
      // Stick onto the exterior window sill.
      if (!stuck && f.y >= WIN_H - 1 - sillSnow[col]) {
        addDrift(sillSnow, col, 0.45, 7.5);
        stuck = true;
      }
      if (stuck || f.y >= WIN_H) {
        f.y = holidayRand() * 2;
        f.x = holidayRand() * WIN_W;
      }
    }
  }

  // Full-scale knit stocking on the 2x2 cell grid (~48px tall = ~15 in real scale).
  function drawStocking(gx0, gy0, toeRight) {
    // Folded cream knit cuff (3 cells tall x 9 cells wide).
    for (let dy = 0; dy < 3; dy++) {
      for (let dx = -1; dx <= 7; dx++) {
        litCell(gx0 + dx, gy0 + dy, RAMP.cream, (dx + dy) % 2 === 0 ? 0.92 : 0.72);
      }
    }
    // Knit leg with muted crimson & cream Nordic pattern (14 cells tall).
    for (let dy = 3; dy < 17; dy++) {
      for (let dx = 0; dx <= 6; dx++) {
        const shade = dx === 0 ? 0.56 : dx === 6 ? 0.42 : 0.84;
        const stripe = dy === 7 || dy === 13;
        const nordic = dy === 10 && dx % 2 === 1;
        litCell(gx0 + dx, gy0 + dy, stripe || nordic ? RAMP.cream : RAMP.red, shade);
      }
    }
    // Foot with cream heel & toe cap (5 cells tall).
    const fy = gy0 + 17;
    const startX = toeRight ? 0 : -4;
    const endX = toeRight ? 10 : 6;
    for (let dy = 0; dy < 5; dy++) {
      for (let dx = startX; dx <= endX; dx++) {
        if ((dy === 0 || dy === 4) && (dx === startX || dx === endX)) continue;
        if (dy === 0 && ((toeRight && dx > 7) || (!toeRight && dx < -1))) continue;
        const heel = (toeRight && dx <= 1 && dy >= 1 && dy <= 3) || (!toeRight && dx >= 5 && dy >= 1 && dy <= 3);
        const toe = (toeRight && dx >= 8) || (!toeRight && dx <= -2);
        const shade = dy === 4 ? 0.45 : dy === 0 ? 0.9 : 0.8;
        litCell(gx0 + dx, fy + dy, heel || toe ? RAMP.cream : RAMP.red, shade);
      }
    }
  }

  function drawWindow(nowTime) {
    const mullionLocalX = WIN.mullionGx - WIN.gx0;
    const mullionLocalY = WIN.mullionGy - WIN.gy0;

    // 1. Dithered winter twilight sky and sweeping close-up pine boughs.
    for (let ly = 0; ly < WIN_H; ly++) {
      for (let lx = 0; lx < WIN_W; lx++) {
        const i = ly * WIN_W + lx;
        const p = outdoorPine[i];
        const c = p ? OUTDOOR_PINE[p === 2 ? (ign(lx, ly) > 0.55 ? 2 : 1) : 0] : SKY_RAMP[outdoorSkyIdx[i]];
        cellRgb(WIN.gx0 + lx, WIN.gy0 + ly, c[0], c[1], c[2]);
      }
    }

    // 2. Sticking snow frosting along the upper edges of the outdoor pine boughs.
    for (let k = 0; k < pineLedges.length; k++) {
      const ledge = pineLedges[k];
      if (ledge.frost <= 0.14) continue;
      const c = ledge.frost > 0.72 ? SNOW_TONES[2] : ledge.frost > 0.38 ? SNOW_TONES[1] : SNOW_TONES[0];
      cellRgb(WIN.gx0 + ledge.lx, WIN.gy0 + ledge.ly, c[0], c[1], c[2]);
      if (ledge.frost > 0.75 && ledge.ly + 1 < WIN_H) {
        cellRgb(WIN.gx0 + ledge.lx, WIN.gy0 + ledge.ly + 1, SNOW_TONES[0][0], SNOW_TONES[0][1], SNOW_TONES[0][2]);
      }
    }

    // 3. Warm outdoor fairy lights on the pines (crisp 2x2 cells from FIRE_COLORS, matching the hearth).
    for (let k = 0; k < outdoorFairyLights.length; k++) {
      const bulb = outdoorFairyLights[k];
      const pulse = 0.5 + 0.5 * Math.sin(nowTime * bulb.speed + bulb.phase);
      const hex = FIRE_COLORS[pulse > 0.72 ? 8 : pulse > 0.38 ? 6 : 5];
      cellHex(WIN.gx0 + bulb.lx, WIN.gy0 + bulb.ly, hex);
    }

    // 4. Falling 2x2 snowflakes behind the wooden mullions.
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      const lx = Math.floor(f.x);
      const ly = Math.floor(f.y);
      if (lx < 0 || lx >= WIN_W || ly < 0 || ly >= WIN_H) continue;
      const c = SNOW_TONES[f.layer];
      cellRgb(WIN.gx0 + lx, WIN.gy0 + ly, c[0], c[1], c[2]);
    }

    // 5. Sticking snowdrift accumulating along the exterior window sill.
    for (let lx = 0; lx < WIN_W; lx++) {
      const hSill = Math.round(sillSnow[lx]);
      for (let dy = 0; dy < hSill; dy++) {
        const ly = WIN_H - 1 - dy;
        const c = dy >= hSill - 1 ? SNOW_TONES[2] : dy === hSill - 2 ? SNOW_TONES[1] : SNOW_TONES[0];
        cellRgb(WIN.gx0 + lx, WIN.gy0 + ly, c[0], c[1], c[2]);
      }
    }

    // 6. Chunky interior wooden window mullions (4 cells = 8px thick, true architectural scale).
    for (let ly = 0; ly < WIN_H; ly++) {
      for (let dx = 0; dx < 4; dx++) {
        const tone = dx === 0 ? 0.92 : dx === 3 ? 0.35 : 0.68;
        litCell(WIN.gx0 + mullionLocalX + dx, WIN.gy0 + ly, RAMP.wood, tone);
      }
    }
    for (let lx = 0; lx < WIN_W; lx++) {
      for (let dy = 0; dy < 4; dy++) {
        const tone = dy === 0 ? 0.92 : dy === 3 ? 0.32 : 0.66;
        litCell(WIN.gx0 + lx, WIN.gy0 + mullionLocalY + dy, RAMP.wood, tone);
      }
      // Snow stuck along the outside of the horizontal mullion bar.
      if (lx < mullionLocalX || lx >= mullionLocalX + 4) {
        const hMul = Math.round(mullionSnow[lx]);
        for (let dy = 1; dy <= hMul; dy++) {
          const c = dy === hMul ? SNOW_TONES[2] : SNOW_TONES[1];
          cellRgb(WIN.gx0 + lx, WIN.gy0 + mullionLocalY - dy, c[0], c[1], c[2]);
        }
      }
    }
  }

  function drawHolidayRoom(nowTime) {
    // 1. Full-scale Christmas tree on the left (trunk, velvet skirt, lush 2x2 evergreen boughs, ornaments, lights).
    for (let gy = 121; gy <= 129; gy++) {
      for (let gx = TREE_GCX - 3; gx <= TREE_GCX + 3; gx++) litCell(gx, gy, RAMP.wood, gx <= TREE_GCX - 1 ? 0.72 : 0.44);
    }
    for (let gy = 128; gy <= 133; gy++) {
      for (let gx = 0; gx <= 33; gx++) litCell(gx, gy, RAMP.red, gy === 128 ? 0.76 : 0.52);
    }
    for (let i = 0; i < treeCells.length; i += 3) {
      litCell(treeCells[i], treeCells[i + 1], RAMP.pine, treeCells[i + 2]);
    }
    // Chunky 2x2-cell ornaments matching the scale of the hearth props.
    for (let i = 0; i < treeOrnaments.length; i++) {
      const o = treeOrnaments[i];
      litCell(o.gx, o.gy, o.ramp, 0.96);
      litCell(o.gx + 1, o.gy, o.ramp, 0.72);
      litCell(o.gx, o.gy + 1, o.ramp, 0.64);
      litCell(o.gx + 1, o.gy + 1, o.ramp, 0.4);
    }
    // Warm twinkling fairy lights (using the fireplace's own FIRE_COLORS — no smooth radial halos).
    for (let i = 0; i < treeLights.length; i++) {
      const l = treeLights[i];
      const pulse = 0.5 + 0.5 * Math.sin(nowTime * l.speed + l.phase);
      const idx = clamp(l.warm + (pulse > 0.72 ? 1 : pulse < 0.25 ? -1 : 0), 5, 9);
      cellHex(l.gx, l.gy, FIRE_COLORS[idx]);
    }
    // Chunky pixel star topper near the top edge of the tree.
    const starBright = Math.sin(nowTime * 2.4) > 0.3 ? 9 : 8;
    for (const [dx, dy, cIdx] of [
      [0, -3, 7],
      [0, -2, 8],
      [-2, -1, 7],
      [-1, -1, 8],
      [0, -1, starBright],
      [1, -1, 8],
      [2, -1, 7],
      [-1, 0, 8],
      [0, 0, starBright],
      [1, 0, 8],
      [-1, 1, 7],
      [1, 1, 7],
    ]) {
      cellHex(TREE_GCX + dx, 6 + dy, FIRE_COLORS[cIdx]);
    }

    // Two full-scale wrapped holiday presents beneath the tree (30-32px wide, matching the logs & basket).
    const gifts = [
      { gx: 0, gy: 117, gw: 16, gh: 16, box: RAMP.red, rib: RAMP.gold },
      { gx: 17, gy: 120, gw: 15, gh: 13, box: RAMP.slate, rib: RAMP.cream },
    ];
    for (const gift of gifts) {
      const midX = gift.gx + (gift.gw >> 1);
      const midY = gift.gy + (gift.gh >> 1);
      for (let dy = 0; dy < gift.gh; dy++) {
        for (let dx = 0; dx < gift.gw; dx++) {
          const isRibbon = gift.gx + dx === midX || gift.gy + dy === midY;
          const shade = dx >= gift.gw - 2 ? 0.42 : dy <= 1 ? 0.92 : 0.72;
          litCell(gift.gx + dx, gift.gy + dy, isRibbon ? gift.rib : gift.box, shade);
        }
      }
      for (const [bx, by] of [
        [-2, -1],
        [-1, -1],
        [0, -1],
        [1, -1],
        [2, -1],
        [-1, -2],
        [1, -2],
      ]) {
        litCell(midX + bx, gift.gy + by, gift.rib, 0.88);
      }
    }

    // 2. Full-scale evergreen holiday wreath above the mantel (centered between candle and books).
    for (let i = 0; i < wreathCells.length; i += 3) {
      litCell(wreathCells[i], wreathCells[i + 1], RAMP.pine, wreathCells[i + 2]);
    }
    for (let i = 0; i < wreathLights.length; i++) {
      const l = wreathLights[i];
      const pulse = 0.5 + 0.5 * Math.sin(nowTime * l.speed + l.phase);
      cellHex(l.gx, l.gy, FIRE_COLORS[pulse > 0.68 ? 9 : 7]);
    }
    // Red ribbon bow at the bottom of the wreath.
    for (const [dx, dy, tone] of [
      [-3, 10, 0.82],
      [-2, 10, 0.9],
      [-2, 11, 0.74],
      [-1, 11, 0.86],
      [0, 11, 0.95],
      [1, 11, 0.86],
      [2, 11, 0.74],
      [2, 10, 0.9],
      [3, 10, 0.82],
      [-2, 12, 0.72],
      [-3, 13, 0.64],
      [-3, 14, 0.58],
      [-4, 15, 0.52],
      [2, 12, 0.72],
      [3, 13, 0.64],
      [3, 14, 0.58],
      [4, 15, 0.52],
    ]) {
      litCell(WREATH_GCX + dx, WREATH_GCY + dy, RAMP.red, tone);
    }

    // 3. Chunky 2x2 evergreen mantel garland along the mantel front (leaving shelf top clear).
    for (let gx = 50; gx <= 190; gx++) {
      const swag = Math.sin(((gx - 50) / 140) * Math.PI * 5);
      const topGy = 41 + Math.round(Math.abs(swag) * 1.4);
      const thick = 3 + Math.round((1 - Math.abs(swag)) * 1.4);
      for (let dy = 0; dy < thick; dy++) {
        const tone = dy === 0 ? 0.82 : dy === thick - 1 ? 0.34 : 0.6;
        litCell(gx, topGy + dy, RAMP.pine, tone);
      }
    }
    for (let gx = 56; gx <= 184; gx += 12) {
      const gy = 43 + Math.round(Math.abs(Math.sin(((gx - 50) / 140) * Math.PI * 5)) * 1.2);
      const pulse = 0.5 + 0.5 * Math.sin(nowTime * 2.0 + gx * 0.25);
      cellHex(gx, gy, FIRE_COLORS[pulse > 0.65 ? 9 : 7]);
      litCell(gx + 5, gy, RAMP.red, 0.85);
    }

    // 4. Three matching full-scale knit stockings hanging from the mantel piers (completely clear of the arch).
    drawStocking(64, 46, true);
    drawStocking(163, 46, false);
    drawStocking(175, 46, false);

    // 5. Full-scale woven hearth rug on the 2x2 cell grid (drawn before layers.floor so embers/char appear on top).
    const rGx0 = (RUG.col0 * BOARDS.width) >> 1;
    const rGx1 = ((RUG.col1 + 1) * BOARDS.width) >> 1;
    const rGy0 = (BOARDS.top + RUG.row0 * BOARDS.height) >> 1;
    const rGy1 = (BOARDS.top + (RUG.row1 + 1) * BOARDS.height) >> 1;
    const rMidX = (rGx0 + rGx1 - 1) / 2;
    const rMidY = (rGy0 + rGy1 - 1) / 2;
    const centers = [-30, -15, 0, 15, 30];
    for (let gy = rGy0; gy < rGy1; gy++) {
      // Woven cream fringe along the left and right edges.
      if ((gy - rGy0) % 2 === 0) {
        litCell(rGx0 - 2, gy, RAMP.cream, 0.72);
        litCell(rGx0 - 1, gy, RAMP.cream, 0.82);
        litCell(rGx1, gy, RAMP.cream, 0.82);
        litCell(rGx1 + 1, gy, RAMP.cream, 0.72);
      }
      for (let gx = rGx0; gx < rGx1; gx++) {
        const edgeX = Math.min(gx - rGx0, rGx1 - 1 - gx);
        const edgeY = Math.min(gy - rGy0, rGy1 - 1 - gy);
        const edge = Math.min(edgeX, edgeY);
        if (edge === 0) {
          litCell(gx, gy, RAMP.red, 0.46);
        } else if (edge === 1) {
          litCell(gx, gy, RAMP.gold, 0.82);
        } else if (edge === 2) {
          litCell(gx, gy, RAMP.red, 0.38);
        } else if (edge === 3) {
          litCell(gx, gy, (gx + gy) % 2 === 0 ? RAMP.cream : RAMP.gold, 0.68);
        } else {
          // Five symmetrically centered kilim diamond medallions across the hearth rug.
          const relX = gx - rMidX;
          let dx = 99;
          for (const c of centers) {
            const dist = Math.abs(relX - c);
            if (dist < dx) dx = dist;
          }
          const dy = Math.abs(gy - rMidY);
          const d = dx + dy * 1.35;
          if (d < 2.2) litCell(gx, gy, RAMP.cream, 0.88);
          else if (d < 4.4) litCell(gx, gy, RAMP.gold, 0.82);
          else if (d < 5.8) litCell(gx, gy, RAMP.pine, 0.56);
          else litCell(gx, gy, RAMP.red, (gx + gy) % 3 === 0 ? 0.66 : 0.54);
        }
      }
    }

    // 6. Full-scale tall winter window with close-up snowy evergreen boughs and falling/sticking snow.
    drawWindow(nowTime);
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

  // Shape-hugging 2x2-cell silhouette outline for interactive stations (matches pixel-fire's native log outlines).
  function outlineStation(kind) {
    let gx0, gy0, gx1, gy1, inside;
    if (kind === "matches") {
      gx0 = 85;
      gy0 = 35;
      gx1 = 94;
      gy1 = 40;
      inside = (gx, gy) => (gx >= 85 && gx <= 93 && gy >= 36 && gy <= 39) || (gx >= 90 && gx <= 92 && gy === 35);
    } else if (kind === "mug") {
      if (holdingMug) return;
      gx0 = 187;
      gy0 = 124;
      gx1 = 198;
      gy1 = 134;
      inside = (gx, gy) =>
        (gx >= 189 && gx <= 195 && gy >= 125 && gy <= 131) ||
        (gx >= 187 && gx <= 197 && gy === 132) ||
        (gx >= 196 && gx <= 197 && gy >= 126 && gy <= 130);
    } else if (kind === "paper") {
      gx0 = 204;
      gy0 = 139;
      gx1 = 226;
      gy1 = 148;
      inside = (gx, gy) => gx >= 205 && gx <= 224 && gy >= 140 && gy <= 146;
    } else if (kind === "stick") {
      gx0 = 34;
      gy0 = 104;
      gx1 = 55;
      gy1 = 133;
      inside = (gx, gy) => {
        if (gy >= 120 && gy <= 132) {
          const t = (gy - 120) / 12;
          return gx >= 35 + t * 3 && gx <= 54 - t * 3;
        }
        if (gy >= 105 && gy < 120) {
          return (gy >= 107 && gx >= 35 && gx <= 40) || (gy >= 105 && gx >= 41 && gx <= 46) || (gy >= 109 && gx >= 46 && gx <= 51);
        }
        return false;
      };
    } else return;
    for (let gy = gy0 - 1; gy <= gy1 + 1; gy++) {
      for (let gx = gx0 - 1; gx <= gx1 + 1; gx++) {
        if (inside(gx, gy)) continue;
        if (inside(gx - 1, gy) || inside(gx + 1, gy) || inside(gx, gy - 1) || inside(gx, gy + 1)) {
          cellHex(gx, gy, HIGHLIGHT);
        }
      }
    }
  }

  let layers = null;
  function draw(nowTime) {
    const spotLogId = spotlight === "logs" ? fire.items().find((item) => item.kind === "log" && !item.inHearth)?.id ?? 0 : 0;
    const highlightId = hovered?.type === "item" ? hovered.id : spotLogId;
    layers = fire.render(highlightId, fire.blend());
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
    // Hovered or spotlighted stations show a crisp 2x2-cell silhouette outline matching hovered wood.
    const activeStation =
      hovered?.type === "supply"
        ? hovered.kind
        : hovered?.type === "matches"
          ? "matches"
          : hovered?.type === "mug"
            ? "mug"
            : spotlight && spotlight !== "logs"
              ? spotlight
              : null;
    if (activeStation) outlineStation(activeStation);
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
