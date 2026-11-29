(function (global) {
  const MILESTONES = [25, 50, 75, 100];

  function computeDepthPercent(scrollY, viewportHeight, contentTop, contentHeight) {
    if (!Number.isFinite(contentHeight) || contentHeight <= 0) {
      return 0;
    }
    const visibleBottom = scrollY + viewportHeight;
    const progress = ((visibleBottom - contentTop) / contentHeight) * 100;
    return Math.max(0, Math.min(100, progress));
  }

  function createDepthTracker(onMilestone, milestones) {
    const thresholds = milestones || MILESTONES;
    const reached = new Set();

    return function update(depthPercent) {
      const fired = [];
      for (const threshold of thresholds) {
        if (depthPercent >= threshold && !reached.has(threshold)) {
          reached.add(threshold);
          fired.push(threshold);
          if (typeof onMilestone === "function") {
            onMilestone(threshold);
          }
        }
      }
      return fired;
    };
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { MILESTONES, computeDepthPercent, createDepthTracker };
  }

  if (typeof window === "undefined" || typeof document === "undefined") {
    return;
  }

  if (navigator.doNotTrack === "1" || window.doNotTrack === "1") {
    return;
  }

  function init() {
    const target = document.querySelector("article.post-content") || document.querySelector("main") || document.documentElement;
    if (!target) {
      return;
    }

    const path = window.location.pathname;
    const track = createDepthTracker(function (depth) {
      if (window.umami && typeof window.umami.track === "function") {
        window.umami.track("read-depth", { depth: depth, path: path });
      }
    });

    let scheduled = false;
    function measure() {
      scheduled = false;
      const rect = target.getBoundingClientRect();
      const contentTop = rect.top + window.scrollY;
      const depth = computeDepthPercent(window.scrollY, window.innerHeight, contentTop, rect.height);
      track(depth);
    }

    function schedule() {
      if (!scheduled) {
        scheduled = true;
        window.requestAnimationFrame(measure);
      }
    }

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    measure();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})(typeof window !== "undefined" ? window : globalThis);
