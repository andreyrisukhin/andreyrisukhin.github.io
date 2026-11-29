(function (global) {
  const MILESTONES = [25, 50, 75, 100];
  const TIME_MILESTONES = [30, 60, 180, 300];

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

  function createAttentionTracker(onMilestone, milestones) {
    const thresholds = milestones || TIME_MILESTONES;
    const reached = new Set();
    let activeSeconds = 0;

    return {
      tick: function (deltaSeconds, isVisible) {
        if (!isVisible || !Number.isFinite(deltaSeconds) || deltaSeconds <= 0) {
          return [];
        }
        activeSeconds += deltaSeconds;
        const fired = [];
        for (const threshold of thresholds) {
          if (activeSeconds >= threshold && !reached.has(threshold)) {
            reached.add(threshold);
            fired.push(threshold);
            if (typeof onMilestone === "function") {
              onMilestone(threshold);
            }
          }
        }
        return fired;
      },
      elapsed: function () {
        return activeSeconds;
      },
      done: function () {
        return reached.size >= thresholds.length;
      },
    };
  }

  function classifyOutboundLink(href, currentOrigin) {
    if (!href || typeof href !== "string") {
      return null;
    }
    let parsed;
    try {
      parsed = new URL(href, currentOrigin);
    } catch (_) {
      return null;
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    if (parsed.origin === currentOrigin) {
      return null;
    }
    return {
      host: parsed.hostname,
      target: parsed.origin + parsed.pathname,
    };
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      MILESTONES,
      TIME_MILESTONES,
      computeDepthPercent,
      createDepthTracker,
      createAttentionTracker,
      classifyOutboundLink,
    };
  }

  if (typeof window === "undefined" || typeof document === "undefined") {
    return;
  }

  if (navigator.doNotTrack === "1" || window.doNotTrack === "1") {
    return;
  }

  function trackEvent(name, payload) {
    if (window.umami && typeof window.umami.track === "function") {
      window.umami.track(name, payload);
    }
  }

  function initOutboundClicks(path) {
    document.addEventListener(
      "click",
      function (event) {
        const link = event.target && event.target.closest ? event.target.closest("a[href]") : null;
        if (!link) {
          return;
        }
        const outbound = classifyOutboundLink(link.getAttribute("href"), window.location.origin);
        if (outbound) {
          trackEvent("outbound-click", {
            host: outbound.host,
            target: outbound.target,
            path: path,
          });
        }
      },
      { passive: true }
    );
  }

  function initPostReading(target, path) {
    const trackDepth = createDepthTracker(function (depth) {
      trackEvent("read-depth", { depth: depth, path: path });
    });

    let scheduled = false;
    function measure() {
      scheduled = false;
      const rect = target.getBoundingClientRect();
      const contentTop = rect.top + window.scrollY;
      const depth = computeDepthPercent(window.scrollY, window.innerHeight, contentTop, rect.height);
      trackDepth(depth);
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

    const attention = createAttentionTracker(function (seconds) {
      trackEvent("read-time", { seconds: seconds, path: path });
    });

    let lastTick = Date.now();
    const intervalId = window.setInterval(function () {
      const now = Date.now();
      const delta = (now - lastTick) / 1000;
      lastTick = now;
      attention.tick(delta, document.visibilityState === "visible");
      if (attention.done()) {
        window.clearInterval(intervalId);
      }
    }, 5000);

    document.addEventListener("visibilitychange", function () {
      lastTick = Date.now();
    });
  }

  function init() {
    const path = window.location.pathname;
    initOutboundClicks(path);

    const postContent = document.querySelector("article.post-content");
    if (postContent) {
      initPostReading(postContent, path);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})(typeof window !== "undefined" ? window : globalThis);
