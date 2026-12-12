// Evaluate on /music/libertango/ at desktop (1440x900) and mobile (390x844) widths.
(() => {
  let checks = 0;
  const assert = (ok, msg) => {
    if (!ok) throw new Error(msg);
    checks++;
  };
  assert(document.querySelectorAll("h1").length === 1, "Single H1 title");
  assert(document.documentElement.scrollWidth <= innerWidth, "No horizontal overflow");
  const keyBtns = [...document.querySelectorAll("#lib-key-bar .music-key-btn")];
  assert(keyBtns.length === 12, "12 minor key buttons");
  const defBtn = document.querySelector('#lib-key-bar .music-key-btn.is-default[data-tonic="9"]');
  assert(defBtn && defBtn.dataset.default === "true", "A minor is marked as the default key");
  const bars = [...document.querySelectorAll("#lib-grid .lib-bar")];
  assert(bars.length === 24, "Default Full A + B shows 24 bars");
  assert(document.querySelector("#lib-bpm-number").value === "120", "Default Libertango tempo is official 120 BPM");
  assert(document.querySelector("#lib-click").getAttribute("aria-pressed") === "false", "Metronome click defaults off for official song sound");
  const slots = [...document.querySelectorAll("#lib-rhythm-strip .lib-rhythm-cell")];
  assert(slots.length === 8, "8 eighth-note rhythm slots");
  assert(document.querySelector("#lib-stradella-map svg"), "Stradella SVG renders");

  // Click bar 11 (index 10, F#dim7) and verify counterbass + symmetrical Ad7 highlight.
  bars[10].click();
  assert(document.querySelector("#lib-active-detail").textContent.includes("Ad7"), "Bar 11 shows symmetrical Ad7 shortcut");
  assert(document.querySelectorAll("#lib-stradella-map .lib-btn.is-bass").length === 1, "One active bass button");
  assert(document.querySelectorAll("#lib-stradella-map .lib-btn.is-chord").length === 1, "One active chord button");
  assert(document.querySelectorAll("#lib-stradella-map .lib-btn__finger-text").length === 2, "Finger badges render on active bass and chord");
  assert(document.querySelector("#lib-transition-detail").textContent.includes("Next move"), "Next-bar transition guidance renders");
  // Toggle fingering off and back on.
  document.querySelector("#lib-fingering").click();
  assert(document.querySelectorAll("#lib-stradella-map .lib-btn__finger-text").length === 0, "Fingering toggle hides finger badges");
  document.querySelector("#lib-fingering").click();
  assert(document.querySelectorAll("#lib-stradella-map .lib-btn__finger-text").length === 2, "Fingering toggle restores finger badges");

  // Transpose to D minor (tonic 2) and verify bar 1 becomes Dm.
  const dmBtn = keyBtns.find((b) => b.dataset.tonic === "2");
  dmBtn.click();
  assert(document.querySelector("#lib-grid .lib-bar__chord").textContent === "Dm", "Transposing to Dm updates bar 1");

  // Switch back to A minor (tonic 9) and Bridge section.
  keyBtns.find((b) => b.dataset.tonic === "9").click();
  document.querySelector('#lib-sections [data-section="b"]').click();
  assert(document.querySelectorAll("#lib-grid .lib-bar").length === 8, "Bridge shows 8 bars");
  document.querySelector('#lib-sections [data-section="full"]').click();

  // Every segmented and toggle button must keep all 4 border sides (no 3-sided hover frames).
  const borderButtons = document.querySelectorAll(".music-key-btn, .lib-tempo-preset, .music-toggle-btn, .lib-toggle-pill");
  const missingBorder = [...borderButtons].some((el) => {
    const cs = getComputedStyle(el);
    return [cs.borderTopWidth, cs.borderRightWidth, cs.borderBottomWidth, cs.borderLeftWidth].some((w) => w === "0px");
  });
  assert(!missingBorder, "All buttons retain 4-sided borders");

  // Touch target size check on primary play button.
  const playBtn = document.querySelector("#lib-play");
  const playRect = playBtn.getBoundingClientRect();
  assert(playRect.height >= 44, "Play button meets 44px touch target");

  // Play must start immediately inside the tap gesture without disabling Play on soundfont download.
  playBtn.click();
  assert(playBtn.getAttribute("aria-pressed") === "true" && !playBtn.disabled, "Play starts immediately without blocking");
  playBtn.click();
  assert(playBtn.getAttribute("aria-pressed") === "false", "Stop returns Play button to idle");

  return { checks, width: innerWidth, result: "passed" };
})();
