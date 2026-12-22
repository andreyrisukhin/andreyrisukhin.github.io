// Inline reading enhancements for andreyrisukhin.github.io:
// 1. xkcd-style hover flavor-text underlines (.flavor-note / [data-flavor])
// 2. Wikipedia-style first-mention (i) bayan hover card with a rotating 3D B-system bayan
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else api.init(root.document);
})(typeof window !== "undefined" ? window : globalThis, function () {
  const NATURAL_PCS = new Set([0, 2, 4, 5, 7, 9, 11]);
  const BAYAN_WORD_RE = /\bbayan\b/i;
  const SKIP_TAGS = new Set([
    "A",
    "BUTTON",
    "CODE",
    "FIGCAPTION",
    "H1",
    "H2",
    "H3",
    "H4",
    "H5",
    "H6",
    "INPUT",
    "KBD",
    "NOSCRIPT",
    "PRE",
    "SCRIPT",
    "SELECT",
    "STYLE",
    "SVG",
    "TEXTAREA",
  ]);

  // Animated right-hand B-system triads + matching Stradella bass indices (purely visual)
  const PLAY_PHRASES = [
    { treble: [14, 26, 39], bass: [18, 28] },
    { treble: [16, 28, 41], bass: [20, 30] },
    { treble: [11, 23, 36], bass: [16, 26] },
    { treble: [18, 30, 42], bass: [22, 32] },
  ];

  const BAYAN_FACTS = [
    { label: "Right hand", value: "B-system · 5 rows" },
    { label: "Left hand", value: "Stradella bass & chords" },
    { label: "Voice", value: "Free reeds · bellows" },
    { label: "Range", value: "~5 octaves" },
  ];

  function resolveFlavorNote(el, isDark) {
    if (!el || !el.getAttribute) return "";
    const darkNote = el.getAttribute("data-flavor-dark");
    const lightNote = el.getAttribute("data-flavor") || "";
    return isDark && darkNote ? darkNote : lightNote;
  }

  function isMusicPath(pathname) {
    const p = String(pathname || "");
    return p === "/" || p === "/music" || p.startsWith("/music/");
  }

  // ---------- 3D B-system Bayan Geometry & Perspective Renderer ----------
  function vecSub(a, b) {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  }

  function vecCross(a, b) {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  }

  function vecNorm(v) {
    const len = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / len, v[1] / len, v[2] / len];
  }

  function vecDot(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }

  function rotatePoint(p, yaw, pitch) {
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    const x1 = p[0] * cy + p[2] * sy;
    const z1 = -p[0] * sy + p[2] * cy;
    const y2 = p[1] * cp - z1 * sp;
    const z2 = p[1] * sp + z1 * cp;
    return [x1, y2, z2];
  }

  function pushBox(faces, x0, x1, y0, y1, z0, z1, material) {
    const v = [
      [x0, y0, z1],
      [x1, y0, z1],
      [x1, y1, z1],
      [x0, y1, z1],
      [x0, y0, z0],
      [x1, y0, z0],
      [x1, y1, z0],
      [x0, y1, z0],
    ];
    // Outward CCW winding
    faces.push({ pts: [v[0], v[1], v[2], v[3]], mat: material, kind: "poly" }); // +Z front
    faces.push({ pts: [v[5], v[4], v[7], v[6]], mat: material, kind: "poly" }); // -Z back
    faces.push({ pts: [v[1], v[5], v[6], v[2]], mat: material, kind: "poly" }); // +X right
    faces.push({ pts: [v[4], v[0], v[3], v[7]], mat: material, kind: "poly" }); // -X left
    faces.push({ pts: [v[3], v[2], v[6], v[7]], mat: material, kind: "poly" }); // +Y top
    faces.push({ pts: [v[4], v[5], v[1], v[0]], mat: material, kind: "poly" }); // -Y bottom
  }

  function buildBayanGeometry(bellowsBreath, phraseIdx) {
    const faces = [];
    const halfBellows = 0.48 + bellowsBreath * 0.085;
    const activePhrase = phraseIdx >= 0 ? PLAY_PHRASES[phraseIdx % PLAY_PHRASES.length] : null;
    const activeTreble = new Set(activePhrase ? activePhrase.treble : []);
    const activeBass = new Set(activePhrase ? activePhrase.bass : []);

    // 1. Left-hand Stradella bass box
    const bx1 = -halfBellows;
    const bx0 = bx1 - 0.62;
    pushBox(faces, bx0, bx1, -0.84, 0.84, -0.5, 0.5, "body");
    // Recessed bass plate & leather wrist strap on outer -X face
    pushBox(faces, bx0 - 0.035, bx0, -0.68, 0.68, -0.34, 0.36, "plate");
    pushBox(faces, bx0 - 0.075, bx0 - 0.04, -0.78, 0.78, -0.36, -0.18, "strap");

    // Stradella left-hand button grid (6 rows x 10 cols) on -X face
    let bassIdx = 0;
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 10; c++) {
        const y = -0.55 + c * 0.122 + (r % 2) * 0.025;
        const z = -0.12 + r * 0.084;
        const pressed = activeBass.has(bassIdx);
        const landmark = r === 1 && (c === 2 || c === 5 || c === 8);
        faces.push({
          kind: "btn",
          pos: [bx0 - (pressed ? 0.035 : 0.056), y, z],
          normal: [-1, 0, 0],
          radius: 0.031,
          mat: pressed ? "accentBtn" : landmark ? "landmarkBtn" : "ivoryBtn",
        });
        bassIdx++;
      }
    }

    // 2. Pleated bellows (9 crisp V-folds across center)
    const folds = 9;
    const step = (halfBellows * 2) / folds;
    const yOut = 0.86;
    const yIn = 0.79;
    const zOut = 0.49;
    const zIn = 0.41;

    for (let i = 0; i < folds; i++) {
      const xa = -halfBellows + i * step;
      const xm = xa + step * 0.5;
      const xb = xa + step;
      // Front pleats (+Z)
      faces.push({
        kind: "poly",
        mat: "bellowsA",
        pts: [
          [xa, -yOut, zOut],
          [xm, -yIn, zIn],
          [xm, yIn, zIn],
          [xa, yOut, zOut],
        ],
      });
      faces.push({
        kind: "poly",
        mat: "bellowsB",
        pts: [
          [xm, -yIn, zIn],
          [xb, -yOut, zOut],
          [xb, yOut, zOut],
          [xm, yIn, zIn],
        ],
      });
      // Back pleats (-Z)
      faces.push({
        kind: "poly",
        mat: "bellowsB",
        pts: [
          [xm, -yIn, -zIn],
          [xa, -yOut, -zOut],
          [xa, yOut, -zOut],
          [xm, yIn, -zIn],
        ],
      });
      faces.push({
        kind: "poly",
        mat: "bellowsA",
        pts: [
          [xb, -yOut, -zOut],
          [xm, -yIn, -zIn],
          [xm, yIn, -zIn],
          [xb, yOut, -zOut],
        ],
      });
      // Top pleats (+Y)
      faces.push({
        kind: "poly",
        mat: "bellowsA",
        pts: [
          [xa, yOut, zOut],
          [xm, yIn, zIn],
          [xm, yIn, -zIn],
          [xa, yOut, -zOut],
        ],
      });
      faces.push({
        kind: "poly",
        mat: "bellowsB",
        pts: [
          [xm, yIn, zIn],
          [xb, yOut, zOut],
          [xb, yOut, -zOut],
          [xm, yIn, -zIn],
        ],
      });
      // Bottom pleats (-Y)
      faces.push({
        kind: "poly",
        mat: "bellowsB",
        pts: [
          [xm, -yIn, -zIn],
          [xa, -yOut, -zOut],
          [xa, -yOut, zOut],
          [xm, -yIn, zIn],
        ],
      });
      faces.push({
        kind: "poly",
        mat: "bellowsA",
        pts: [
          [xb, -yOut, -zOut],
          [xm, -yIn, -zIn],
          [xm, -yIn, zIn],
          [xb, -yOut, zOut],
        ],
      });
    }

    // Accent bellows frame trim collars
    pushBox(faces, bx1 - 0.04, bx1 + 0.02, -0.87, 0.87, -0.52, 0.52, "trim");
    pushBox(faces, halfBellows - 0.02, halfBellows + 0.04, -0.89, 0.89, -0.52, 0.52, "trim");

    // 3. Right-hand treble cabinet
    const tx0 = halfBellows;
    const tx1 = tx0 + 0.68;
    pushBox(faces, tx0, tx1, -0.96, 0.96, -0.53, 0.53, "body");
    // Raised grille frame on +Z face with vertical concert louvers
    pushBox(faces, tx0 + 0.06, tx1 - 0.08, -0.84, 0.84, 0.53, 0.59, "grille");
    for (let s = 0; s < 5; s++) {
      const gx = tx0 + 0.13 + s * 0.095;
      faces.push({
        kind: "poly",
        mat: "trim",
        pts: [
          [gx, -0.68, 0.596],
          [gx + 0.032, -0.68, 0.596],
          [gx + 0.032, 0.68, 0.596],
          [gx, 0.68, 0.596],
        ],
      });
    }

    // 4. Right-hand B-system stepped chromatic fingerboard projecting outward (+X) & forward (+Z)
    const fbX0 = tx1 - 0.06;
    const fbX1 = tx1 + 0.42;
    pushBox(faces, fbX0, fbX1, -0.92, 0.92, 0.04, 0.56, "plate");

    // 5-row staggered B-system chromatic button matrix on the angled front-right fingerboard
    // Authentic B-system semitone mapping: row steps +1 semitone, column steps +3 semitones.
    const fbNormal = vecNorm([0.55, 0, 0.84]);
    let trebleIdx = 0;
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 11; col++) {
        const pitchClass = (11 + row + col * 3) % 12;
        const isNatural = NATURAL_PCS.has(pitchClass);
        const pressed = activeTreble.has(trebleIdx);
        const lift = pressed ? 0.012 : 0.052;
        const x = fbX0 + 0.08 + row * 0.086 + fbNormal[0] * lift;
        const y = -0.74 + col * 0.144 + (row % 2) * 0.072;
        const z = 0.56 - row * 0.032 + fbNormal[2] * lift;
        faces.push({
          kind: "btn",
          pos: [x, y, z],
          normal: fbNormal,
          radius: 0.048,
          mat: pressed ? "accentBtn" : isNatural ? "ivoryBtn" : "ebonyBtn",
        });
        trebleIdx++;
      }
    }

    return faces;
  }

  function projectBayanFrame(opts) {
    const yaw = opts.yaw || 0;
    const pitch = opts.pitch || 0;
    const width = opts.width || 344;
    const height = opts.height || 176;
    const bellowsBreath = opts.bellowsBreath || 0;
    const phraseIdx = opts.phraseIdx ?? -1;

    const faces = buildBayanGeometry(bellowsBreath, phraseIdx);
    const camDist = 6.0;
    const focal = Math.min(width, height) * 2.12;
    const cx = width * 0.49;
    const cy = height * 0.48;
    const lightDir = vecNorm([0.52, 0.65, 0.85]);

    const items = [];
    for (let i = 0; i < faces.length; i++) {
      const f = faces[i];
      if (f.kind === "poly") {
        const rpts = f.pts.map((p) => rotatePoint(p, yaw, pitch));
        const e1 = vecSub(rpts[1], rpts[0]);
        const e2 = vecSub(rpts[2], rpts[0]);
        const n = vecNorm(vecCross(e1, e2));
        // View vector from face center to camera at [0, 0, camDist]
        const mx = (rpts[0][0] + rpts[1][0] + rpts[2][0] + rpts[3][0]) * 0.25;
        const my = (rpts[0][1] + rpts[1][1] + rpts[2][1] + rpts[3][1]) * 0.25;
        const mz = (rpts[0][2] + rpts[1][2] + rpts[2][2] + rpts[3][2]) * 0.25;
        const viewVec = vecNorm([-mx, -my, camDist - mz]);
        if (vecDot(n, viewVec) <= -0.02) continue;
        const shade = Math.max(0.24, Math.min(1, 0.36 + 0.64 * Math.max(0, vecDot(n, lightDir))));
        const screen = rpts.map((p) => {
          const s = focal / (camDist - p[2]);
          return [cx + p[0] * s, cy - p[1] * s];
        });
        items.push({ kind: "poly", z: mz, mat: f.mat, shade, pts: screen });
      } else {
        const rp = rotatePoint(f.pos, yaw, pitch);
        const rn = rotatePoint(f.normal, yaw, pitch);
        const viewVec = vecNorm([-rp[0], -rp[1], camDist - rp[2]]);
        const facing = vecDot(rn, viewVec);
        if (facing <= 0.04) continue;
        const s = focal / (camDist - rp[2]);
        const shade = Math.max(0.35, Math.min(1, 0.45 + 0.55 * Math.max(0, vecDot(rn, lightDir))));
        items.push({
          kind: "btn",
          z: rp[2] + 0.05,
          mat: f.mat,
          shade,
          x: cx + rp[0] * s,
          y: cy - rp[1] * s,
          rx: Math.max(1.2, f.radius * s * Math.max(0.35, facing)),
          ry: Math.max(1.2, f.radius * s),
        });
      }
    }

    items.sort((a, b) => a.z - b.z);
    return items;
  }

  function hexToRgb(str, fallback) {
    const m = String(str || "")
      .trim()
      .match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (!m) return fallback;
    const h = m[1].length === 3 ? m[1].replace(/(.)/g, "$1$1") : m[1];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }

  function shadeColor(rgb, factor) {
    const r = Math.max(0, Math.min(255, Math.round(rgb[0] * factor)));
    const g = Math.max(0, Math.min(255, Math.round(rgb[1] * factor)));
    const b = Math.max(0, Math.min(255, Math.round(rgb[2] * factor)));
    return `rgb(${r},${g},${b})`;
  }

  function readThemePalette(doc) {
    const el = doc.documentElement;
    const cs = doc.defaultView ? doc.defaultView.getComputedStyle(el) : null;
    const dark = el.getAttribute("data-theme") === "dark";
    const accent = hexToRgb(cs && cs.getPropertyValue("--color-accent"), dark ? [219, 182, 150] : [130, 79, 56]);
    const canvas = hexToRgb(cs && cs.getPropertyValue("--color-canvas"), dark ? [32, 29, 26] : [244, 239, 228]);
    const border = hexToRgb(cs && cs.getPropertyValue("--color-border"), dark ? [63, 56, 50] : [219, 208, 191]);
    return {
      dark,
      accent,
      canvas,
      border,
      body: dark ? [58, 50, 44] : [48, 40, 34],
      grille: dark ? [72, 62, 54] : [64, 53, 45],
      plate: dark ? [44, 38, 34] : [36, 30, 26],
      strap: dark ? [126, 92, 68] : [104, 64, 46],
      bellowsA: dark ? [216, 202, 180] : [248, 241, 228],
      bellowsB: dark ? [168, 152, 132] : [224, 211, 190],
      ivoryBtn: dark ? [242, 234, 222] : [252, 248, 239],
      ebonyBtn: dark ? [32, 27, 23] : [34, 28, 24],
      edge: dark ? "rgba(242,234,222,0.16)" : "rgba(38,33,27,0.18)",
    };
  }

  function renderBayanCanvas(canvas, state, doc) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(2, (doc.defaultView && doc.defaultView.devicePixelRatio) || 1);
    const w = canvas.clientWidth || 344;
    const h = canvas.clientHeight || 176;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const pal = readThemePalette(doc);
    const items = projectBayanFrame({
      yaw: state.yaw,
      pitch: state.pitch,
      width: w,
      height: h,
      bellowsBreath: state.breath,
      phraseIdx: state.phraseIdx,
    });

    // Subtle ground axis hairline (flat paper aesthetic, no drop shadow)
    ctx.strokeStyle = `rgba(${pal.border[0]},${pal.border[1]},${pal.border[2]},0.65)`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(w * 0.14, h * 0.9);
    ctx.lineTo(w * 0.86, h * 0.9);
    ctx.stroke();

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it.kind === "poly") {
        const base =
          it.mat === "trim"
            ? pal.accent
            : it.mat === "bellowsA"
              ? pal.bellowsA
              : it.mat === "bellowsB"
                ? pal.bellowsB
                : it.mat === "grille"
                  ? pal.grille
                  : it.mat === "plate"
                    ? pal.plate
                    : it.mat === "strap"
                      ? pal.strap
                      : pal.body;
        ctx.fillStyle = shadeColor(base, it.shade);
        ctx.strokeStyle = pal.edge;
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.moveTo(it.pts[0][0], it.pts[0][1]);
        for (let k = 1; k < it.pts.length; k++) ctx.lineTo(it.pts[k][0], it.pts[k][1]);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        const base = it.mat === "accentBtn" || it.mat === "landmarkBtn" ? pal.accent : it.mat === "ivoryBtn" ? pal.ivoryBtn : pal.ebonyBtn;
        ctx.fillStyle = shadeColor(base, it.mat === "accentBtn" ? 1 : it.shade);
        ctx.strokeStyle = it.mat === "ebonyBtn" ? "rgba(250,246,237,0.35)" : "rgba(38,33,27,0.45)";
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.ellipse(it.x, it.y, it.rx, it.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  // ---------- Viewport-Safe Popover Positioning ----------
  function positionPopover(popover, anchor, win) {
    const pad = 12;
    const gap = 8;
    const rect = anchor.getBoundingClientRect();
    const popRect = popover.getBoundingClientRect();
    const vw = win.innerWidth || 1024;
    const vh = win.innerHeight || 768;

    let left = rect.left + rect.width * 0.5 - popRect.width * 0.5;
    left = Math.max(pad, Math.min(vw - popRect.width - pad, left));

    let placement = "above";
    let top = rect.top - popRect.height - gap;
    if (top < pad && rect.bottom + gap + popRect.height <= vh - pad) {
      top = rect.bottom + gap;
      placement = "below";
    } else if (top < pad) {
      top = Math.max(pad, Math.min(vh - popRect.height - pad, rect.bottom + gap));
      placement = "below";
    }

    popover.setAttribute("data-placement", placement);
    popover.style.left = `${Math.round(left)}px`;
    popover.style.top = `${Math.round(top)}px`;
  }

  // ---------- First-Mention Bayan Annotator ----------
  function hasSkippedAncestor(node, stopAt) {
    let cur = node && node.parentElement;
    while (cur && cur !== stopAt) {
      if (SKIP_TAGS.has(cur.tagName)) return true;
      if (
        cur.hasAttribute("data-no-bayan-preview") ||
        cur.classList.contains("bayan-term") ||
        cur.classList.contains("bayan-card") ||
        cur.classList.contains("flavor-popover")
      ) {
        return true;
      }
      cur = cur.parentElement;
    }
    return false;
  }

  function makeBayanTrigger(doc) {
    const btn = doc.createElement("button");
    btn.type = "button";
    btn.className = "bayan-info-btn";
    btn.textContent = "i";
    btn.setAttribute("aria-label", "What is a bayan?");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-haspopup", "dialog");
    return btn;
  }

  function annotateFirstBayan(doc, opts) {
    const pathname = (opts && opts.pathname) || (doc.defaultView && doc.defaultView.location && doc.defaultView.location.pathname) || "";
    const triggers = [];

    // 1. Explicit [data-bayan-card] elements work on any page
    const explicit = doc.querySelectorAll("[data-bayan-card]");
    explicit.forEach((el) => {
      if (el.querySelector(".bayan-info-btn")) return;
      const btn = makeBayanTrigger(doc);
      el.appendChild(btn);
      triggers.push(btn);
    });
    if (triggers.length > 0 || isMusicPath(pathname)) return triggers;

    // 2. Automatic first mention in prose on non-music pages
    const scope = doc.getElementById("markdown-content") || doc.querySelector('[role="main"]') || doc.body;
    if (!scope || !doc.createTreeWalker) return triggers;

    const walker = doc.createTreeWalker(scope, 4 /* NodeFilter.SHOW_TEXT */);
    let node;
    while ((node = walker.nextNode())) {
      const text = node.nodeValue || "";
      if (!BAYAN_WORD_RE.test(text)) continue;
      if (hasSkippedAncestor(node, scope)) continue;

      const match = BAYAN_WORD_RE.exec(text);
      if (!match || !node.parentNode) continue;

      const before = text.slice(0, match.index);
      const word = match[0];
      const after = text.slice(match.index + word.length);

      const frag = doc.createDocumentFragment();
      if (before) frag.appendChild(doc.createTextNode(before));

      const wrap = doc.createElement("span");
      wrap.className = "bayan-term";
      wrap.appendChild(doc.createTextNode(word));
      const btn = makeBayanTrigger(doc);
      wrap.appendChild(btn);
      frag.appendChild(wrap);

      if (after) frag.appendChild(doc.createTextNode(after));
      node.parentNode.replaceChild(frag, node);
      triggers.push(btn);
      break;
    }

    return triggers;
  }

  // ---------- Main Initialization ----------
  function init(doc) {
    if (!doc || !doc.body) return;
    const win = doc.defaultView;
    const reducedMotion = !!(win && win.matchMedia && win.matchMedia("(prefers-reduced-motion: reduce)").matches);

    // 1. xkcd-style hover flavor-text controller
    const flavorEls = doc.querySelectorAll(".flavor-note, [data-flavor]");
    let flavorPop = null;
    let activeFlavor = null;
    let flavorHideTimer = null;

    function setNavbarMarkActive(on) {
      const mark = doc.querySelector(".dot-mark");
      if (mark) mark.classList.toggle("is-flavor-active", !!on);
    }

    function ensureFlavorPopover() {
      if (flavorPop) return flavorPop;
      flavorPop = doc.createElement("div");
      flavorPop.className = "inline-popover flavor-popover";
      flavorPop.id = "flavor-note-popover";
      flavorPop.setAttribute("role", "tooltip");
      flavorPop.innerHTML =
        '<div class="flavor-popover-head"><span class="flavor-popover-pip" aria-hidden="true"></span><span class="flavor-popover-label"></span></div>' +
        '<p class="flavor-popover-text"></p>';
      doc.body.appendChild(flavorPop);
      flavorPop.addEventListener("mouseenter", () => clearTimeout(flavorHideTimer));
      flavorPop.addEventListener("mouseleave", () => scheduleCloseFlavor());
      return flavorPop;
    }

    function openFlavor(el) {
      clearTimeout(flavorHideTimer);
      const pop = ensureFlavorPopover();
      const isDark = doc.documentElement.getAttribute("data-theme") === "dark";
      const note = resolveFlavorNote(el, isDark);
      if (!note) return;

      if (activeFlavor && activeFlavor !== el) {
        activeFlavor.classList.remove("is-open");
        activeFlavor.removeAttribute("aria-describedby");
      }
      activeFlavor = el;
      el.classList.add("is-open");
      el.setAttribute("aria-describedby", pop.id);

      const labelEl = pop.querySelector(".flavor-popover-label");
      const textEl = pop.querySelector(".flavor-popover-text");
      if (labelEl) labelEl.textContent = isDark ? "Night note" : "Margin note";
      if (textEl) textEl.textContent = note;

      pop.classList.add("is-open");
      positionPopover(pop, el, win);
      setNavbarMarkActive(true);
    }

    function closeFlavor() {
      clearTimeout(flavorHideTimer);
      if (activeFlavor) {
        activeFlavor.classList.remove("is-open");
        activeFlavor.removeAttribute("aria-describedby");
        activeFlavor = null;
      }
      if (flavorPop) flavorPop.classList.remove("is-open");
      setNavbarMarkActive(false);
    }

    function scheduleCloseFlavor() {
      clearTimeout(flavorHideTimer);
      flavorHideTimer = setTimeout(closeFlavor, 130);
    }

    flavorEls.forEach((el) => {
      if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "0");
      el.addEventListener("mouseenter", () => openFlavor(el));
      el.addEventListener("mouseleave", () => scheduleCloseFlavor());
      el.addEventListener("focus", () => openFlavor(el));
      el.addEventListener("blur", () => scheduleCloseFlavor());
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        if (activeFlavor === el) closeFlavor();
        else openFlavor(el);
      });
    });

    // 2. Wikipedia-style Bayan (i) hover preview card with rotating 3D model
    const bayanBtns = annotateFirstBayan(doc);
    let bayanCard = null;
    let activeBayanBtn = null;
    let bayanHideTimer = null;
    let rafId = null;
    let animStart = 0;

    const sceneState = {
      yaw: -0.34,
      pitch: 0.22,
      breath: 0,
      phraseIdx: 0,
      dragging: false,
      dragStartX: 0,
      dragStartY: 0,
      dragBaseYaw: -0.34,
      dragBasePitch: 0.22,
    };

    function ensureBayanCard() {
      if (bayanCard) return bayanCard;
      bayanCard = doc.createElement("aside");
      bayanCard.className = "inline-popover bayan-card";
      bayanCard.id = "bayan-preview-card";
      bayanCard.setAttribute("role", "dialog");
      bayanCard.setAttribute("aria-label", "Bayan overview");

      const factsHtml = BAYAN_FACTS.map((f) => `<div><dt>${f.label}</dt><dd>${f.value}</dd></div>`).join("");
      bayanCard.innerHTML =
        '<div class="bayan-card-stage">' +
        '  <canvas class="bayan-card-canvas" aria-label="Interactive rotating 3D model of a B-system bayan"></canvas>' +
        '  <span class="bayan-card-hint">Drag to rotate</span>' +
        "</div>" +
        '<div class="bayan-card-body">' +
        '  <div class="bayan-card-head">' +
        '    <h3 class="bayan-card-title">Bayan</h3>' +
        '    <span class="bayan-card-sub">баян · button accordion</span>' +
        "  </div>" +
        '  <p class="bayan-card-tldr">A Russian chromatic button accordion with buttons on both hands instead of piano keys, packing a wider pitch range into a compact span.</p>' +
        `  <dl class="bayan-card-facts">${factsHtml}</dl>` +
        '  <div class="bayan-card-foot">' +
        '    <a href="/music/">Bayan notebook →</a>' +
        '    <a href="/music/bayan-simulator/">Try keyboard →</a>' +
        "  </div>" +
        "</div>";

      doc.body.appendChild(bayanCard);

      const stage = bayanCard.querySelector(".bayan-card-stage");
      const canvas = bayanCard.querySelector(".bayan-card-canvas");

      bayanCard.addEventListener("mouseenter", () => clearTimeout(bayanHideTimer));
      bayanCard.addEventListener("mouseleave", () => {
        if (!sceneState.dragging) scheduleCloseBayan();
      });

      stage.addEventListener("pointerdown", (e) => {
        sceneState.dragging = true;
        sceneState.dragStartX = e.clientX;
        sceneState.dragStartY = e.clientY;
        sceneState.dragBaseYaw = sceneState.yaw;
        sceneState.dragBasePitch = sceneState.pitch;
        if (stage.setPointerCapture) stage.setPointerCapture(e.pointerId);
      });

      stage.addEventListener("pointermove", (e) => {
        if (!sceneState.dragging) return;
        sceneState.yaw = sceneState.dragBaseYaw + (e.clientX - sceneState.dragStartX) * 0.012;
        sceneState.pitch = Math.max(-0.75, Math.min(0.75, sceneState.dragBasePitch + (e.clientY - sceneState.dragStartY) * 0.01));
        renderBayanCanvas(canvas, sceneState, doc);
      });

      const endDrag = (e) => {
        if (!sceneState.dragging) return;
        sceneState.dragging = false;
        if (stage.releasePointerCapture) {
          try {
            stage.releasePointerCapture(e.pointerId);
          } catch (_) {}
        }
      };
      stage.addEventListener("pointerup", endDrag);
      stage.addEventListener("pointercancel", endDrag);

      return bayanCard;
    }

    function stopBayanLoop() {
      if (rafId !== null && win && win.cancelAnimationFrame) {
        win.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function startBayanLoop() {
      stopBayanLoop();
      const canvas = bayanCard && bayanCard.querySelector(".bayan-card-canvas");
      if (!canvas) return;
      if (reducedMotion) {
        sceneState.breath = 0;
        sceneState.phraseIdx = 0;
        renderBayanCanvas(canvas, sceneState, doc);
        return;
      }
      animStart = performance.now();
      let prev = animStart;
      const tick = (now) => {
        const dt = Math.min(0.05, (now - prev) / 1000);
        prev = now;
        const elapsed = (now - animStart) / 1000;
        if (!sceneState.dragging) {
          sceneState.yaw += dt * 0.48;
          sceneState.breath = Math.sin(elapsed * 1.15);
          sceneState.phraseIdx = Math.floor(elapsed / 1.35) % PLAY_PHRASES.length;
        }
        renderBayanCanvas(canvas, sceneState, doc);
        rafId = win.requestAnimationFrame(tick);
      };
      rafId = win.requestAnimationFrame(tick);
    }

    function openBayan(btn) {
      clearTimeout(bayanHideTimer);
      closeFlavor();
      const card = ensureBayanCard();
      if (activeBayanBtn && activeBayanBtn !== btn) {
        activeBayanBtn.classList.remove("is-open");
        activeBayanBtn.setAttribute("aria-expanded", "false");
      }
      activeBayanBtn = btn;
      btn.classList.add("is-open");
      btn.setAttribute("aria-expanded", "true");
      card.classList.add("is-open");
      positionPopover(card, btn, win);
      startBayanLoop();
    }

    function closeBayan() {
      clearTimeout(bayanHideTimer);
      stopBayanLoop();
      if (activeBayanBtn) {
        activeBayanBtn.classList.remove("is-open");
        activeBayanBtn.setAttribute("aria-expanded", "false");
        activeBayanBtn = null;
      }
      if (bayanCard) bayanCard.classList.remove("is-open");
    }

    function scheduleCloseBayan() {
      clearTimeout(bayanHideTimer);
      bayanHideTimer = setTimeout(closeBayan, 180);
    }

    bayanBtns.forEach((btn) => {
      btn.addEventListener("mouseenter", () => openBayan(btn));
      btn.addEventListener("mouseleave", () => scheduleCloseBayan());
      btn.addEventListener("focus", () => openBayan(btn));
      btn.addEventListener("blur", (e) => {
        if (bayanCard && e.relatedTarget && bayanCard.contains(e.relatedTarget)) return;
        scheduleCloseBayan();
      });
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (activeBayanBtn === btn) closeBayan();
        else openBayan(btn);
      });
    });

    // Global dismissal & repositioning
    doc.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeFlavor();
        closeBayan();
      }
    });

    doc.addEventListener("click", (e) => {
      if (activeFlavor && flavorPop && !flavorPop.contains(e.target) && !activeFlavor.contains(e.target)) {
        closeFlavor();
      }
      if (activeBayanBtn && bayanCard && !bayanCard.contains(e.target) && e.target !== activeBayanBtn) {
        closeBayan();
      }
    });

    if (win) {
      const reposition = () => {
        if (activeFlavor && flavorPop) positionPopover(flavorPop, activeFlavor, win);
        if (activeBayanBtn && bayanCard) positionPopover(bayanCard, activeBayanBtn, win);
      };
      win.addEventListener("scroll", reposition, { passive: true });
      win.addEventListener("resize", reposition, { passive: true });

      // Live re-tint when light/dark theme flips while a popover is open
      if (typeof MutationObserver !== "undefined") {
        const themeObs = new MutationObserver(() => {
          if (activeFlavor) openFlavor(activeFlavor);
          if (activeBayanBtn && bayanCard) {
            const canvas = bayanCard.querySelector(".bayan-card-canvas");
            if (canvas) renderBayanCanvas(canvas, sceneState, doc);
          }
        });
        themeObs.observe(doc.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      }
    }
  }

  return {
    BAYAN_FACTS,
    PLAY_PHRASES,
    annotateFirstBayan,
    buildBayanGeometry,
    init,
    isMusicPath,
    projectBayanFrame,
    resolveFlavorNote,
  };
});
