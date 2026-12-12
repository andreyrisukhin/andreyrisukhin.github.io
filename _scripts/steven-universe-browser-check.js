// Evaluate on /music/steven-universe/ at desktop (1440x900) and mobile (390x844) widths.
(() => {
  let checks = 0;
  const assert = (ok, msg) => {
    if (!ok) throw new Error(msg);
    checks++;
  };
  assert(document.querySelectorAll("h1").length === 1, "Single H1 title");
  assert(document.documentElement.scrollWidth <= innerWidth, "No horizontal overflow");
  const keyBtns = [...document.querySelectorAll("#su-key-bar .music-key-btn")];
  assert(keyBtns.length === 12, "12 major key buttons");
  const defBtn = document.querySelector('#su-key-bar .music-key-btn.is-default[data-tonic="7"]');
  assert(defBtn && defBtn.dataset.default === "true", "G major is marked as the default key");
  const bars = [...document.querySelectorAll("#su-grid .lib-bar")];
  assert(bars.length === 20, "Default Full Study shows 20 bars");
  assert(document.querySelector("#su-bpm-number").value === "116", "Default Steven Universe tempo is official 116 BPM");
  assert(document.querySelector("#su-click").getAttribute("aria-pressed") === "false", "Metronome click defaults off for official song sound");
  const slots = [...document.querySelectorAll("#su-rhythm-strip .lib-rhythm-cell")];
  assert(slots.length === 8, "8 eighth-note island-strum slots");
  assert(document.querySelector("#su-stradella-map svg"), "Stradella SVG renders");

  // Click bar 4 (Cm) and verify minor iv Stradella button highlight.
  bars[3].click();
  assert(document.querySelector("#su-active-detail").textContent.includes("Cm"), "Bar 4 shows borrowed iv (Cm)");
  assert(document.querySelectorAll("#su-stradella-map .lib-btn.is-bass").length === 1, "One active bass button");
  assert(document.querySelectorAll("#su-stradella-map .lib-btn.is-chord").length === 1, "One active chord button");

  // Transpose to F major (tonic 5, pilot key) and verify bar 1 becomes F and bar 4 becomes Bbm.
  const fBtn = keyBtns.find((b) => b.dataset.tonic === "5");
  fBtn.click();
  assert(document.querySelector("#su-grid .lib-bar__chord").textContent === "F", "Transposing to F updates bar 1");

  // Switch back to G major (tonic 7) and inspect Hero Tag (4 bars, including Bm7 counterbass & Gmaj7).
  keyBtns.find((b) => b.dataset.tonic === "7").click();
  document.querySelector('#su-sections [data-section="coda"]').click();
  const codaBars = [...document.querySelectorAll("#su-grid .lib-bar")];
  assert(codaBars.length === 4, "Hero Tag shows 4 bars");
  codaBars[3].click();
  assert(document.querySelector("#su-active-detail").textContent.includes("Bm"), "Bar 20 Gmaj7 uses G bass + Bm chord");
  document.querySelector('#su-sections [data-section="full"]').click();

  // Every segmented and toggle button must keep all 4 border sides.
  const borderButtons = document.querySelectorAll(".music-key-btn, .lib-tempo-preset, .music-toggle-btn, .lib-toggle-pill");
  const missingBorder = [...borderButtons].some((el) => {
    const cs = getComputedStyle(el);
    return [cs.borderTopWidth, cs.borderRightWidth, cs.borderBottomWidth, cs.borderLeftWidth].some((w) => w === "0px");
  });
  assert(!missingBorder, "All buttons retain 4-sided borders");

  // Touch target size check on primary play button.
  const playBtn = document.querySelector("#su-play");
  const playRect = playBtn.getBoundingClientRect();
  assert(playRect.height >= 44, "Play button meets 44px touch target");

  // Play must start immediately inside the tap gesture without disabling Play on soundfont download.
  playBtn.click();
  assert(playBtn.getAttribute("aria-pressed") === "true" && !playBtn.disabled, "Play starts immediately without blocking");
  playBtn.click();
  assert(playBtn.getAttribute("aria-pressed") === "false", "Stop returns Play button to idle");

  return { checks, width: innerWidth, result: "passed" };
})();
