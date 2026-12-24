import { ign, luminance, paletteIndex } from "../ditherer/texture.mjs";
import { ACHIEVEMENTS, createAchievements } from "./achievements.mjs";
import { lightAt } from "./light.mjs";
import { createHearthSound, getCassettesForHoliday } from "./sound.mjs";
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
const deckReadout = document.getElementById("hearth-deck");
const ejectButton = document.getElementById("hearth-eject");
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
    pumpkin: [
      [74, 32, 14],
      [112, 50, 18],
      [152, 70, 24],
      [190, 96, 34],
      [222, 126, 48],
    ],
    plum: [
      [34, 22, 46],
      [52, 34, 70],
      [74, 48, 98],
      [100, 66, 128],
      [130, 90, 158],
    ],
    rose: [
      [78, 30, 42],
      [114, 44, 62],
      [150, 64, 84],
      [186, 90, 110],
      [222, 126, 142],
    ],
    navy: [
      [22, 32, 58],
      [34, 48, 86],
      [48, 68, 118],
      [68, 94, 152],
      [94, 124, 184],
    ],
    mahogany: [
      [34, 20, 15],
      [56, 32, 22],
      [82, 47, 31],
      [112, 65, 42],
      [144, 86, 54],
    ],
    brass: [
      [74, 58, 30],
      [108, 86, 44],
      [146, 118, 62],
      [184, 152, 86],
      [222, 190, 120],
    ],
  };
  // Holiday exterior night skies (all muted nocturnal palettes so they sit naturally beside warm firelight).
  const SKY_RAMPS = {
    dec: [
      [18, 25, 38],
      [25, 36, 54],
      [34, 49, 73],
      [45, 65, 94],
      [58, 82, 114],
    ],
    oct: [
      [20, 16, 34],
      [31, 23, 50],
      [44, 32, 68],
      [58, 42, 86],
      [76, 54, 106],
    ],
    feb: [
      [26, 19, 38],
      [40, 28, 56],
      [56, 38, 74],
      [76, 50, 92],
      [98, 66, 112],
    ],
    jul: [
      [13, 20, 40],
      [19, 30, 58],
      [27, 42, 78],
      [36, 56, 98],
      [48, 72, 118],
    ],
  };
  const OUTDOOR_FOLIAGE = {
    dec: [
      [16, 26, 33],
      [23, 37, 45],
      [31, 49, 58],
    ],
    oct: [
      [22, 18, 26],
      [36, 24, 30],
      [54, 34, 30],
    ],
    feb: [
      [24, 22, 34],
      [38, 30, 48],
      [54, 40, 62],
    ],
    jul: [
      [15, 29, 24],
      [22, 42, 33],
      [32, 58, 44],
    ],
  };
  const SNOW_TONES = [
    [136, 156, 178],
    [182, 199, 216],
    [224, 233, 240],
  ];
  const HOLIDAYS = [
    { id: "dec", month: "DEC", day: "25", name: "Christmas", header: "red", rug: ["red", "gold", "cream", "pine"] },
    { id: "oct", month: "OCT", day: "31", name: "Halloween", header: "pumpkin", rug: ["plum", "pumpkin", "gold", "wood"] },
    { id: "feb", month: "FEB", day: "14", name: "Valentine's Day", header: "rose", rug: ["rose", "gold", "cream", "red"] },
    { id: "jul", month: "JUL", day: "04", name: "4th of July", header: "navy", rug: ["navy", "red", "cream", "gold"] },
  ];
  const initialHolidayParam = (query.get("holiday") || "").toLowerCase();
  let holidayIndex = Math.max(
    0,
    HOLIDAYS.findIndex((entry) => entry.id === initialHolidayParam)
  );
  const currentHoliday = () => HOLIDAYS[holidayIndex];
  const GAIN = 2.35;
  // Matches live in a box on the mantel. The mug of water sits on the floor to the right.
  const MATCHBOX = { x: 171, y: 71, width: 16, height: 8 };
  const MUG = { x: 374, y: 249, width: 22, height: 17 };
  const LOG_PILE = { x: 14, y: 268, width: 88, height: 26 };
  // Wall-mounted tear-off holiday calendar between the left corner tree and the chimney breast.
  const CALENDAR = { x: 66, y: 26, width: 32, height: 44 };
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
    ctx.fillStyle = gray(24);
    ctx.fill();
    ctx.save();
    arch();
    ctx.clip();
    // Soot-darkened firebrick: deepest charcoal up the center chimney plume so real flames pop with rich contrast.
    for (let row = 0; row < 9; row++) {
      const by = 112 + row * 17;
      for (let col = 0; col < 6; col++) {
        const bx = 140 + col * 36 + (row % 2) * 18;
        const dx = (bx + 16 - 240) / 86;
        const up = clamp((245 - by) / 140, 0, 1);
        const soot = clamp(Math.exp(-dx * dx * 2.2) * (0.42 + 0.45 * up) + up * 0.22, 0, 0.82);
        const tone = Math.round((86 + ign(col, row) * 24) * (1 - soot * 0.64));
        rect(bx, by, 33, 14, tone);
      }
    }
    rect(158, 244, 164, 7, 38);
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
  function blendPixel(x, y, r, g, b, alpha) {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const o = (y * W + x) * 4;
    const inv = 1 - alpha;
    data[o] = Math.round(data[o] * inv + r * alpha);
    data[o + 1] = Math.round(data[o + 1] * inv + g * alpha);
    data[o + 2] = Math.round(data[o + 2] * inv + b * alpha);
  }
  function addGlowPixel(x, y, r, g, b) {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const o = (y * W + x) * 4;
    data[o] = Math.min(255, data[o] + r);
    data[o + 1] = Math.min(255, data[o + 1] + g);
    data[o + 2] = Math.min(255, data[o + 2] + b);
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
  const flamePresence = new Uint8Array(CW * CH);
  function drawSmoke(list) {
    if (!list || !list.length) return;
    for (let n = 0; n < list.length; n += 3) {
      const gx = list[n];
      const gy = list[n + 1];
      if (gx < 0 || gy < 0 || gx >= CW || gy >= CH || !opening[gy * CW + gx]) continue;
      const alpha = clamp(list[n + 2] * 0.34, 0, 0.34);
      const x = gx * 2;
      const y = gy * 2;
      blendPixel(x, y, 24, 20, 18, alpha);
      blendPixel(x + 1, y, 24, 20, 18, alpha * 0.85);
      blendPixel(x, y + 1, 24, 20, 18, alpha * 0.85);
      blendPixel(x + 1, y + 1, 24, 20, 18, alpha);
    }
  }
  function drawBluePyrolysis(list) {
    if (!list || !list.length) return;
    for (let n = 0; n < list.length; n += 3) {
      const gx = list[n];
      const gy = list[n + 1];
      if (gx < 0 || gy < 0 || gx >= CW || gy >= CH || !opening[gy * CW + gx]) continue;
      const alpha = clamp(0.18 + list[n + 2] * 0.24, 0.16, 0.42);
      const x = gx * 2;
      const y = gy * 2;
      blendPixel(x, y + 1, 98, 146, 232, alpha);
      blendPixel(x + 1, y + 1, 98, 146, 232, alpha);
    }
  }
  function drawFlames(list, clip) {
    if (!list || !list.length) return;
    flamePresence.fill(0);
    for (let n = 0; n < list.length; n += 3) {
      const gx = list[n];
      const gy = list[n + 1];
      if (gx < 0 || gy < 0 || gx >= CW || gy >= CH || (clip && !opening[gy * CW + gx])) continue;
      flamePresence[gy * CW + gx] = 1;
    }
    // Pass 1: warm optical halation cast onto adjacent firebox brick, smoke, and grate bars.
    if (clip) {
      for (let n = 0; n < list.length; n += 3) {
        const gx = list[n];
        const gy = list[n + 1];
        if (gx < 0 || gy < 0 || gx >= CW || gy >= CH || !opening[gy * CW + gx]) continue;
        const [r, g] = parse(list[n + 2]);
        if (g < 120) continue;
        const strength = g > 215 ? 1 : g > 165 ? 0.65 : 0.35;
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const d2 = dx * dx + dy * dy;
            if (d2 === 0 || d2 > 5) continue;
            const nx = gx + dx;
            const ny = gy + dy;
            if (nx < 0 || ny < 0 || nx >= CW || ny >= CH || !opening[ny * CW + nx] || flamePresence[ny * CW + nx]) continue;
            const fall = (strength * 0.42) / d2;
            const ar = Math.round(r * fall * 0.55);
            const ag = Math.round(g * fall * 0.36);
            const ab = Math.round(g * fall * 0.08);
            const px = nx * 2;
            const py = ny * 2;
            addGlowPixel(px, py, ar, ag, ab);
            addGlowPixel(px + 1, py, ar, ag, ab);
            addGlowPixel(px, py + 1, ar, ag, ab);
            addGlowPixel(px + 1, py + 1, ar, ag, ab);
          }
        }
      }
    }
    // Pass 2: paint flame cells with silky edge blending on cool outer crimson tips and tapered single-cell peaks.
    for (let n = 0; n < list.length; n += 3) {
      const gx = list[n];
      const gy = list[n + 1];
      if (gx < 0 || gy < 0 || gx >= CW || gy >= CH || (clip && !opening[gy * CW + gx])) continue;
      const hex = list[n + 2];
      const [r, g, b] = parse(hex);
      const x = gx * 2;
      const y = gy * 2;
      const alpha = hex === FIRE_COLORS[1] ? 0.64 : hex === FIRE_COLORS[2] ? 0.84 : 1;
      const hasUp = gy > 0 && flamePresence[(gy - 1) * CW + gx];
      const hasLeft = gx > 0 && flamePresence[gy * CW + gx - 1];
      const hasRight = gx < CW - 1 && flamePresence[gy * CW + gx + 1];
      const isPeak = !hasUp && !hasLeft && !hasRight;
      if (alpha >= 1 && !isPeak) {
        cellRgb(gx, gy, r, g, b);
      } else {
        const topLeftA = isPeak ? alpha * 0.35 : !hasUp && !hasLeft ? alpha * 0.65 : alpha;
        const topRightA = isPeak ? alpha * 0.45 : !hasUp && !hasRight ? alpha * 0.65 : alpha;
        blendPixel(x, y, r, g, b, topLeftA);
        blendPixel(x + 1, y, r, g, b, topRightA);
        blendPixel(x, y + 1, r, g, b, alpha);
        blendPixel(x + 1, y + 1, r, g, b, alpha);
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
      outdoorSkyIdx[ly * WIN_W + lx] = paletteIndex(t * 0.86, SKY_RAMPS.dec.length, ign(lx, ly));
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

  // Additional holiday window weather particles (separate PRNG stream so December snow stays deterministic).
  const weatherRand = generator(20260704);
  const octLeaves = Array.from({ length: 24 }, (_, idx) => ({
    x: weatherRand() * WIN_W,
    y: weatherRand() * WIN_H,
    vx: -5.5 - weatherRand() * 3.5,
    vy: 5.5 + weatherRand() * 4.5,
    phase: weatherRand() * Math.PI * 2,
    color: idx % 3 === 0 ? "#d96a26" : idx % 3 === 1 ? "#e69a34" : "#9c3b1e",
  }));
  const febPetals = Array.from({ length: 28 }, (_, idx) => ({
    x: weatherRand() * WIN_W,
    y: weatherRand() * WIN_H,
    vx: -2.2 + weatherRand() * 1.4,
    vy: 3.4 + weatherRand() * 2.8,
    phase: weatherRand() * Math.PI * 2,
    color: idx % 3 === 0 ? "#f29ab0" : idx % 3 === 1 ? "#d95b78" : "#fae0e6",
  }));
  const julFireflies = Array.from({ length: 16 }, () => ({
    x: 4 + weatherRand() * (WIN_W - 8),
    y: 16 + weatherRand() * (WIN_H - 28),
    phase: weatherRand() * Math.PI * 2,
    speed: 1.4 + weatherRand() * 1.8,
  }));
  const julStars = Array.from({ length: 22 }, () => ({
    lx: Math.floor(weatherRand() * WIN_W),
    ly: Math.floor(weatherRand() * (WIN_H - 26)),
    phase: weatherRand() * Math.PI * 2,
  }));
  const FIREWORK_PALETTES = [
    ["#ff5544", "#ffaa77", "#fff4d6"],
    ["#7ec4ff", "#c4e4ff", "#ffffff"],
    ["#ffd24d", "#ff9e38", "#fffbe0"],
  ];
  const julFireworks = [
    { x: 16, y: 26, age: 0.4, life: 2.1, pal: 0 },
    { x: 38, y: 18, age: 1.3, life: 2.3, pal: 1 },
  ];
  function stepHolidayWeather(elapsed) {
    const hol = currentHoliday().id;
    if (hol === "dec") {
      stepSnow(elapsed);
      return;
    }
    if (hol === "oct") {
      for (const leaf of octLeaves) {
        leaf.x += (leaf.vx + Math.sin(time * 2.4 + leaf.phase) * 4.5) * elapsed;
        leaf.y += leaf.vy * elapsed;
        if (leaf.x < 0) leaf.x += WIN_W;
        if (leaf.y >= WIN_H) {
          leaf.y = 0;
          leaf.x = holidayRand() * WIN_W;
        }
      }
      return;
    }
    if (hol === "feb") {
      for (const p of febPetals) {
        p.x += (p.vx + Math.sin(time * 1.8 + p.phase) * 2.8) * elapsed;
        p.y += p.vy * elapsed;
        if (p.x < 0) p.x += WIN_W;
        else if (p.x >= WIN_W) p.x -= WIN_W;
        if (p.y >= WIN_H) {
          p.y = 0;
          p.x = holidayRand() * WIN_W;
        }
      }
      return;
    }
    // 4th of July: drifting fireflies + repeating fireworks bursts.
    for (const ff of julFireflies) {
      ff.x = clamp(ff.x + Math.cos(time * ff.speed + ff.phase) * 3.5 * elapsed, 2, WIN_W - 3);
      ff.y = clamp(ff.y + Math.sin(time * (ff.speed * 0.8) + ff.phase) * 2.8 * elapsed, 10, WIN_H - 12);
    }
    for (const fw of julFireworks) {
      fw.age += elapsed;
      if (fw.age >= fw.life) {
        fw.age = 0;
        fw.x = 8 + Math.floor(holidayRand() * (WIN_W - 16));
        fw.y = 10 + Math.floor(holidayRand() * 34);
        fw.life = 1.9 + holidayRand() * 0.9;
        fw.pal = (fw.pal + 1) % FIREWORK_PALETTES.length;
      }
    }
  }

  // Crisp 3x5 pixel bitmap glyphs for the interactive wall calendar (DEC 25, OCT 31, FEB 14, JUL 04).
  const PIXEL_FONT = {
    0: ["111", "101", "101", "101", "111"],
    1: ["010", "110", "010", "010", "111"],
    2: ["111", "001", "111", "100", "111"],
    3: ["111", "001", "111", "001", "111"],
    4: ["101", "101", "111", "001", "001"],
    5: ["111", "100", "111", "001", "111"],
    B: ["110", "101", "110", "101", "110"],
    C: ["111", "100", "100", "100", "111"],
    D: ["110", "101", "101", "101", "110"],
    E: ["111", "100", "110", "100", "111"],
    F: ["111", "100", "110", "100", "100"],
    J: ["001", "001", "001", "101", "111"],
    L: ["100", "100", "100", "100", "111"],
    O: ["111", "101", "101", "101", "111"],
    T: ["111", "010", "010", "010", "010"],
    U: ["101", "101", "101", "101", "111"],
  };
  function drawPixelText(str, x0, y0, scale, hex) {
    let cursor = x0;
    for (const ch of str) {
      const glyph = PIXEL_FONT[ch];
      if (!glyph) {
        cursor += scale * 3;
        continue;
      }
      for (let r = 0; r < glyph.length; r++) {
        for (let c = 0; c < glyph[r].length; c++) {
          if (glyph[r][c] !== "1") continue;
          for (let sy = 0; sy < scale; sy++) {
            for (let sx = 0; sx < scale; sx++) pixel(cursor + c * scale + sx, y0 + r * scale + sy, hex);
          }
        }
      }
      cursor += (glyph[0].length + 1) * scale;
    }
  }

  function drawCalendar() {
    const hol = currentHoliday();
    const gx0 = CALENDAR.x >> 1;
    const gy0 = CALENDAR.y >> 1;
    const gw = CALENDAR.width >> 1;
    const gh = CALENDAR.height >> 1;
    const midGx = gx0 + (gw >> 1);
    // Brass tack and hanging wire.
    litCell(midGx, gy0 - 2, RAMP.brass, 0.92);
    for (let k = 1; k <= 3; k++) {
      pixel(midGx * 2 - k * 2, (gy0 - 1) * 2 + k, "#7d6a4c");
      pixel(midGx * 2 + 1 + k * 2, (gy0 - 1) * 2 + k, "#7d6a4c");
    }
    // Soft wall drop shadow along right and bottom edges.
    for (let gy = gy0 + 1; gy <= gy0 + gh; gy++) {
      blendPixel((gx0 + gw) * 2, gy * 2, 16, 12, 10, 0.45);
      blendPixel((gx0 + gw) * 2 + 1, gy * 2, 16, 12, 10, 0.35);
      blendPixel((gx0 + gw) * 2, gy * 2 + 1, 16, 12, 10, 0.45);
      blendPixel((gx0 + gw) * 2 + 1, gy * 2 + 1, 16, 12, 10, 0.35);
    }
    for (let gx = gx0 + 1; gx <= gx0 + gw; gx++) {
      blendPixel(gx * 2, (gy0 + gh) * 2, 16, 12, 10, 0.45);
      blendPixel(gx * 2 + 1, (gy0 + gh) * 2, 16, 12, 10, 0.45);
    }
    // Colored holiday header band (top 6 cells) + cream tear-off paper pad below.
    const headerRamp = RAMP[hol.header];
    for (let dy = 0; dy < gh; dy++) {
      for (let dx = 0; dx < gw; dx++) {
        if (dy < 6) {
          const shade = dy === 0 ? 0.92 : dy === 5 ? 0.45 : dx === 0 ? 0.84 : dx === gw - 1 ? 0.56 : 0.78;
          litCell(gx0 + dx, gy0 + dy, headerRamp, shade);
        } else {
          // Curled bottom-right page corner for tear-off feel.
          const isCurl = dx >= gw - 3 && dy >= gh - 3 && dx - (gw - 3) + (dy - (gh - 3)) >= 3;
          const isFold = dx >= gw - 3 && dy >= gh - 3 && dx - (gw - 3) + (dy - (gh - 3)) === 2;
          if (isCurl) litCell(gx0 + dx, gy0 + dy, RAMP.wood, 0.45);
          else if (isFold) litCell(gx0 + dx, gy0 + dy, RAMP.cream, 0.48);
          else {
            const shade = dx === 0 || dy === 6 ? 0.94 : dx === gw - 1 || dy === gh - 1 ? 0.68 : 0.86;
            litCell(gx0 + dx, gy0 + dy, RAMP.cream, shade);
          }
        }
      }
    }
    // Tiny metal spiral rings along the top seam.
    for (const rx of [gx0 + 3, gx0 + gw - 4]) {
      litCell(rx, gy0, RAMP.brass, 0.95);
    }
    // Month text in header + large date on paper pad.
    drawPixelText(hol.month, CALENDAR.x + 10, CALENDAR.y + 4, 1, "#f7efe0");
    const ink = hol.id === "oct" ? "#5b2412" : hol.id === "feb" ? "#8c243c" : hol.id === "jul" ? "#1e3468" : "#78241d";
    drawPixelText(hol.day, CALENDAR.x + 9, CALENDAR.y + 18, 2, ink);
    // Tiny holiday emblem below the date.
    const ex = CALENDAR.x + 16;
    const ey = CALENDAR.y + 34;
    if (hol.id === "dec") {
      // Tiny pine tree emblem
      for (let r = 0; r < 4; r++) for (let dx = -r; dx <= r; dx++) pixel(ex + dx, ey + r - 1, "#2f5d34");
      pixel(ex, ey + 3, "#5a3c24");
    } else if (hol.id === "oct") {
      // Tiny pumpkin emblem
      for (let dy = 0; dy < 4; dy++) for (let dx = -3; dx <= 3; dx++) if (Math.abs(dx) + Math.abs(dy - 1.5) < 4.2) pixel(ex + dx, ey + dy, "#d4651c");
      pixel(ex, ey - 1, "#3b5e2b");
    } else if (hol.id === "feb") {
      // Tiny heart emblem
      for (const [dx, dy] of [
        [-2, 0],
        [-1, 0],
        [1, 0],
        [2, 0],
        [-2, 1],
        [-1, 1],
        [0, 1],
        [1, 1],
        [2, 1],
        [-1, 2],
        [0, 2],
        [1, 2],
        [0, 3],
      ]) {
        pixel(ex + dx, ey + dy, "#c93855");
      }
    } else {
      // Tiny star emblem
      for (const [dx, dy] of [
        [0, -1],
        [0, 0],
        [0, 1],
        [-2, 0],
        [-1, 0],
        [1, 0],
        [2, 0],
        [-1, 2],
        [1, 2],
      ]) {
        pixel(ex + dx, ey + dy, "#b82d26");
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

  // Small crisp candle flame on the 2x2 cell grid for seasonal candelabra & wall sconces.
  function drawSmallFlame(gx, gy, nowTime, phase = 0) {
    const lean = Math.sin(nowTime * 5.2 + phase) > 0.4 ? 1 : 0;
    const tip = Math.sin(nowTime * 7.8 + phase) > 0 ? 9 : 8;
    cellHex(gx, gy, FIRE_COLORS[9]);
    cellHex(gx, gy - 1, FIRE_COLORS[tip]);
    cellHex(gx + lean, gy - 2, FIRE_COLORS[6]);
  }

  // Carved pumpkin / jack-o'-lantern helper for Halloween.
  function drawPumpkin(cx, cy, rx, ry, carved, nowTime) {
    for (let dy = -ry; dy <= ry; dy++) {
      for (let dx = -rx; dx <= rx; dx++) {
        const d = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
        if (d > 1) continue;
        const rib = Math.abs(dx) % 2 === 0 ? 0.9 : 0.68;
        litCell(cx + dx, cy + dy, RAMP.pumpkin, dy < 0 ? rib : rib * 0.78);
      }
    }
    litCell(cx, cy - ry - 1, RAMP.pine, 0.72);
    litCell(cx + 1, cy - ry - 2, RAMP.wood, 0.65);
    if (!carved) return;
    const flicker = Math.sin(nowTime * 9.5 + cx * 0.7) > -0.2 ? FIRE_COLORS[9] : FIRE_COLORS[7];
    const ex = Math.max(2, Math.round(rx * 0.38));
    cellHex(cx - ex, cy - 1, flicker);
    cellHex(cx + ex, cy - 1, flicker);
    if (rx >= 6) cellHex(cx, cy, flicker);
    for (let mx = -ex; mx <= ex; mx++) {
      if (Math.abs(mx) === 1 && rx >= 6) continue;
      cellHex(cx + mx, cy + Math.max(1, Math.round(ry * 0.36)) + (mx === 0 ? 1 : 0), flicker);
    }
  }

  // Classic 4th of July semicircular pleated Americana bunting fan.
  function drawBuntingFan(cx, topGy, radius) {
    for (let dy = 0; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const dist = Math.hypot(dx, dy);
        if (dist > radius || dist < 1.2) continue;
        const angle = Math.atan2(dy, dx);
        const pleat = Math.sin(angle * 14) > 0 ? 0.9 : 0.66;
        if (dist < radius * 0.42) {
          const isStar = ((dx + dy) & 3) === 0 && dist > 2;
          litCell(cx + dx, topGy + dy, isStar ? RAMP.cream : RAMP.navy, isStar ? 0.95 : pleat * 0.9);
        } else if (dist < radius * 0.72) {
          litCell(cx + dx, topGy + dy, RAMP.cream, pleat);
        } else {
          litCell(cx + dx, topGy + dy, RAMP.red, pleat);
        }
      }
    }
    litCell(cx, topGy, RAMP.brass, 0.96);
  }

  function drawWindow(nowTime) {
    const hol = currentHoliday().id;
    const skyRamp = SKY_RAMPS[hol];
    const foliageRamp = OUTDOOR_FOLIAGE[hol];
    const mullionLocalX = WIN.mullionGx - WIN.gx0;
    const mullionLocalY = WIN.mullionGy - WIN.gy0;

    // 1. Dithered holiday night sky and sweeping close-up outdoor foliage.
    for (let ly = 0; ly < WIN_H; ly++) {
      for (let lx = 0; lx < WIN_W; lx++) {
        const i = ly * WIN_W + lx;
        const p = outdoorPine[i];
        const c = p ? foliageRamp[p === 2 ? (ign(lx, ly) > 0.55 ? 2 : 1) : 0] : skyRamp[outdoorSkyIdx[i]];
        cellRgb(WIN.gx0 + lx, WIN.gy0 + ly, c[0], c[1], c[2]);
      }
    }

    if (hol === "dec") {
      // Sticking snow frosting along the upper edges of the outdoor pine boughs.
      for (let k = 0; k < pineLedges.length; k++) {
        const ledge = pineLedges[k];
        if (ledge.frost <= 0.14) continue;
        const c = ledge.frost > 0.72 ? SNOW_TONES[2] : ledge.frost > 0.38 ? SNOW_TONES[1] : SNOW_TONES[0];
        cellRgb(WIN.gx0 + ledge.lx, WIN.gy0 + ledge.ly, c[0], c[1], c[2]);
        if (ledge.frost > 0.75 && ledge.ly + 1 < WIN_H) {
          cellRgb(WIN.gx0 + ledge.lx, WIN.gy0 + ledge.ly + 1, SNOW_TONES[0][0], SNOW_TONES[0][1], SNOW_TONES[0][2]);
        }
      }
      // Warm outdoor fairy lights on the pines.
      for (let k = 0; k < outdoorFairyLights.length; k++) {
        const bulb = outdoorFairyLights[k];
        const pulse = 0.5 + 0.5 * Math.sin(nowTime * bulb.speed + bulb.phase);
        const hex = FIRE_COLORS[pulse > 0.72 ? 8 : pulse > 0.38 ? 6 : 5];
        cellHex(WIN.gx0 + bulb.lx, WIN.gy0 + bulb.ly, hex);
      }
      // Falling 2x2 snowflakes behind the wooden mullions.
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        const lx = Math.floor(f.x);
        const ly = Math.floor(f.y);
        if (lx < 0 || lx >= WIN_W || ly < 0 || ly >= WIN_H) continue;
        const c = SNOW_TONES[f.layer];
        cellRgb(WIN.gx0 + lx, WIN.gy0 + ly, c[0], c[1], c[2]);
      }
      // Sticking snowdrift accumulating along the exterior window sill.
      for (let lx = 0; lx < WIN_W; lx++) {
        const hSill = Math.round(sillSnow[lx]);
        for (let dy = 0; dy < hSill; dy++) {
          const ly = WIN_H - 1 - dy;
          const c = dy >= hSill - 1 ? SNOW_TONES[2] : dy === hSill - 2 ? SNOW_TONES[1] : SNOW_TONES[0];
          cellRgb(WIN.gx0 + lx, WIN.gy0 + ly, c[0], c[1], c[2]);
        }
      }
    } else if (hol === "oct") {
      // Glowing harvest full moon behind the silhouetted autumn branches.
      const mx = 22;
      const my = 20;
      for (let dy = -9; dy <= 9; dy++) {
        for (let dx = -9; dx <= 9; dx++) {
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d > 8.6) continue;
          const lx = mx + dx;
          const ly = my + dy;
          if (lx < 0 || lx >= WIN_W || ly < 0 || ly >= WIN_H || outdoorPine[ly * WIN_W + lx]) continue;
          const hex = d > 6.8 ? "#e09b3d" : d > 3.5 ? "#f5ca6b" : "#fff0b8";
          cellHex(WIN.gx0 + lx, WIN.gy0 + ly, hex);
        }
      }
      // Two little gliding bats across the October night sky.
      for (let b = 0; b < 2; b++) {
        const bx = Math.floor((nowTime * (8 + b * 3) + b * 24) % WIN_W);
        const by = 14 + b * 16 + Math.round(Math.sin(nowTime * 5 + b * 2) * 2);
        const flap = Math.sin(nowTime * 14 + b * 3) > 0 ? -1 : 1;
        for (const [dx, dy] of [
          [0, 0],
          [-1, flap],
          [-2, 0],
          [1, flap],
          [2, 0],
        ]) {
          if (bx + dx >= 0 && bx + dx < WIN_W && by + dy >= 0 && by + dy < WIN_H) {
            cellRgb(WIN.gx0 + bx + dx, WIN.gy0 + by + dy, 18, 13, 24);
          }
        }
      }
      // Drifting autumn leaves.
      for (const leaf of octLeaves) {
        const lx = Math.floor(leaf.x);
        const ly = Math.floor(leaf.y);
        if (lx >= 0 && lx < WIN_W && ly >= 0 && ly < WIN_H) cellHex(WIN.gx0 + lx, WIN.gy0 + ly, leaf.color);
      }
    } else if (hol === "feb") {
      // Twinkling romantic evening stars & crescent moon.
      for (const s of julStars) {
        if (outdoorPine[s.ly * WIN_W + s.lx]) continue;
        const tw = 0.5 + 0.5 * Math.sin(nowTime * 2.2 + s.phase);
        if (tw > 0.35) cellHex(WIN.gx0 + s.lx, WIN.gy0 + s.ly, tw > 0.78 ? "#ffeaf0" : "#cfa8c4");
      }
      const mx = 20;
      const my = 18;
      for (let dy = -6; dy <= 6; dy++) {
        for (let dx = -6; dx <= 6; dx++) {
          const d1 = Math.sqrt(dx * dx + dy * dy);
          const d2 = Math.sqrt((dx - 3.2) * (dx - 3.2) + (dy + 1.2) * (dy + 1.2));
          if (d1 <= 5.5 && d2 > 4.6) {
            const lx = mx + dx;
            const ly = my + dy;
            if (lx >= 0 && lx < WIN_W && ly >= 0 && ly < WIN_H && !outdoorPine[ly * WIN_W + lx]) {
              cellHex(WIN.gx0 + lx, WIN.gy0 + ly, "#fce4d8");
            }
          }
        }
      }
      // Gently drifting rose petals outside the window.
      for (const p of febPetals) {
        const lx = Math.floor(p.x);
        const ly = Math.floor(p.y);
        if (lx >= 0 && lx < WIN_W && ly >= 0 && ly < WIN_H) cellHex(WIN.gx0 + lx, WIN.gy0 + ly, p.color);
      }
    } else {
      // 4th of July: summer stars, glowing fireflies, and bursting fireworks!
      for (const s of julStars) {
        if (outdoorPine[s.ly * WIN_W + s.lx]) continue;
        const tw = 0.5 + 0.5 * Math.sin(nowTime * 2.5 + s.phase);
        if (tw > 0.4) cellHex(WIN.gx0 + s.lx, WIN.gy0 + s.ly, tw > 0.8 ? "#ffffff" : "#99b4d8");
      }
      for (const fw of julFireworks) {
        const prog = fw.age / fw.life;
        const pal = FIREWORK_PALETTES[fw.pal];
        if (prog < 0.25) {
          // Rising launch streak
          const ry = Math.round(WIN_H - 12 - (WIN_H - 12 - fw.y) * (prog / 0.25));
          if (ry >= 0 && ry < WIN_H) cellHex(WIN.gx0 + fw.x, WIN.gy0 + ry, pal[2]);
        } else {
          // Starburst bloom
          const burst = (prog - 0.25) / 0.75;
          const radius = 2 + burst * 11;
          const rays = 10;
          const hex = burst < 0.3 ? pal[2] : burst < 0.65 ? pal[1] : pal[0];
          for (let r = 0; r < rays; r++) {
            const a = (r / rays) * Math.PI * 2 + fw.pal * 0.4;
            const lx = Math.round(fw.x + Math.cos(a) * radius);
            const ly = Math.round(fw.y + Math.sin(a) * radius + burst * burst * 4.5);
            if (lx >= 0 && lx < WIN_W && ly >= 0 && ly < WIN_H) cellHex(WIN.gx0 + lx, WIN.gy0 + ly, hex);
            if (burst < 0.75) {
              const lx2 = Math.round(fw.x + Math.cos(a) * radius * 0.58);
              const ly2 = Math.round(fw.y + Math.sin(a) * radius * 0.58 + burst * burst * 2.2);
              if (lx2 >= 0 && lx2 < WIN_W && ly2 >= 0 && ly2 < WIN_H) cellHex(WIN.gx0 + lx2, WIN.gy0 + ly2, pal[2]);
            }
          }
        }
      }
      for (const ff of julFireflies) {
        const glow = 0.5 + 0.5 * Math.sin(nowTime * 4.2 + ff.phase);
        if (glow > 0.32) {
          cellHex(WIN.gx0 + Math.floor(ff.x), WIN.gy0 + Math.floor(ff.y), glow > 0.75 ? "#fff6a8" : "#d9c252");
        }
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
      // Snow stuck along the outside of the horizontal mullion bar in December.
      if (hol === "dec" && (lx < mullionLocalX || lx >= mullionLocalX + 4)) {
        const hMul = Math.round(mullionSnow[lx]);
        for (let dy = 1; dy <= hMul; dy++) {
          const c = dy === hMul ? SNOW_TONES[2] : SNOW_TONES[1];
          cellRgb(WIN.gx0 + lx, WIN.gy0 + mullionLocalY - dy, c[0], c[1], c[2]);
        }
      }
    }
  }

  function drawChristmasRoom(nowTime) {
    // 1. Full-scale Christmas tree on the left with ornaments, warm lights, star topper, and wrapped presents.
    for (let gy = 121; gy <= 129; gy++) {
      for (let gx = TREE_GCX - 3; gx <= TREE_GCX + 3; gx++) litCell(gx, gy, RAMP.wood, gx <= TREE_GCX - 1 ? 0.72 : 0.44);
    }
    for (let gy = 128; gy <= 133; gy++) {
      for (let gx = 0; gx <= 33; gx++) litCell(gx, gy, RAMP.red, gy === 128 ? 0.76 : 0.52);
    }
    for (let i = 0; i < treeCells.length; i += 3) {
      litCell(treeCells[i], treeCells[i + 1], RAMP.pine, treeCells[i + 2]);
    }
    for (let i = 0; i < treeOrnaments.length; i++) {
      const o = treeOrnaments[i];
      litCell(o.gx, o.gy, o.ramp, 0.96);
      litCell(o.gx + 1, o.gy, o.ramp, 0.72);
      litCell(o.gx, o.gy + 1, o.ramp, 0.64);
      litCell(o.gx + 1, o.gy + 1, o.ramp, 0.4);
    }
    for (let i = 0; i < treeLights.length; i++) {
      const l = treeLights[i];
      const pulse = 0.5 + 0.5 * Math.sin(nowTime * l.speed + l.phase);
      const idx = clamp(l.warm + (pulse > 0.72 ? 1 : pulse < 0.25 ? -1 : 0), 5, 9);
      cellHex(l.gx, l.gy, FIRE_COLORS[idx]);
    }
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

    // 2. Evergreen holiday wreath with twinkling lights & red ribbon bow above the mantel.
    for (let i = 0; i < wreathCells.length; i += 3) {
      litCell(wreathCells[i], wreathCells[i + 1], RAMP.pine, wreathCells[i + 2]);
    }
    for (let i = 0; i < wreathLights.length; i++) {
      const l = wreathLights[i];
      const pulse = 0.5 + 0.5 * Math.sin(nowTime * l.speed + l.phase);
      cellHex(l.gx, l.gy, FIRE_COLORS[pulse > 0.68 ? 9 : 7]);
    }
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

    // 3. Evergreen mantel garland and three knit stockings.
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
    drawStocking(64, 46, true);
    drawStocking(163, 46, false);
    drawStocking(175, 46, false);
  }

  function drawHalloweenRoom(nowTime) {
    // 1. Gossamer cobweb + tiny dangling spider in the upper-left corner.
    for (let k = 0; k < 44; k++) {
      blendPixel(k, Math.round(k * 0.35), 210, 204, 198, 0.35);
      blendPixel(k, Math.round(k * 0.9), 210, 204, 198, 0.35);
      blendPixel(Math.round(k * 0.42), k, 210, 204, 198, 0.35);
    }
    for (const r of [14, 26, 38]) {
      for (let a = 0; a <= Math.PI / 2; a += 0.05) {
        const sag = Math.sin(a * 4) * 1.5;
        blendPixel(Math.round(Math.cos(a) * (r + sag)), Math.round(Math.sin(a) * (r + sag)), 215, 210, 204, 0.38);
      }
    }
    const spiderY = 34 + Math.round(Math.sin(nowTime * 1.8) * 3);
    for (let y = 18; y < spiderY; y++) blendPixel(22, y, 205, 198, 192, 0.4);
    for (const [dx, dy] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
      [-1, 0],
      [2, 0],
      [-1, 2],
      [2, 2],
    ]) {
      pixel(22 + dx, spiderY + dy, "#18131d");
    }

    // 2. Tall wrought-iron floor candelabrum on the far left with 3 flickering dripping tapers.
    for (let gy = 74; gy <= 128; gy++) litCell(8, gy, RAMP.plum, gy % 6 === 0 ? 0.45 : 0.2);
    for (let dx = -4; dx <= 4; dx++) litCell(8 + dx, 129, RAMP.plum, 0.28);
    for (let dx = -5; dx <= 5; dx++) {
      const armGy = 76 + Math.round(dx * dx * 0.14);
      litCell(8 + dx, armGy, RAMP.plum, 0.28);
    }
    for (const [cx, topGy, ph] of [
      [3, 70, 0],
      [8, 66, 1.8],
      [13, 70, 3.4],
    ]) {
      for (let gy = topGy; gy <= topGy + 5; gy++) litCell(cx, gy, RAMP.cream, gy === topGy ? 0.95 : 0.78);
      drawSmallFlame(cx, topGy - 1, nowTime, ph);
    }

    // 3. Leaning rustic witch's broomstick against the left wall.
    for (let k = 0; k <= 58; k++) {
      const gx = Math.round(17 + k * 0.18);
      const gy = 54 + k;
      litCell(gx, gy, RAMP.wood, 0.72);
    }
    for (let dy = 0; dy < 16; dy++) {
      const half = 2 + Math.round(dy * 0.35);
      const baseX = 27 + Math.round(dy * 0.15);
      for (let dx = -half; dx <= half; dx++) {
        const strand = (dx + dy) % 2 === 0 ? 0.86 : 0.56;
        litCell(baseX + dx, 112 + dy, dy < 2 ? RAMP.red : RAMP.gold, strand);
      }
    }

    // 4. Wooden harvest crate stacked with glowing carved jack-o'-lanterns & heirloom pumpkins.
    for (let gy = 121; gy <= 133; gy++) {
      for (let gx = 1; gx <= 22; gx++) {
        const slat = (gy - 121) % 4 === 0;
        const post = gx <= 2 || gx >= 21;
        litCell(gx, gy, RAMP.wood, post ? 0.74 : slat ? 0.35 : 0.58);
      }
    }
    drawPumpkin(11, 115, 7, 5, true, nowTime);
    drawPumpkin(24, 126, 5, 4, true, nowTime);
    drawPumpkin(5, 128, 4, 3, false, nowTime);

    // 5. Antique gilt-framed haunted manor moonlit painting above the mantel (no wreath).
    const fx0 = 104;
    const fx1 = 136;
    const fy0 = 4;
    const fy1 = 31;
    for (let gy = fy0; gy <= fy1; gy++) {
      for (let gx = fx0; gx <= fx1; gx++) {
        const border = gx <= fx0 + 1 || gx >= fx1 - 1 || gy <= fy0 + 1 || gy >= fy1 - 1;
        if (border) {
          const bevel = gx === fx0 || gy === fy0 ? 0.92 : gx === fx1 || gy === fy1 ? 0.35 : 0.68;
          litCell(gx, gy, RAMP.brass, bevel);
        } else {
          // Haunted twilight sky inside frame
          const skyTone = clamp(0.18 + ((gy - fy0) / (fy1 - fy0)) * 0.55, 0.15, 0.75);
          litCell(gx, gy, RAMP.plum, skyTone);
        }
      }
    }
    // Harvest moon inside the painting
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        if (dx * dx + dy * dy <= 9) cellHex(112 + dx, 12 + dy, dx * dx + dy * dy < 4 ? "#fff0be" : "#e8b04b");
      }
    }
    // Silhouetted peaked haunted manor & glowing attic window inside the painting
    for (let gy = 19; gy <= 29; gy++) {
      for (let gx = 115; gx <= 131; gx++) {
        const inRoof = gy < 23 && Math.abs(gx - 123) <= (gy - 18) * 1.8;
        const inBody = gy >= 23 && gx >= 117 && gx <= 129;
        const inTower = gx >= 125 && gx <= 129 && gy >= 14 && gy <= 29;
        if (inRoof || inBody || inTower) litCell(gx, gy, RAMP.plum, 0.08);
      }
    }
    cellHex(127, 17, FIRE_COLORS[8]);
    cellHex(121, 25, FIRE_COLORS[7]);
    cellHex(125, 25, FIRE_COLORS[7]);

    // 6. Black-and-orange triangular Halloween party bunting along the mantel + paper bats on chimney piers.
    for (let gx = 52; gx <= 188; gx++) {
      const cordGy = 42 + Math.round(Math.sin(((gx - 52) / 136) * Math.PI * 3) * 1.2);
      litCell(gx, cordGy, RAMP.wood, 0.28);
    }
    let idx = 0;
    for (let cx = 56; cx <= 184; cx += 9) {
      const topGy = 43 + Math.round(Math.sin(((cx - 52) / 136) * Math.PI * 3) * 1.2);
      const ramp = idx % 2 === 0 ? RAMP.pumpkin : RAMP.plum;
      for (let dy = 0; dy < 7; dy++) {
        const half = Math.max(0, 3 - Math.floor(dy * 0.5));
        for (let dx = -half; dx <= half; dx++) litCell(cx + dx, topGy + dy, ramp, idx % 2 === 0 ? 0.85 : 0.22);
      }
      idx++;
    }
    // Silhouetted paper bats pinned to the stone piers & upper chimney.
    for (const [bx, by] of [
      [67, 56],
      [73, 66],
      [168, 55],
      [177, 65],
      [146, 18],
    ]) {
      for (const [dx, dy] of [
        [0, 0],
        [-1, -1],
        [-2, -1],
        [-3, 0],
        [-4, 1],
        [-2, 1],
        [1, -1],
        [2, -1],
        [3, 0],
        [4, 1],
        [2, 1],
        [0, 1],
      ]) {
        litCell(bx + dx, by + dy, RAMP.plum, 0.08);
      }
    }
  }

  function drawValentineRoom(nowTime) {
    // 1. Bouquet of 3 floating heart balloons gently bobbing in the upper-left corner, tied to the side table.
    const balloons = [
      { cx: 10, cy: 22, r: 5.2, ramp: RAMP.red, ph: 0 },
      { cx: 21, cy: 17, r: 4.8, ramp: RAMP.rose, ph: 1.7 },
      { cx: 16, cy: 33, r: 4.4, ramp: RAMP.cream, ph: 3.1 },
    ];
    for (const b of balloons) {
      const bob = Math.round(Math.sin(nowTime * 1.9 + b.ph) * 1.4);
      const cy = b.cy + bob;
      // Thin gold balloon string trailing down to the side table corner.
      const steps = 94 - (cy + 4);
      for (let s = 0; s < steps; s++) {
        const t = s / Math.max(1, steps);
        const sx = Math.round((b.cx + (18 - b.cx) * t) * 2 + Math.sin(t * 5 + b.ph) * 1.2);
        const sy = (cy + 4 + s) * 2;
        pixel(sx, sy, "#c8a35a");
      }
      for (let dy = -6; dy <= 6; dy++) {
        for (let dx = -6; dx <= 6; dx++) {
          const nx = dx / b.r;
          const ny = -dy / b.r;
          const f = Math.pow(nx * nx + ny * ny - 0.85, 3) - nx * nx * ny * ny * ny;
          if (f > 0.06) continue;
          const shine = dx < -1 && dy < -1 ? 0.98 : dx > 2 ? 0.48 : 0.78;
          litCell(b.cx + dx, cy + dy, b.ramp, shine);
        }
      }
    }

    // 2. Vintage dark-wood side table on the left holding a crystal vase of red roses, heart chocolate box, & candle.
    for (let gx = 2; gx <= 31; gx++) {
      litCell(gx, 93, RAMP.mahogany, 0.88);
      litCell(gx, 94, RAMP.mahogany, 0.56);
      litCell(gx, 95, RAMP.mahogany, 0.34);
    }
    for (let gy = 96; gy <= 133; gy++) {
      litCell(5, gy, RAMP.mahogany, 0.65);
      litCell(6, gy, RAMP.mahogany, 0.42);
      litCell(27, gy, RAMP.mahogany, 0.65);
      litCell(28, gy, RAMP.mahogany, 0.42);
    }
    for (let gx = 6; gx <= 27; gx++) litCell(gx, 120, RAMP.mahogany, 0.52);

    // Tall crystal vase overflowing with long-stemmed crimson & blush roses.
    for (let gy = 78; gy <= 92; gy++) {
      const half = gy < 81 ? 2 : gy < 89 ? 3 : 2;
      for (let dx = -half; dx <= half; dx++) {
        litCell(12 + dx, gy, RAMP.slate, dx === -half ? 0.94 : dx === half ? 0.42 : 0.72);
      }
    }
    // Stems & foliage
    for (const [sx, sy] of [
      [11, 77],
      [12, 77],
      [13, 77],
      [9, 75],
      [10, 76],
      [12, 75],
      [14, 76],
      [15, 75],
      [8, 73],
      [12, 73],
      [16, 73],
      [10, 71],
      [14, 71],
      [7, 74],
      [17, 74],
    ]) {
      litCell(sx, sy, RAMP.pine, 0.78);
    }
    // Lush velvet rose blooms
    for (const [rx, ry, ramp] of [
      [8, 71, RAMP.red],
      [12, 68, RAMP.red],
      [16, 71, RAMP.rose],
      [10, 73, RAMP.rose],
      [14, 73, RAMP.red],
      [12, 71, RAMP.rose],
    ]) {
      litCell(rx, ry, ramp, 0.95);
      litCell(rx + 1, ry, ramp, 0.76);
      litCell(rx, ry + 1, ramp, 0.64);
      litCell(rx + 1, ry + 1, ramp, 0.48);
    }
    // Heart-shaped satin box of chocolates on the right side of the table
    for (let dy = 0; dy < 5; dy++) {
      for (let dx = 0; dx < 10; dx++) {
        const isRib = dx === 5 || dy === 2;
        litCell(19 + dx, 88 + dy, isRib ? RAMP.cream : RAMP.red, dy === 0 ? 0.92 : 0.72);
      }
    }
    // Small glowing glass votive candle on left edge of the table
    for (let gy = 89; gy <= 92; gy++) {
      litCell(4, gy, RAMP.cream, 0.85);
      litCell(5, gy, RAMP.cream, 0.68);
    }
    drawSmallFlame(4, 88, nowTime, 1.1);

    // 3. Ornate gilded oval mirror above the mantel with a rose accent crest (no pine wreath).
    const mcx = WREATH_GCX;
    const mcy = WREATH_GCY + 1;
    for (let gy = 3; gy <= 32; gy++) {
      for (let gx = 104; gx <= 136; gx++) {
        const nx = (gx - mcx) / 14;
        const ny = (gy - mcy) / 12;
        const d = Math.hypot(nx, ny);
        if (d > 1.04) continue;
        if (d >= 0.8) {
          const bevel = gy < mcy ? 0.92 : 0.56;
          litCell(gx, gy, RAMP.brass, bevel);
        } else {
          // Reflective mirror glass with diagonal sheen
          const sheen = Math.abs(nx + ny + 0.35) < 0.16 ? 0.9 : 0.42 + (1 - d) * 0.25;
          litCell(gx, gy, RAMP.slate, clamp(sheen, 0.28, 0.94));
        }
      }
    }
    // Small rose & leaf cluster crowning the top of the gilt mirror
    for (const [dx, dy, ramp] of [
      [-3, -12, RAMP.pine],
      [-2, -12, RAMP.rose],
      [-1, -13, RAMP.red],
      [0, -13, RAMP.red],
      [1, -13, RAMP.rose],
      [2, -12, RAMP.red],
      [3, -12, RAMP.pine],
    ]) {
      litCell(mcx + dx, mcy + dy, ramp, 0.88);
    }

    // 4. Delicate draped crimson silk ribbon swag + hanging paper hearts along mantel + brass wall sconces on piers.
    for (let gx = 52; gx <= 188; gx++) {
      const swag = Math.abs(Math.sin(((gx - 52) / 136) * Math.PI * 4));
      const gy = 41 + Math.round(swag * 3.5);
      litCell(gx, gy, RAMP.rose, 0.88);
      litCell(gx, gy + 1, RAMP.red, 0.56);
    }
    for (const hx of [69, 103, 137, 171]) {
      for (const [dx, dy] of [
        [-1, 0],
        [1, 0],
        [-1, 1],
        [0, 1],
        [1, 1],
        [0, 2],
      ]) {
        litCell(hx + dx, 46 + dy, RAMP.rose, dy === 0 ? 0.94 : 0.78);
      }
    }
    // Two glowing brass wall sconces with ivory tapers mounted on the chimney piers (clear of the firebox arch).
    for (const sx of [68, 171]) {
      for (let dy = 0; dy < 7; dy++) litCell(sx, 55 + dy, RAMP.brass, dy === 0 ? 0.92 : 0.65);
      for (let dx = -2; dx <= 2; dx++) litCell(sx + dx, 61, RAMP.brass, 0.85);
      for (let dy = 0; dy < 5; dy++) litCell(sx, 50 + dy, RAMP.cream, 0.9);
      drawSmallFlame(sx, 49, nowTime, sx * 0.13);
    }
  }

  function drawJuly4Room(nowTime) {
    // 1. Warm summer Edison string lights draped across the upper-left corner.
    for (let gx = 0; gx <= 32; gx++) {
      const gy = 14 + Math.round(Math.sin((gx / 32) * Math.PI) * 5);
      litCell(gx, gy, RAMP.wood, 0.3);
      if (gx % 6 === 3) {
        const pulse = 0.5 + 0.5 * Math.sin(nowTime * 2.6 + gx * 0.5);
        cellHex(gx, gy + 1, FIRE_COLORS[pulse > 0.5 ? 9 : 7]);
      }
    }

    // 2. Tall wooden flagpole in the left corner flying a classic pleated American flag.
    litCell(6, 23, RAMP.brass, 0.95);
    litCell(6, 24, RAMP.brass, 0.78);
    for (let gy = 25; gy <= 116; gy++) litCell(6, gy, RAMP.wood, 0.74);
    for (let dy = 0; dy < 52; dy++) {
      const wave = Math.round(Math.sin(dy * 0.22 + nowTime * 1.4) * 0.7);
      const width = 18 - Math.floor(dy * 0.06);
      for (let dx = 1; dx <= width; dx++) {
        const gx = 6 + dx + wave;
        const gy = 26 + dy;
        if (basketCellOccludes(gx, gy)) continue;
        const fold = Math.sin(dx * 0.75 + dy * 0.08) > 0 ? 0.9 : 0.65;
        if (dy < 22 && dx <= 9) {
          const isStar = dx % 2 === 0 && dy % 3 === 1;
          litCell(gx, gy, isStar ? RAMP.cream : RAMP.navy, isStar ? 0.96 : fold);
        } else {
          const stripe = Math.floor(dx / 2) % 2 === 0 ? RAMP.red : RAMP.cream;
          litCell(gx, gy, stripe, fold);
        }
      }
    }

    // 3. Wooden cedar picnic crate with striped bottle rockets & a brass bucket of live crackling sparklers.
    for (let gy = 116; gy <= 133; gy++) {
      for (let gx = 1; gx <= 29; gx++) {
        const slat = (gy - 116) % 4 === 0;
        const edge = gx <= 2 || gx >= 28;
        litCell(gx, gy, RAMP.wood, edge ? 0.78 : slat ? 0.36 : 0.64);
      }
    }
    // Two vintage striped fireworks rockets poking out of the crate
    for (const [rx, topGy, tilt] of [
      [8, 99, -0.15],
      [14, 102, 0.12],
    ]) {
      for (let dy = 0; dy < 14; dy++) {
        const gx = Math.round(rx + dy * tilt);
        const stripe = dy < 3 ? RAMP.red : dy % 3 === 0 ? RAMP.navy : dy % 3 === 1 ? RAMP.cream : RAMP.red;
        litCell(gx, topGy + dy, stripe, 0.88);
        if (dy >= 3 && dy < 13) litCell(gx + 1, topGy + dy, stripe, 0.66);
      }
    }
    // Brass pail of crackling sparklers on the right side of the crate
    for (let gy = 107; gy <= 115; gy++) {
      for (let dx = -3; dx <= 3; dx++) litCell(24 + dx, gy, RAMP.brass, dx === -3 ? 0.92 : dx === 3 ? 0.45 : 0.74);
    }
    for (const [sx, sy, ph] of [
      [22, 101, 0],
      [24, 99, 2.1],
      [26, 102, 4.3],
    ]) {
      for (let y = sy; y < 107; y++) litCell(sx, y, RAMP.slate, 0.65);
      // Animated white-gold sparkler starburst!
      cellHex(sx, sy, FIRE_COLORS[9]);
      const tick = Math.floor(nowTime * 14 + ph);
      for (let k = 0; k < 4; k++) {
        const a = ((tick + k * 2) % 8) * (Math.PI / 4);
        const d = 1 + ((tick + k) % 3);
        cellHex(sx + Math.round(Math.cos(a) * d), sy + Math.round(Math.sin(a) * d), FIRE_COLORS[d === 1 ? 9 : 7]);
      }
    }

    // 4. Classic Americana folk-art 5-point barn star above the mantel (no wreath).
    const scx = WREATH_GCX;
    const scy = WREATH_GCY + 1;
    const outerR = 14;
    const innerR = 5.6;
    for (let gy = scy - 14; gy <= scy + 14; gy++) {
      for (let gx = scx - 14; gx <= scx + 14; gx++) {
        const dx = gx - scx;
        const dy = gy - scy;
        const r = Math.hypot(dx, dy);
        if (r > outerR) continue;
        let a = Math.atan2(dy, dx) + Math.PI / 2;
        if (a < 0) a += Math.PI * 2;
        const sector = (a % ((Math.PI * 2) / 5)) / ((Math.PI * 2) / 5);
        const tri = Math.abs(sector - 0.5) * 2;
        const edgeR = innerR + (outerR - innerR) * tri;
        if (r > edgeR) continue;
        // Faceted 3D barn-star shading: light side vs shadow side on each point
        const lightFacet = sector < 0.5;
        const rim = edgeR - r < 1.3;
        litCell(gx, gy, rim ? RAMP.brass : lightFacet ? RAMP.red : RAMP.navy, lightFacet ? 0.9 : 0.62);
      }
    }
    litCell(scx, scy, RAMP.brass, 0.95);

    // 5. Four iconic semicircular pleated red-white-blue Americana bunting fans along the mantel!
    for (const bx of [64, 98, 142, 176]) {
      drawBuntingFan(bx, 42, 11);
    }
    for (let gx = 54; gx <= 186; gx += 12) {
      const pulse = 0.5 + 0.5 * Math.sin(nowTime * 2.2 + gx * 0.3);
      cellHex(gx, 41, FIRE_COLORS[pulse > 0.5 ? 9 : 7]);
    }
  }

  function drawHolidayRoom(nowTime) {
    const hol = currentHoliday();
    const hid = hol.id;

    if (hid === "dec") drawChristmasRoom(nowTime);
    else if (hid === "oct") drawHalloweenRoom(nowTime);
    else if (hid === "feb") drawValentineRoom(nowTime);
    else drawJuly4Room(nowTime);

    // 5. Full-scale woven hearth rug on the 2x2 cell grid, dynamically colored for the active holiday.
    const [rugMain, rugTrim, rugLight, rugInner] = hol.rug.map((k) => RAMP[k]);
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
          litCell(gx, gy, rugMain, 0.46);
        } else if (edge === 1) {
          litCell(gx, gy, rugTrim, 0.82);
        } else if (edge === 2) {
          litCell(gx, gy, rugMain, 0.38);
        } else if (edge === 3) {
          litCell(gx, gy, (gx + gy) % 2 === 0 ? rugLight : rugTrim, 0.68);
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
          if (d < 2.2) litCell(gx, gy, rugLight, 0.88);
          else if (d < 4.4) litCell(gx, gy, rugTrim, 0.82);
          else if (d < 5.8) litCell(gx, gy, rugInner, 0.56);
          else litCell(gx, gy, rugMain, (gx + gy) % 3 === 0 ? 0.66 : 0.54);
        }
      }
    }

    // 6. Interactive wall calendar on the left wall.
    drawCalendar();

    // 7. Full-scale tall window with holiday sky, foliage, and live weather.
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

  // Vintage 1950s walnut tabletop radio: sits at an angle, shakes to the beat when playing,
  // clicks to toggle on/off, can be picked up and thrown with physics, pans L/R in stereo,
  // and switches music style by room zone (fire = hot rockabilly, window = classical, left = lullaby, hearth = Elvis).
  const RADIO_FLOOR_Y = 290;
  const RADIO_GRAVITY = 640;
  const radioZonePlace = (zone) => {
    if (zone === "fire") return "in the fire";
    if (zone === "classical") return "by the window";
    if (zone === "lullaby") {
      const hid = currentHoliday().id;
      return hid === "oct" ? "by the pumpkins" : hid === "feb" ? "by the roses" : hid === "jul" ? "by the flag" : "by the tree";
    }
    return "by the hearth";
  };
  const radio = {
    x: 358,
    y: RADIO_FLOOR_Y,
    vx: 0,
    vy: 0,
    hw: 14,
    hh: 9,
    angle: -0.17,
    angVel: 0,
    restingAngle: -0.17,
    held: false,
    pointerId: null,
    downX: 0,
    downY: 0,
    moved: false,
    lastX: 358,
    lastY: RADIO_FLOOR_Y,
    lastMs: 0,
    zone: "elvis",
    notes: [],
    noteCooldown: 0,
  };
  const radioZoneAt = (x, y) => {
    if (insideOpening(x, y) || (x >= 154 && x <= 326 && y >= 122 && y <= 253)) return "fire";
    if (x >= 364 && y <= 228) return "classical";
    if (x <= 122) return "lullaby";
    return "elvis";
  };
  const radioPanAt = (x) => clamp((x / W) * 2 - 1, -0.92, 0.92);
  function syncRadioAudio(announce = false) {
    const zone = radioZoneAt(radio.x, radio.y);
    const pan = radioPanAt(radio.x);
    const prevZone = radio.zone;
    radio.zone = zone;
    const payload = { pan, zone, holiday: currentHoliday().id };
    if (loadedTapeId !== undefined) payload.tapeId = loadedTapeId;
    const station = sound.setRadioState?.(payload) || sound.radioStationLabel?.() || "1957 Elvis Christmas";
    if (announce && zone !== prevZone && !loadedTapeId) {
      say(`Radio ${radioZonePlace(zone)}: ${station}.`);
    }
    return station;
  }
  function hitRadio(x, y) {
    const dx = x - radio.x;
    const dy = y - radio.y;
    const cos = Math.cos(-radio.angle);
    const sin = Math.sin(-radio.angle);
    const lx = dx * cos - dy * sin;
    const ly = dx * sin + dy * cos;
    return Math.abs(lx) <= radio.hw + 3 && Math.abs(ly) <= radio.hh + 3;
  }
  function stepRadio(elapsed, nowTime) {
    radio.noteCooldown = Math.max(0, radio.noteCooldown - elapsed);
    if (!radio.held) {
      const prevY = radio.y;
      radio.vy += RADIO_GRAVITY * elapsed;
      radio.x += radio.vx * elapsed;
      radio.y += radio.vy * elapsed;
      radio.angle += radio.angVel * elapsed;
      let landed = false;
      // Walls and ceiling.
      if (radio.x < radio.hw + 2) {
        radio.x = radio.hw + 2;
        if (Math.abs(radio.vx) > 95) sound.play?.("wood");
        radio.vx = Math.abs(radio.vx) * 0.45;
        radio.angVel = radio.vx * 0.025;
      } else if (radio.x > W - radio.hw - 2) {
        radio.x = W - radio.hw - 2;
        if (Math.abs(radio.vx) > 95) sound.play?.("wood");
        radio.vx = -Math.abs(radio.vx) * 0.45;
        radio.angVel = radio.vx * 0.025;
      }
      if (radio.y < radio.hh + 2) {
        radio.y = radio.hh + 2;
        radio.vy = Math.abs(radio.vy) * 0.35;
      }
      // Collide with horizontal resting ledges when falling downward: mantel shelf, window sill, firebox floor, room floor.
      const landOn = (surfaceY) => {
        if (Math.abs(radio.vy) > 105) sound.play?.("wood");
        radio.y = surfaceY;
        if (Math.abs(radio.vy) > 75) {
          radio.vy = -radio.vy * 0.32;
          radio.vx *= 0.72;
          radio.angVel = radio.vx * 0.03;
        } else {
          radio.vy = 0;
          radio.vx *= Math.pow(0.06, elapsed);
          if (Math.abs(radio.vx) < 4) radio.vx = 0;
          radio.angVel *= Math.pow(0.01, elapsed);
          landed = true;
        }
      };
      if (radio.vy >= 0 && radio.x >= 102 && radio.x <= 378 && prevY <= 79 - radio.hh + 4 && radio.y >= 79 - radio.hh) {
        landOn(79 - radio.hh);
      } else if (radio.vy >= 0 && radio.x >= 366 && prevY <= 208 - radio.hh + 4 && radio.y >= 208 - radio.hh) {
        landOn(208 - radio.hh);
      } else if (radio.vy >= 0 && radio.x >= 162 && radio.x <= 318 && prevY <= 247 - radio.hh + 4 && radio.y >= 247 - radio.hh) {
        landOn(247 - radio.hh);
      } else if (radio.y >= RADIO_FLOOR_Y) {
        landOn(RADIO_FLOOR_Y);
      }
      if (landed) {
        const targetAngle = radio.angle >= 0 ? Math.abs(radio.restingAngle) : -Math.abs(radio.restingAngle);
        radio.angle += (targetAngle - radio.angle) * Math.min(1, elapsed * 10);
      } else {
        radio.angle = clamp(radio.angle, -Math.PI, Math.PI);
      }
    }
    const prevZone = radio.zone;
    const station = syncRadioAudio(false);
    if (!radio.held && radio.zone !== prevZone && !loadedTapeId) {
      say(`Radio ${radioZonePlace(radio.zone)}: ${station}.`);
    }
    // Floating music notes on beat hits — immediately stop & clear when the radio is off.
    const musicActive = (sound.musicEnabled ? sound.musicEnabled() : true) && !paused && Boolean(sound.isRunning?.());
    const beat = musicActive ? sound.musicPulse?.() ?? 0 : 0;
    if (!musicActive) {
      radio.notes.length = 0;
    } else {
      if (beat > 0.38 && radio.noteCooldown <= 0) {
        radio.notes.push({
          x: radio.x + Math.sin(nowTime * 11) * 7,
          y: radio.y - radio.hh - 3,
          vy: 14 + beat * 8,
          phase: nowTime * 3,
          life: 1,
          hot: radio.zone === "fire",
        });
        radio.noteCooldown = 0.28;
      }
      for (let i = radio.notes.length - 1; i >= 0; i--) {
        const note = radio.notes[i];
        note.y -= note.vy * elapsed;
        note.x += Math.sin(nowTime * 4 + note.phase) * 9 * elapsed;
        note.life -= elapsed * 0.9;
        if (note.life <= 0) radio.notes.splice(i, 1);
      }
    }
  }

  // Wall-mounted 2-tier walnut cassette shelf under the right picture window.
  // Each holiday populates the shelf with its own decorated cassettes per song;
  // click a tape to snap it into the radio deck, or drag and toss it anywhere.
  const TAPE_BOX = { x: 403, y: 226, width: 73, height: 39 };
  const TAPE_HW = 10;
  const TAPE_HH = 6;
  const TAPE_FLOOR_Y = 294;
  let shelfTapes = [];
  let loadedTapeId = null;
  let heldTape = null;

  function buildShelfTapes(holidayId) {
    const metas = getCassettesForHoliday(holidayId);
    const topCount = metas.length > 4 ? 3 : 2;
    const bottomCount = metas.length - topCount;
    const rowXs = (count) => (count === 3 ? [416.5, 439.5, 462.5] : [428, 451]);
    const topXs = rowXs(topCount);
    const botXs = rowXs(bottomCount);
    return metas.map((meta, idx) => {
      const inTop = idx < topCount;
      const slotX = inTop ? topXs[idx] : botXs[idx - topCount];
      const slotY = inTop ? 236 : 254;
      return {
        meta,
        slotX,
        slotY,
        state: "shelf",
        x: slotX,
        y: slotY,
        vx: 0,
        vy: 0,
        angle: 0,
        angVel: 0,
        restingAngle: (idx % 2 === 0 ? -1 : 1) * (0.04 + (idx % 3) * 0.025),
        pointerId: null,
        downX: 0,
        downY: 0,
        lastX: slotX,
        lastY: slotY,
        lastMs: 0,
        moved: false,
      };
    });
  }

  shelfTapes = buildShelfTapes(currentHoliday().id);

  const currentLoadedTape = () => (loadedTapeId ? shelfTapes.find((t) => t.meta.id === loadedTapeId) || null : null);

  function nearRadioForTape(x, y) {
    const dx = x - radio.x;
    const dy = y - radio.y;
    return Math.abs(dx) <= radio.hw + 12 && Math.abs(dy) <= radio.hh + 11;
  }

  function returnTapeToShelf(tape, announce = true) {
    const wasLoaded = loadedTapeId === tape.meta.id;
    if (wasLoaded) {
      loadedTapeId = null;
      const station = syncRadioAudio(false);
      if (!paused) sound.play?.("cassette_out");
      if (announce) say(`Ejected "${tape.meta.title}" back to the shelf. Radio back on ${station}.`);
    } else {
      if (!paused) sound.play?.("wood");
      if (announce) say(`Put "${tape.meta.title}" back on the shelf.`);
    }
    tape.state = "shelf";
    tape.x = tape.slotX;
    tape.y = tape.slotY;
    tape.vx = 0;
    tape.vy = 0;
    tape.angle = 0;
    tape.angVel = 0;
    syncMusicButton();
  }

  function ejectLoadedTape() {
    const loaded = currentLoadedTape();
    if (!loaded) return false;
    returnTapeToShelf(loaded, true);
    updateLabel();
    refresh();
    return true;
  }

  function loadTapeIntoRadio(tape) {
    const prev = currentLoadedTape();
    if (prev && prev !== tape) {
      prev.state = "shelf";
      prev.x = prev.slotX;
      prev.y = prev.slotY;
      prev.vx = 0;
      prev.vy = 0;
      prev.angle = 0;
      prev.angVel = 0;
    }
    loadedTapeId = tape.meta.id;
    tape.state = "loaded";
    tape.x = radio.x;
    tape.y = radio.y;
    tape.vx = 0;
    tape.vy = 0;
    tape.angle = 0;
    tape.angVel = 0;
    if (!paused) {
      sound.wake?.();
      sound.setMusicEnabled?.(true);
      sound.play?.("cassette_in");
    }
    syncRadioAudio(false);
    syncMusicButton();
    if (prev && prev !== tape) {
      say(`Swapped "${prev.meta.title}" back to the shelf and loaded "${tape.meta.title}" (radio holds 1 cassette).`);
    } else {
      say(`Loaded "${tape.meta.title}" into the radio's single cassette deck. Click Eject or press E to return to AM radio.`);
    }
  }

  function hitTape(tape, x, y, extra = 2) {
    const dx = x - tape.x;
    const dy = y - tape.y;
    const cos = Math.cos(-tape.angle);
    const sin = Math.sin(-tape.angle);
    const lx = dx * cos - dy * sin;
    const ly = dx * sin + dy * cos;
    return Math.abs(lx) <= TAPE_HW + extra && Math.abs(ly) <= TAPE_HH + extra;
  }

  function hitLooseTape(x, y) {
    for (let i = shelfTapes.length - 1; i >= 0; i--) {
      const tape = shelfTapes[i];
      if (tape.state === "room" && hitTape(tape, x, y, 2)) return tape;
    }
    return null;
  }

  function hitShelfEntry(x, y) {
    for (const tape of shelfTapes) {
      if (Math.abs(x - tape.slotX) <= TAPE_HW + 1 && Math.abs(y - tape.slotY) <= TAPE_HH + 1) {
        return tape.state === "shelf" ? { kind: "tape", tape } : { kind: "slot", tape };
      }
    }
    return null;
  }

  function stepTapes(elapsed) {
    for (const tape of shelfTapes) {
      if (tape.state === "loaded") {
        tape.x = radio.x;
        tape.y = radio.y;
        continue;
      }
      if (tape.state !== "room" || heldTape === tape) continue;
      const prevY = tape.y;
      tape.vy += RADIO_GRAVITY * elapsed;
      tape.x += tape.vx * elapsed;
      tape.y += tape.vy * elapsed;
      tape.angle += tape.angVel * elapsed;
      let landed = false;
      if (tape.x < TAPE_HW + 2) {
        tape.x = TAPE_HW + 2;
        if (Math.abs(tape.vx) > 95) sound.play?.("wood");
        tape.vx = Math.abs(tape.vx) * 0.45;
        tape.angVel = tape.vx * 0.03;
      } else if (tape.x > W - TAPE_HW - 2) {
        tape.x = W - TAPE_HW - 2;
        if (Math.abs(tape.vx) > 95) sound.play?.("wood");
        tape.vx = -Math.abs(tape.vx) * 0.45;
        tape.angVel = tape.vx * 0.03;
      }
      if (tape.y < TAPE_HH + 2) {
        tape.y = TAPE_HH + 2;
        tape.vy = Math.abs(tape.vy) * 0.35;
      }
      const landOn = (surfaceY) => {
        if (Math.abs(tape.vy) > 95) sound.play?.("wood");
        tape.y = surfaceY;
        if (Math.abs(tape.vy) > 65) {
          tape.vy = -tape.vy * 0.3;
          tape.vx *= 0.7;
          tape.angVel = tape.vx * 0.03;
        } else {
          tape.vy = 0;
          tape.vx *= Math.pow(0.05, elapsed);
          if (Math.abs(tape.vx) < 4) tape.vx = 0;
          tape.angVel *= Math.pow(0.01, elapsed);
          landed = true;
        }
      };
      if (tape.vy >= 0 && tape.x >= 102 && tape.x <= 378 && prevY <= 79 - TAPE_HH + 4 && tape.y >= 79 - TAPE_HH) {
        landOn(79 - TAPE_HH);
      } else if (tape.vy >= 0 && tape.x >= 366 && prevY <= 208 - TAPE_HH + 4 && tape.y >= 208 - TAPE_HH) {
        landOn(208 - TAPE_HH);
      } else if (tape.vy >= 0 && tape.x >= 162 && tape.x <= 318 && prevY <= 247 - TAPE_HH + 4 && tape.y >= 247 - TAPE_HH) {
        landOn(247 - TAPE_HH);
      } else if (tape.y >= TAPE_FLOOR_Y) {
        landOn(TAPE_FLOOR_Y);
      }
      if (landed) {
        tape.angle += (tape.restingAngle - tape.angle) * Math.min(1, elapsed * 10);
      } else {
        tape.angle = clamp(tape.angle, -Math.PI, Math.PI);
      }
    }
  }

  function tapeMotifAt(motif, lx, ly) {
    // Crisp song-specific mini pixel emblem centered near (-5, -2.5) on the cassette label.
    const x = Math.round(lx + 5);
    const y = Math.round(ly + 2.5);
    switch (motif) {
      case "heart":
        return (y === -1 && (x === -1 || x === 1)) || (y === 0 && Math.abs(x) <= 1) || (y === 1 && x === 0);
      case "cracked":
        return (y === -1 && (x === -2 || x === 1)) || (y === 0 && (x === -1 || x === 1)) || (y === 1 && (x === 0 || x === 1));
      case "fireheart":
        return (y === -2 && x === 0) || (y === -1 && (x === -1 || x === 0 || x === 1)) || (y === 0 && Math.abs(x) <= 1) || (y === 1 && x === 0);
      case "snowflake":
        return (x === 0 && Math.abs(y) <= 1) || (y === 0 && Math.abs(x) <= 1) || (Math.abs(x) === 1 && Math.abs(y) === 1 && x === y);
      case "star":
        return (x === 0 && Math.abs(y) <= 1) || (y === 0 && Math.abs(x) <= 1);
      case "flame":
        return (y === -1 && x === 0) || (y === 0 && (x === -1 || x === 0)) || (y === 1 && Math.abs(x) <= 1);
      case "icicle":
        return Math.abs(x) + Math.abs(y) <= 1;
      case "holly":
        return (y === 0 && x === 0) || (y === -1 && (x === -1 || x === 1)) || (y === 1 && x === 1);
      case "moon":
        return x * x + y * y <= 2;
      case "crescent":
        return (x === -1 && Math.abs(y) <= 1) || (x === 0 && Math.abs(y) === 1);
      case "lightning":
        return (y === -1 && x === 0) || (y === 0 && (x === -1 || x === 0)) || (y === 1 && x === 1);
      case "leaf":
        return (y === -1 && x === 0) || (y === 0 && Math.abs(x) <= 1) || (y === 1 && x === 0);
      case "pumpkin":
        return Math.abs(x) <= 1 && Math.abs(y) <= 1 && !(y === 0 && x === 0);
      case "rose":
        return (y <= 0 && Math.abs(x) <= 1 && !(y === -1 && Math.abs(x) === 1)) || (y === 1 && x === 0);
      case "sun":
        return x * x + y * y <= 2 || (Math.abs(x) === 2 && y === 0);
      case "burst":
        return (Math.abs(x) === Math.abs(y) && Math.abs(x) <= 1) || (x === 0 && y === -1);
      case "wave":
        return (y === 0 && (x === -1 || x === 1)) || (y === -1 && x === 0) || (y === 1 && x === 0);
      case "firefly":
        return (x === -1 && y === -1) || (x === 1 && y === 0) || (x === 0 && y === 1);
      default:
        return x === 0 && y === 0;
    }
  }

  function drawCassette(cx, cy, angle, meta, { isHovered = false, spinning = false, nowTime = 0, castShadow = false } = {}) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const light = clamp(lightAt(layers.light, Math.round(cx), Math.round(cy)) * GAIN, 0.34, 1.35);
    const shadeMul = 0.56 + 0.54 * Math.pow(Math.min(1, light), 0.72);
    const litRgb = (rgb, mult = 1) => [
      clamp(Math.round(rgb[0] * shadeMul * mult), 0, 255),
      clamp(Math.round(rgb[1] * shadeMul * mult), 0, 255),
      clamp(Math.round(rgb[2] * shadeMul * mult), 0, 255),
    ];
    const setPx = (px, py, r, g, b) => {
      if (px < 0 || py < 0 || px >= W || py >= H) return;
      const o = (py * W + px) * 4;
      data[o] = r;
      data[o + 1] = g;
      data[o + 2] = b;
    };

    if (castShadow) {
      for (let dx = -TAPE_HW + 1; dx <= TAPE_HW - 1; dx++) {
        blendPixel(Math.round(cx + dx), Math.round(cy + TAPE_HH + 1), 16, 11, 8, 0.45);
      }
    }

    const pad = 3;
    const minX = Math.max(0, Math.floor(cx - TAPE_HW - pad));
    const maxX = Math.min(W - 1, Math.ceil(cx + TAPE_HW + pad));
    const minY = Math.max(0, Math.floor(cy - TAPE_HH - pad));
    const maxY = Math.min(H - 1, Math.ceil(cy + TAPE_HH + pad));
    const inBody = (lx, ly) => Math.abs(lx) <= TAPE_HW && Math.abs(ly) <= TAPE_HH;
    const spinTick = spinning ? Math.floor(nowTime * 7) & 1 : 0;

    for (let py = minY; py <= maxY; py++) {
      for (let px = minX; px <= maxX; px++) {
        const dx = px - cx;
        const dy = py - cy;
        const lx = dx * cos + dy * sin;
        const ly = -dx * sin + dy * cos;
        if (!inBody(lx, ly)) {
          if (isHovered && (inBody(lx - 1.2, ly) || inBody(lx + 1.2, ly) || inBody(lx, ly - 1.2) || inBody(lx, ly + 1.2))) {
            pixel(px, py, HIGHLIGHT);
          }
          continue;
        }
        const rx = Math.round(lx);
        const ry = Math.round(ly);

        // Corner housing screws
        if (Math.abs(rx) === TAPE_HW - 1 && Math.abs(ry) === TAPE_HH - 1) {
          const c = litRgb(meta.shell, 0.35);
          setPx(px, py, c[0], c[1], c[2]);
          continue;
        }

        // Outer beveled plastic cassette shell edge
        if (ry <= -TAPE_HH + 1) {
          const c = litRgb(meta.shell, 1.18);
          setPx(px, py, c[0], c[1], c[2]);
          continue;
        }
        if (ry >= TAPE_HH || rx >= TAPE_HW || rx <= -TAPE_HW) {
          const c = litRgb(meta.shell, rx <= -TAPE_HW ? 0.92 : 0.45);
          setPx(px, py, c[0], c[1], c[2]);
          continue;
        }

        // Bottom trapezoidal tape-head lip with twin capstan holes
        if (ry >= 4 && Math.abs(rx) <= 6) {
          if (ry === 5 && (rx === -3 || rx === 3)) {
            setPx(px, py, 24, 18, 16);
          } else {
            const c = litRgb(meta.shell, ry === 4 ? 0.82 : 0.62);
            setPx(px, py, c[0], c[1], c[2]);
          }
          continue;
        }

        // Center recessed dark tape window with twin white spoked reels + magnetic tape pack
        if (ry >= 0 && ry <= 3 && Math.abs(rx) <= 6) {
          const dLeft = Math.hypot(lx + 3.5, ly - 1.5);
          const dRight = Math.hypot(lx - 3.5, ly - 1.5);
          if (dLeft <= 1.55 || dRight <= 1.55) {
            const spoke = ((rx + ry + spinTick) & 1) === 0;
            const c = spoke ? litRgb([238, 232, 218], 1.05) : litRgb([178, 168, 152], 0.9);
            setPx(px, py, c[0], c[1], c[2]);
          } else if (ry === 1 || ry === 2) {
            setPx(px, py, 36, 26, 22);
          } else {
            setPx(px, py, 22, 18, 18);
          }
          continue;
        }

        // Upper decorated paper cassette label sticker (unique per season & song!)
        if (ry >= -4 && ry <= -1 && Math.abs(rx) <= 8) {
          if (tapeMotifAt(meta.motif, lx, ly)) {
            const c = litRgb(meta.accent, 1.12);
            setPx(px, py, c[0], c[1], c[2]);
            continue;
          }
          let useStripe = false;
          let useAccentDot = false;
          if (meta.pattern === "stripes") useStripe = ry === -2 || (ry === -4 && rx > -1);
          else if (meta.pattern === "stars") {
            useStripe = ry <= -3;
            useAccentDot = ry === -3 && (rx === 2 || rx === 6);
          } else if (meta.pattern === "chevron") useStripe = ((rx + ry) & 3) === 0 || ry === -1;
          else if (meta.pattern === "plaid") useStripe = ry === -2 || rx === 2 || rx === 6;
          else if (meta.pattern === "dots") {
            useStripe = ry === -1;
            useAccentDot = ry === -3 && (rx === 1 || rx === 4 || rx === 7);
          } else if (meta.pattern === "diagonal") useStripe = rx - ry * 2 >= 4 && rx - ry * 2 <= 8;
          const rgb = useAccentDot ? meta.accent : useStripe ? meta.stripe : meta.label;
          const c = litRgb(rgb, 1.04);
          setPx(px, py, c[0], c[1], c[2]);
          continue;
        }

        // Remaining plastic cassette body
        const c = litRgb(meta.shell, 0.9);
        setPx(px, py, c[0], c[1], c[2]);
      }
    }
  }

  function drawTapeShelf(nowTime) {
    const bx = TAPE_BOX.x;
    const by = TAPE_BOX.y;
    const bw = TAPE_BOX.width;
    const bh = TAPE_BOX.height;
    const light = clamp(lightAt(layers.light, bx + (bw >> 1), by + (bh >> 1)) * GAIN, 0.3, 1.25);
    const woodColor = (tone) => {
      const shade = clamp(tone * (0.45 + 0.6 * Math.pow(Math.min(1, light), 0.72)), 0, 0.999);
      return RAMP.mahogany[Math.floor(shade * (RAMP.mahogany.length - 1))];
    };
    const setPx = (px, py, r, g, b) => {
      if (px < 0 || py < 0 || px >= W || py >= H) return;
      const o = (py * W + px) * 4;
      data[o] = r;
      data[o + 1] = g;
      data[o + 2] = b;
    };

    // Soft cast shadow under & beside the wall-mounted wooden tape shelf.
    for (let y = by + 2; y <= by + bh + 3; y++) {
      for (let x = bx + 2; x <= bx + bw + 2; x++) {
        if (x >= bx && x < bx + bw && y >= by && y < by + bh) continue;
        blendPixel(x, y, 16, 11, 8, 0.35);
      }
    }

    // Walnut shelf box frame, dark recessed cubby back, and middle divider plank.
    for (let y = by; y < by + bh; y++) {
      for (let x = bx; x < bx + bw; x++) {
        const ly = y - by;
        const lx = x - bx;
        const isTop = ly < 3;
        const isMid = ly >= 18 && ly < 21;
        const isBot = ly >= bh - 3;
        const isSide = lx < 3 || lx >= bw - 3;
        if (isTop || isMid || isBot || isSide) {
          const tone = ly === 0 || ly === 18 || ly === bh - 3 ? 0.94 : ly === bh - 1 || lx === bw - 1 ? 0.25 : 0.62;
          const c = woodColor(tone);
          setPx(x, y, c[0], c[1], c[2]);
        } else {
          // Deep recessed shadow back behind the tapes
          const depth = ly === 3 || ly === 21 ? 0.12 : 0.2;
          const c = woodColor(depth);
          setPx(x, y, c[0], c[1], c[2]);
        }
      }
    }

    // Tiny seasonal painted accent trim on top center of the wooden cassette shelf.
    const hid = currentHoliday().id;
    const trimCol = hid === "dec" ? "#c93b2f" : hid === "oct" ? "#e07b26" : hid === "feb" ? "#d95070" : "#3f69b8";
    const trimAlt = hid === "dec" ? "#568a4d" : hid === "oct" ? "#7a4a9e" : hid === "feb" ? "#f0d48c" : "#d94338";
    for (let dx = -6; dx <= 6; dx += 3) {
      pixel(bx + (bw >> 1) + dx, by + 1, dx % 6 === 0 ? trimCol : trimAlt);
    }

    // Draw each shelf slot (empty recessed cubby or decorated cassette tape).
    for (const tape of shelfTapes) {
      if (tape.state !== "shelf") {
        // Highlight empty cubby if hovered so player knows clicking returns/ejects the tape.
        if (hovered?.type === "tape-slot" && hovered.tape === tape) {
          for (let dx = -TAPE_HW; dx <= TAPE_HW; dx++) {
            pixel(Math.round(tape.slotX + dx), Math.round(tape.slotY - TAPE_HH), HIGHLIGHT);
            pixel(Math.round(tape.slotX + dx), Math.round(tape.slotY + TAPE_HH), HIGHLIGHT);
          }
          for (let dy = -TAPE_HH; dy <= TAPE_HH; dy++) {
            pixel(Math.round(tape.slotX - TAPE_HW), Math.round(tape.slotY + dy), HIGHLIGHT);
            pixel(Math.round(tape.slotX + TAPE_HW), Math.round(tape.slotY + dy), HIGHLIGHT);
          }
        }
        continue;
      }
      const isHov = hovered?.type === "tape" && hovered.tape === tape;
      drawCassette(tape.slotX, tape.slotY - (isHov ? 2 : 0), isHov ? -0.05 : 0, tape.meta, {
        isHovered: isHov,
        spinning: false,
        nowTime,
      });
    }
  }

  function drawLooseTapes(nowTime) {
    for (const tape of shelfTapes) {
      if (tape.state !== "room" || tape === heldTape) continue;
      const isHov = hovered?.type === "tape" && hovered.tape === tape;
      drawCassette(tape.x, tape.y, tape.angle, tape.meta, {
        isHovered: isHov,
        spinning: false,
        nowTime,
        castShadow: true,
      });
    }
    if (heldTape) {
      drawCassette(heldTape.x, heldTape.y, heldTape.angle, heldTape.meta, {
        isHovered: true,
        spinning: false,
        nowTime,
        castShadow: false,
      });
    }
  }

  function drawRadio(nowTime) {
    const enabled = sound.musicEnabled ? sound.musicEnabled() : true;
    const playing = enabled && !paused && Boolean(sound.isRunning?.());
    const beat = playing ? sound.musicPulse?.() ?? 0 : 0;
    const shake = playing ? Math.max(beat, 0.16 * (0.5 + 0.5 * Math.sin(nowTime * 10.5))) : 0;
    const cx = radio.x + (playing ? Math.sin(nowTime * 48) * shake * 1.5 : 0);
    const cy = radio.y - (playing ? shake * 2.3 : 0);
    const ang = radio.angle + (playing ? Math.cos(nowTime * 34) * shake * 0.11 : 0);
    const cos = Math.cos(ang);
    const sin = Math.sin(ang);
    const toScreen = (lx, ly) => [Math.round(cx + lx * cos - ly * sin), Math.round(cy + lx * sin + ly * cos)];
    const light = clamp(lightAt(layers.light, Math.round(cx), Math.round(cy)) * GAIN, 0.25, 1.35);
    const rampColor = (ramp, tone) => {
      const shade = clamp(tone * (0.44 + 0.62 * Math.pow(Math.min(1, light), 0.72)), 0, 0.999);
      return ramp[Math.floor(shade * (ramp.length - 1))];
    };
    const setPx = (px, py, r, g, b) => {
      if (px < 0 || py < 0 || px >= W || py >= H) return;
      const o = (py * W + px) * 4;
      data[o] = r;
      data[o + 1] = g;
      data[o + 2] = b;
    };

    // Grounded contact shadow when near floor, mantel, window sill, or firebox bed.
    if (
      !radio.held &&
      (radio.y >= RADIO_FLOOR_Y - 6 ||
        Math.abs(radio.y - (79 - radio.hh)) < 5 ||
        Math.abs(radio.y - (208 - radio.hh)) < 5 ||
        Math.abs(radio.y - (247 - radio.hh)) < 5)
    ) {
      for (let dx = -radio.hw + 1; dx <= radio.hw - 1; dx++) {
        blendPixel(Math.round(cx + dx), Math.round(radio.y + radio.hh + 1), 16, 11, 8, 0.55);
        blendPixel(Math.round(cx + dx), Math.round(radio.y + radio.hh + 2), 16, 11, 8, 0.3);
      }
    }

    // Telescoping chrome antenna sticking diagonally from the top corner of the radio.
    for (let k = 1; k <= 14; k++) {
      const [ax, ay] = toScreen(-9 - k * 0.45, -radio.hh - k * 0.95);
      setPx(ax, ay, k === 14 ? 236 : 168, k === 14 ? 228 : 160, k === 14 ? 210 : 148);
    }

    // Rotated vintage mahogany radio cabinet drawn via inverse transform so there are zero gaps.
    const pad = 4;
    const minX = Math.max(0, Math.floor(cx - radio.hw - pad));
    const maxX = Math.min(W - 1, Math.ceil(cx + radio.hw + pad));
    const minY = Math.max(0, Math.floor(cy - radio.hh - pad));
    const maxY = Math.min(H - 1, Math.ceil(cy + radio.hh + pad));
    const loadedTape = currentLoadedTape();
    const isHovered = hovered?.type === "radio" || radio.held || Boolean(heldTape && nearRadioForTape(heldTape.x, heldTape.y));
    const needleX = radio.zone === "lullaby" ? 3 : radio.zone === "fire" ? 9 : radio.zone === "classical" ? 10 : 6;
    const dialLit = enabled && !paused;
    const inCabinet = (lx, ly) => {
      if (Math.abs(lx) > radio.hw || Math.abs(ly) > radio.hh) return false;
      // Softly rounded vintage 1950s cabinet corners.
      if (Math.abs(lx) > radio.hw - 2 && Math.abs(ly) > radio.hh - 2) {
        return Math.abs(lx) - (radio.hw - 2) + (Math.abs(ly) - (radio.hh - 2)) <= 2.3;
      }
      return true;
    };

    for (let py = minY; py <= maxY; py++) {
      for (let px = minX; px <= maxX; px++) {
        const dx = px - cx;
        const dy = py - cy;
        const lx = dx * cos + dy * sin;
        const ly = -dx * sin + dy * cos;
        if (!inCabinet(lx, ly)) {
          if (isHovered && (inCabinet(lx - 1.5, ly) || inCabinet(lx + 1.5, ly) || inCabinet(lx, ly - 1.5) || inCabinet(lx, ly + 1.5))) {
            pixel(px, py, HIGHLIGHT);
          }
          continue;
        }
        // Subtle fiery rim if thrown inside the active firebox.
        const edgeDist = Math.min(radio.hw - Math.abs(lx), radio.hh - Math.abs(ly));
        if (radio.zone === "fire" && fire.stats().burning > 0 && edgeDist < 1.2) {
          pixel(px, py, FIRE_COLORS[7]);
          continue;
        }
        // Top highlight bevel & dark bottom edge.
        if (ly < -radio.hh + 1.8) {
          const c = rampColor(RAMP.mahogany, 0.94);
          setPx(px, py, c[0], c[1], c[2]);
          continue;
        }
        if (ly > radio.hh - 1.6 || lx > radio.hw - 1.6) {
          const c = rampColor(RAMP.mahogany, 0.25);
          setPx(px, py, c[0], c[1], c[2]);
          continue;
        }
        // Left half: woven brass-cloth speaker grille (subtly thrums with beat).
        if (lx >= -11 && lx <= -1 && ly >= -5.2 && ly <= 5.2) {
          const weave = ((Math.round(lx) + Math.round(ly)) & 1) === 0 ? 0.78 : 0.48;
          const thrum = playing ? beat * 0.22 : 0;
          const c = rampColor(RAMP.brass, clamp(weave + thrum, 0.2, 0.98));
          setPx(px, py, c[0], c[1], c[2]);
          continue;
        }
        // Right upper half: AM tuning dial (glows warm amber in AM mode, dims when a cassette overrides the tuner).
        if (lx >= 1 && lx <= 11.2 && ly >= -5.2 && ly <= -0.8) {
          const amActive = dialLit && !loadedTape;
          if (loadedTape && lx >= 9.4 && lx <= 10.8 && ly >= -4.4 && ly <= -2.6) {
            // Crisp green TAPE LED on the upper-right bezel when 1 cassette is loaded.
            setPx(px, py, dialLit ? 124 : 52, dialLit ? 228 : 88, dialLit ? 132 : 58);
          } else if (Math.abs(lx - needleX) < 0.75) {
            setPx(px, py, amActive ? 218 : 92, amActive ? 54 : 44, amActive ? 36 : 38);
          } else if (amActive) {
            const glow = playing ? 242 + Math.round(beat * 13) : 212;
            setPx(px, py, Math.min(255, glow), Math.min(255, Math.round(glow * 0.78)), Math.round(glow * 0.36));
          } else if (loadedTape && dialLit) {
            setPx(px, py, 64, 56, 46);
          } else {
            setPx(px, py, 42, 38, 34);
          }
          continue;
        }
        // Lower-right front bay: single-cassette deck (shows 1 loaded tape with spinning reels, or recessed empty slot in AM mode).
        if (lx >= 0.8 && lx <= 11.4 && ly >= 0.2 && ly <= 6.4) {
          if (loadedTape) {
            if (ly <= 1.7) {
              setPx(px, py, loadedTape.meta.stripe[0], loadedTape.meta.stripe[1], loadedTape.meta.stripe[2]);
            } else if (lx <= 1.8 || lx >= 10.4 || ly >= 5.6) {
              setPx(px, py, loadedTape.meta.shell[0], loadedTape.meta.shell[1], loadedTape.meta.shell[2]);
            } else {
              const dReelL = Math.hypot(lx - 4.0, ly - 3.6);
              const dReelR = Math.hypot(lx - 8.2, ly - 3.6);
              if (dReelL <= 1.45 || dReelR <= 1.45) {
                const spin = playing ? Math.floor(nowTime * 7) & 1 : 0;
                const spoke = ((Math.round(lx) + Math.round(ly) + spin) & 1) === 0;
                setPx(px, py, spoke ? 246 : 172, spoke ? 240 : 162, spoke ? 222 : 146);
              } else {
                setPx(px, py, 26, 20, 18);
              }
            }
          } else if (lx <= 1.5 || lx >= 10.7 || ly <= 0.9 || ly >= 5.7) {
            // Chrome deck bezel framing the empty single-tape slot.
            const c = rampColor(RAMP.cream, ly <= 0.9 ? 0.78 : 0.42);
            setPx(px, py, c[0], c[1], c[2]);
          } else if (ly >= 2.6 && ly <= 3.8 && lx >= 2.6 && lx <= 9.6) {
            // Recessed cassette insertion slit.
            setPx(px, py, 18, 14, 12);
          } else {
            setPx(px, py, 36, 30, 26);
          }
          continue;
        }
        // Mahogany cabinet wood body.
        const grain = (Math.floor(ly * 1.3) & 1) === 0 ? 0.68 : 0.56;
        const c = rampColor(RAMP.mahogany, grain);
        setPx(px, py, c[0], c[1], c[2]);
      }
    }

    // Floating pixel music notes (♪) or hot sparks rising from the radio.
    for (const note of radio.notes) {
      const nx = Math.round(note.x);
      const ny = Math.round(note.y);
      const col = note.hot ? FIRE_COLORS[note.life > 0.5 ? 9 : 7] : note.life > 0.5 ? "#ffe5a8" : "#d6a45c";
      pixel(nx, ny, col);
      pixel(nx - 1, ny, col);
      pixel(nx, ny - 1, col);
      pixel(nx, ny - 2, col);
      pixel(nx, ny - 3, col);
      pixel(nx + 1, ny - 3, col);
    }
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
    } else if (kind === "calendar") {
      gx0 = CALENDAR.x >> 1;
      gy0 = CALENDAR.y >> 1;
      gx1 = ((CALENDAR.x + CALENDAR.width) >> 1) - 1;
      gy1 = ((CALENDAR.y + CALENDAR.height) >> 1) - 1;
      inside = (gx, gy) => gx >= gx0 && gx <= gx1 && gy >= gy0 && gy <= gy1;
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
    // Holiday room decor, wall calendar, window, and seasonal weather behind interactive items.
    drawHolidayRoom(nowTime);
    // Inside the firebox, from the back wall forward: smoke, coal bed, back wood, sculpted flames, blue pyrolysis, front wood.
    drawSmoke(layers.smoke);
    cells(layers.bed, true);
    cells(layers.back, true);
    drawFlames(layers.flames, true);
    drawBluePyrolysis(layers.blue);
    cells(layers.front, true);
    cells(layers.floor, false);
    cells(layers.room, false);
    drawFlames(layers.outer, false);
    cells(layers.outline, false);
    cells(layers.sparks, false);
    cells(layers.water, false);
    cells(layers.steam, false);
    // Wall-mounted wooden cassette shelf under the window.
    drawTapeShelf(nowTime);
    // Angled vintage tabletop radio (in front of room & flames so it can be picked up even from inside the hearth).
    drawRadio(nowTime);
    // Loose or carried cassette tapes (drawn over the radio so dragging into the deck feels physical).
    drawLooseTapes(nowTime);
    // Hovered or spotlighted stations show a crisp 2x2-cell silhouette outline matching hovered wood.
    const activeStation =
      hovered?.type === "supply"
        ? hovered.kind
        : hovered?.type === "matches"
          ? "matches"
          : hovered?.type === "mug"
            ? "mug"
            : hovered?.type === "calendar"
              ? "calendar"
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
  const cycleHoliday = () => {
    holidayIndex = (holidayIndex + 1) % HOLIDAYS.length;
    const hol = currentHoliday();
    loadedTapeId = null;
    heldTape = null;
    shelfTapes = buildShelfTapes(hol.id);
    if (!paused) sound.play?.("page");
    const station = syncRadioAudio(false);
    say(`${hol.month} ${hol.day} · ${hol.name}. Radio tuned to ${station}.`);
    updateLabel();
    draw(time);
  };
  let lastMusicUi = "";
  let lastDeckUi = "";
  const syncMusicButton = () => {
    const enabled = sound.musicEnabled ? sound.musicEnabled() : true;
    const active = enabled && !paused && Boolean(sound.isRunning?.());
    if (musicButton) {
      const label = !enabled ? "Radio: Off" : active ? "Radio: On" : "Play radio";
      const key = `${label}|${active}`;
      if (key !== lastMusicUi) {
        lastMusicUi = key;
        musicButton.textContent = label;
        musicButton.setAttribute("aria-pressed", active ? "true" : "false");
        musicButton.classList?.toggle("is-active", active);
      }
    }
    const loaded = currentLoadedTape();
    const info = sound.nowPlaying?.();
    const deckText = loaded
      ? `Cassette deck (1 tape): ${loaded.meta.title}`
      : info
        ? `AM radio (${radioZonePlace(info.zone)}): ${info.title}${info.trackCount > 1 ? ` (${info.trackNumber}/${info.trackCount})` : ""}`
        : `AM radio (${radioZonePlace(radio.zone)}): ${sound.radioStationLabel?.() || "Blue Christmas"}`;
    const deckKey = `${deckText}|${Boolean(loaded)}`;
    if (deckKey !== lastDeckUi) {
      lastDeckUi = deckKey;
      if (deckReadout) {
        deckReadout.textContent = deckText;
        deckReadout.hidden = false;
      }
      if (ejectButton) {
        ejectButton.hidden = !loaded;
        if (loaded) ejectButton.textContent = `Eject "${loaded.meta.title}"`;
      }
    }
  };
  const toggleMusic = () => {
    if (paused) {
      say("Press Space on the scene to resume motion and audio.");
      syncMusicButton();
      return;
    }
    const enabled = sound.musicEnabled ? sound.musicEnabled() : true;
    const running = Boolean(sound.isRunning?.());
    const station = syncRadioAudio(false);
    if (enabled && !running) {
      sound.wake();
      sound.setMusicEnabled?.(true);
      say(`Radio on · ${station}.`);
    } else {
      const next = sound.setMusicEnabled ? sound.setMusicEnabled(!enabled) : !enabled;
      if (next) sound.wake();
      say(next ? `Radio on · ${station}.` : "Radio off.");
    }
    syncMusicButton();
  };
  if (musicButton) musicButton.addEventListener("click", toggleMusic);
  if (ejectButton) ejectButton.addEventListener("click", ejectLoadedTape);

  const updateLabel = () => {
    if (!labelBox) return;
    let text = "";
    const hol = currentHoliday();
    if (holdingMatch) text = "Holding match · click anywhere to strike (Esc to put back)";
    else if (holdingMug) text = pouring ? "Pouring water" : "Holding mug · press and hold to pour (Esc to set down)";
    else if (heldTape) {
      text = nearRadioForTape(heldTape.x, heldTape.y)
        ? `Cassette · drop "${heldTape.meta.title}" into radio`
        : `Carrying cassette · ${heldTape.meta.title} (drop on radio, shelf, or room)`;
    } else if (radio.held) {
      const loaded = currentLoadedTape();
      text = loaded
        ? `Carrying radio · Playing cassette "${loaded.meta.title}" (eject to tune AM stations)`
        : `Carrying radio · ${sound.radioStationLabel?.() || "AM Hearth"} (drop anywhere to tune)`;
    } else if (hovered?.type === "tape") {
      const hasLoaded = Boolean(currentLoadedTape());
      text = hasLoaded
        ? `Cassette · ${hovered.tape.meta.title} (click to swap into radio's 1 tape slot)`
        : `Cassette · ${hovered.tape.meta.title} (click or drop on radio to play)`;
    } else if (hovered?.type === "tape-slot") {
      text =
        hovered.tape.state === "loaded"
          ? `Tape shelf · click to eject "${hovered.tape.meta.title}" back to AM radio`
          : `Tape shelf · click to return "${hovered.tape.meta.title}"`;
    } else if (hovered?.type === "calendar") text = `Calendar · ${hol.month} ${hol.day} ${hol.name} (click to switch holiday)`;
    else if (hovered?.type === "radio") {
      const on = sound.musicEnabled ? sound.musicEnabled() : true;
      const loaded = currentLoadedTape();
      if (!on) {
        text = loaded
          ? `Radio · Off (1 cassette loaded: ${loaded.meta.title} · click to play)`
          : "Radio · Off (click to play, drag to tune AM zones)";
      } else if (loaded) {
        text = `Radio · Cassette deck (1/1): ${loaded.meta.title} (click to mute, E to eject, drag to move)`;
      } else {
        text = `Radio · ${sound.radioStationLabel?.() || "AM Hearth"} (click to mute, drag to tune zones)`;
      }
    } else if (hovered?.type === "matches") text = SPOTS.matches.label;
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
      stepHolidayWeather(elapsed);
      stepRadio(elapsed, time);
      stepTapes(elapsed);
      const events = [...fire.events(), ...mugEvents],
        state = fire.stats();
      sound.tick?.(events, state);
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
    if (heldTape) {
      hovered = { type: "tape", tape: heldTape };
      canvas.style.cursor = "grabbing";
      updateLabel();
      return;
    }
    if (radio.held) {
      hovered = { type: "radio" };
      canvas.style.cursor = "grabbing";
      updateLabel();
      return;
    }
    if (dragging !== null) {
      hovered = { type: "item", id: fire.held() };
      canvas.style.cursor = "grabbing";
      return;
    }
    const looseTape = point && !holdingMatch && !holdingMug ? hitLooseTape(point.x, point.y) : null;
    const shelfEntry = point && !holdingMatch && !holdingMug && !looseTape ? hitShelfEntry(point.x, point.y) : null;
    if (!point) hovered = null;
    else if (inBox(MUG, point.x, point.y)) hovered = { type: "mug" };
    else if (holdingMug) hovered = null;
    else if (inBox(MATCHBOX, point.x, point.y)) hovered = { type: "matches" };
    else if (!holdingMatch && hitRadio(point.x, point.y)) hovered = { type: "radio" };
    else if (looseTape) hovered = { type: "tape", tape: looseTape };
    else if (shelfEntry)
      hovered = shelfEntry.kind === "tape" ? { type: "tape", tape: shelfEntry.tape } : { type: "tape-slot", tape: shelfEntry.tape };
    else if (!holdingMatch && inBox(CALENDAR, point.x, point.y)) hovered = { type: "calendar" };
    else hovered = holdingMatch ? null : fire.hover(point.x, point.y);
    const tool = hovered?.type === "matches" || hovered?.type === "mug" || hovered?.type === "calendar" || hovered?.type === "tape-slot";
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
        if (!paused && water > 0) sound.play?.("pour");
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
      if (!paused) sound.play?.("strike");
      holdingMatch = false;
      say("You strike the match.");
    } else if (hitRadio(point.x, point.y)) {
      radio.held = true;
      radio.pointerId = event.pointerId;
      radio.downX = point.x;
      radio.downY = point.y;
      radio.lastX = point.x;
      radio.lastY = point.y;
      radio.lastMs = Date.now();
      radio.moved = false;
      radio.vx = 0;
      radio.vy = 0;
      radio.angVel = 0;
      canvas.setPointerCapture(event.pointerId);
    } else if (hitLooseTape(point.x, point.y) || hitShelfEntry(point.x, point.y)) {
      const loose = hitLooseTape(point.x, point.y);
      const entry = loose ? { kind: "tape", tape: loose } : hitShelfEntry(point.x, point.y);
      if (entry.kind === "slot") {
        returnTapeToShelf(entry.tape, true);
      } else {
        const tape = entry.tape;
        heldTape = tape;
        tape.state = "room";
        tape.pointerId = event.pointerId;
        tape.downX = point.x;
        tape.downY = point.y;
        tape.lastX = point.x;
        tape.lastY = point.y;
        tape.lastMs = Date.now();
        tape.moved = false;
        tape.vx = 0;
        tape.vy = 0;
        tape.angVel = 0;
        canvas.setPointerCapture(event.pointerId);
      }
    } else if (inBox(CALENDAR, point.x, point.y)) {
      cycleHoliday();
    } else if (fire.grab(point.x, point.y)) {
      dragging = event.pointerId;
      canvas.setPointerCapture(event.pointerId);
    }
    aim(point);
    refresh();
  });
  canvas.addEventListener("pointermove", (event) => {
    const point = scenePoint(event);
    if (heldTape && heldTape.pointerId === event.pointerId) {
      const nowMs = Date.now();
      const dt = Math.max(0.012, (nowMs - heldTape.lastMs) / 1000);
      if (!heldTape.moved && Math.hypot(point.x - heldTape.downX, point.y - heldTape.downY) >= 4) {
        heldTape.moved = true;
      }
      if (heldTape.moved) {
        const vx = clamp((point.x - heldTape.lastX) / dt, -520, 520);
        const vy = clamp((point.y - heldTape.lastY) / dt, -520, 520);
        heldTape.vx = heldTape.vx * 0.45 + vx * 0.55;
        heldTape.vy = heldTape.vy * 0.45 + vy * 0.55;
        heldTape.x = clamp(point.x, TAPE_HW + 2, W - TAPE_HW - 2);
        heldTape.y = clamp(point.y, TAPE_HH + 2, TAPE_FLOOR_Y);
        heldTape.angle = clamp(heldTape.vx * 0.0014, -0.6, 0.6);
      }
      heldTape.lastX = point.x;
      heldTape.lastY = point.y;
      heldTape.lastMs = nowMs;
    } else if (radio.held && radio.pointerId === event.pointerId) {
      const nowMs = Date.now();
      const dt = Math.max(0.012, (nowMs - radio.lastMs) / 1000);
      if (!radio.moved && Math.hypot(point.x - radio.downX, point.y - radio.downY) >= 4) {
        radio.moved = true;
      }
      if (radio.moved) {
        const vx = clamp((point.x - radio.lastX) / dt, -560, 560);
        const vy = clamp((point.y - radio.lastY) / dt, -560, 560);
        radio.vx = radio.vx * 0.45 + vx * 0.55;
        radio.vy = radio.vy * 0.45 + vy * 0.55;
        radio.x = clamp(point.x, radio.hw + 2, W - radio.hw - 2);
        radio.y = clamp(point.y, radio.hh + 2, RADIO_FLOOR_Y);
        radio.angle = clamp(radio.vx * 0.0012, -0.55, 0.55);
        syncRadioAudio(true);
      }
      radio.lastX = point.x;
      radio.lastY = point.y;
      radio.lastMs = nowMs;
    } else if (dragging === event.pointerId) {
      fire.drag(point.x, point.y);
    }
    aim(point);
    refresh();
  });
  canvas.addEventListener("pointerleave", () => {
    if (dragging !== null || radio.held || heldTape) return;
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
    if (heldTape && heldTape.pointerId === event.pointerId) {
      const tape = heldTape;
      const wasMoved = tape.moved;
      heldTape = null;
      tape.pointerId = null;
      if (!wasMoved) {
        loadTapeIntoRadio(tape);
      } else if (nearRadioForTape(tape.x, tape.y)) {
        loadTapeIntoRadio(tape);
      } else if (inBox(TAPE_BOX, tape.x, tape.y)) {
        returnTapeToShelf(tape, true);
      } else {
        tape.angVel = clamp(tape.vx * 0.03, -10, 10);
        if (Math.hypot(tape.vx, tape.vy) > 150 && !paused) sound.play?.("fling");
        say(`Set "${tape.meta.title}" cassette down.`);
      }
      aim(event.type === "pointercancel" ? null : scenePoint(event));
      refresh();
      return;
    }
    if (radio.held && radio.pointerId === event.pointerId) {
      const wasMoved = radio.moved;
      radio.held = false;
      radio.pointerId = null;
      if (!wasMoved) {
        toggleMusic();
      } else {
        radio.angVel = clamp(radio.vx * 0.025, -9, 9);
        if (Math.hypot(radio.vx, radio.vy) > 160 && !paused) sound.play?.("fling");
        syncRadioAudio(true);
      }
      aim(event.type === "pointercancel" ? null : scenePoint(event));
      refresh();
      return;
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
    if (event.key === "h" || event.key === "H") {
      event.preventDefault();
      cycleHoliday();
      return;
    }
    if ((event.key === "e" || event.key === "E") && currentLoadedTape()) {
      event.preventDefault();
      ejectLoadedTape();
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
  syncRadioAudio(false);
  if (paused) say("Motion is off to match your device setting. Press Space on the scene to play.");
  draw(time);
  syncAnimation();
}
