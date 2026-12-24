---
permalink: /sw.js
sitemap: false
---
/* Bayan notebook service worker.
 * Scope: /music/. Other routes pass through to the network.
 * Cache key embeds the Jekyll build time so each rebuild invalidates the
 * precache; the browser refetches sw.js on every PWA launch and the new
 * SW takes over after the user closes all open windows or accepts the
 * "new version available" prompt surfaced by pwa.liquid.
 */

const VERSION = '{{ site.time | date: "%s" }}';
const CACHE_STATIC = 'music-pwa-static-' + VERSION;
const CACHE_RUNTIME = 'music-pwa-runtime-' + VERSION;

const PRECACHE_URLS = [
  '/music/',
  '/music/workbench/',
  '/music/scales/',
  '/music/build/',
  '/music/blues/',
  '/music/chord-recognizer/',
  '/music/stradella/',
  '/music/exercises/',
  '/music/libertango/',
  '/music/steven-universe/',
  '/music/bass-patterns/',
  '/music/chords/',
  '/music/intervals/',
  '/music/songs/',
  '/music/sheet/open/',
  '/music/sheet/hidden-truth/',
  '/music/sheet/hidden-truth-faithful/',
  '/music/sheet/hidden-truth-lean/',
  '/music/sheet/hidden-truth-full/',
  '/assets/music/sheet-music/hidden-truth/hidden-truth.musicxml',
  '/assets/music/sheet-music/hidden-truth/hidden-truth-faithful.musicxml',
  '/assets/music/sheet-music/hidden-truth/hidden-truth-lean.musicxml',
  '/assets/music/sheet-music/hidden-truth/hidden-truth-full.musicxml',
  '/assets/music/sheet-music/hidden-truth/hidden-truth-faithful.mid',
  '/assets/music/sheet-music/hidden-truth/hidden-truth-lean.mid',
  '/assets/music/sheet-music/hidden-truth/hidden-truth-full.mid',
  '/assets/music/sheet-music/hidden-truth/comparison.html',
  '/music/sheet/into-the-unknown/',
  '/music/sheet/cogwork-dancers/',
  '/music/sheet/reclaiming-entropy/',
  '/music/sheet/winterbliss/',
  '/music/sheet/reconstructing-more-science/',
  '/music/sheet/senorita/',
  '/music/sheet/new-math/',
  '/music/sheet/the-vatican-rag/',
  '/music/sheet/we-will-all-go-together/',
  '/music/sheet/we-will-all-go-together-bayan/',

  '/manifest.webmanifest',
  '/assets/img/pwa/icon-192.png',
  '/assets/img/pwa/icon-512.png',
  '/assets/img/pwa/apple-touch-icon-180.png',

  '/assets/js/vendor/tonal.min.js',
  '/assets/js/vendor/abcjs-basic-min.js',
  '/assets/js/vendor/soundfont-player.min.js',
  '/assets/js/vendor/opensheetmusicdisplay.min.js',
  '/assets/js/theme.js',
  '/assets/js/creative-paper.js',
  '/assets/js/vanilla-back-to-top.min.js',
  '/assets/js/vendor/jquery.min.js',
  '/assets/js/bootstrap.bundle.min.js',
  '/assets/css/bootstrap.min.css',

  '/assets/js/music/common.js',
  '/assets/js/music/quick-chord.js',
  '/assets/js/music/bayan-keyboard.js',
  '/assets/js/tactus/audio.js',
  '/assets/js/tactus/loop-player.js',
  '/assets/js/music/chord-name.js',
  '/assets/js/music/stradella-data.js',
  '/assets/js/music/stradella-recipe.js',
  '/assets/js/workbench/classify.js',
  '/assets/js/workbench/model.js',
  '/assets/js/workbench/session.js',
  '/assets/js/workbench/player.js',
  '/assets/js/workbench/diagrams.js',
  '/assets/js/workbench/harmony.js',
  '/assets/js/workbench/notation.js',
  '/assets/js/workbench/stradella.js',
  '/assets/js/workbench/voicings.js',
  '/assets/js/workbench/hands.js',
  '/assets/js/workbench/chord-grid.js',
  '/assets/js/workbench/composer.js',
  '/assets/js/workbench/main.js',
  '/assets/js/workbench/workspaces.js',
  '/assets/js/bass-patterns/model.js',
  '/assets/js/bass-patterns/storage.js',
  '/assets/js/bass-patterns/player.js',
  '/assets/js/bass-patterns/staff.js',
  '/assets/js/bass-patterns/main.js',
  '/assets/css/bass-patterns.css',

  '/assets/js/blues/main.js',
  '/assets/js/chord-recognizer/main.js',
  '/assets/js/stradella/main.js',
  '/assets/js/music-build/main.js',
  '/assets/js/music-build/charts.js',
  '/assets/js/music-exercises/main.js',
  '/assets/js/libertango/data.js',
  '/assets/js/libertango/main.js',
  '/assets/js/steven-universe/data.js',
  '/assets/js/steven-universe/main.js',
  '/assets/js/music-songs/main.js',
  '/assets/js/music-songs/library.js',
  '/assets/js/music-songs/sync.js',

  '/assets/js/sheet-music/osmd-bridge.js',
  '/assets/js/sheet-music/chord-inspector.js',
  '/assets/js/sheet-music/stradella-overlay.js',
  '/assets/js/sheet-music/study-model.js',
  '/assets/js/sheet-music/study.js',
  '/assets/js/sheet-music/practice-timeline.js',
  '/assets/js/sheet-music/practice-player.js',
  '/assets/js/sheet-music/score.js',
  '/assets/js/sheet-music/transport.js',
  '/assets/js/sheet-music/playback.js',
  '/assets/js/sheet-music/playhead.js',
  '/assets/js/sheet-music/transpose.js',
  '/assets/js/sheet-music/page.js',
  '/assets/js/sheet-music/excerpts.js',
  '/assets/js/sheet-music/spotlight.js',
  '/assets/js/sheet-music/fingerings.js',
  '/assets/js/sheet-music/local-file.js',
  '/assets/js/sheet-music/correction-model.js',
  '/assets/js/sheet-music/corrections.js',
  '/assets/js/sheet-music/practice-inspector.js',
  '/assets/js/sheet-music/dev-annotator.css',

  '/assets/css/main.css',
  '/assets/css/creative.css',
];

const RUNTIME_CDN_HOSTS = [
  'cdn.jsdelivr.net',
  'cdnjs.cloudflare.com',
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  'gleitz.github.io',
];

const ANALYTICS_HOSTS = [
  'www.googletagmanager.com',
  'www.google-analytics.com',
  'rum.cronitor.io',
  'api.pirsch.io',
  'openpanel.dev',
  'd1bxh8uas1mnw7.cloudfront.net',
  'badge.dimensions.ai',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_STATIC).then((cache) =>
      Promise.all(
        PRECACHE_URLS.map((url) =>
          cache
            .add(new Request(url, { cache: 'reload' }))
            .catch(() => undefined),
        ),
      ),
    ),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    Promise.all([
      caches.keys().then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('music-pwa-') && k !== CACHE_STATIC && k !== CACHE_RUNTIME)
            .map((k) => caches.delete(k)),
        ),
      ),
      self.clients.claim(),
    ]),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

function isMusicScope(url) {
  return url.origin === self.location.origin && url.pathname.startsWith('/music/');
}

function isPrecached(url) {
  return url.origin === self.location.origin && PRECACHE_URLS.includes(url.pathname);
}

function isMusicAsset(url) {
  if (url.origin !== self.location.origin) return false;
  return (
    // Include the page shell, not only music modules. A music page must still
    // initialize its theme, navigation, and controls when opened offline.
    /^\/assets\/(js|css|fonts|webfonts)\//.test(url.pathname) ||
    url.pathname.startsWith('/assets/music/') ||
    url.pathname.startsWith('/assets/img/pwa/')
  );
}

function isRuntimeCdn(url) {
  return RUNTIME_CDN_HOSTS.includes(url.host);
}

function isAnalytics(url) {
  return ANALYTICS_HOSTS.includes(url.host);
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE_STATIC);
  try {
    const fresh = await fetch(request);
    if (fresh && fresh.ok) {
      cache.put(request, fresh.clone()).catch(() => undefined);
    }
    return fresh;
  } catch (_) {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    if (request.mode === 'navigate') {
      const fallback = await cache.match('/music/');
      if (fallback) return fallback;
    }
    throw _;
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  const fresh = await fetch(request);
  if (fresh && fresh.ok) {
    cache.put(request, fresh.clone()).catch(() => undefined);
  }
  return fresh;
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((res) => {
      if (res && res.ok) cache.put(request, res.clone()).catch(() => undefined);
      return res;
    })
    .catch(() => undefined);
  if (cached) return cached;
  // An uncached ?v= or content-hash URL is a new version, so wait for the
  // network. The precache stores bare paths; use them only offline.
  const fresh = await network;
  if (fresh) return fresh;
  const offline = isPrecached(new URL(request.url)) ? await cache.match(request, { ignoreSearch: true }) : undefined;
  return offline || Response.error();
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  if (isAnalytics(url)) return;

  if (req.mode === 'navigate') {
    if (isMusicScope(url)) {
      event.respondWith(networkFirst(req));
    }
    return;
  }

  if (isPrecached(url) || url.pathname === '/assets/css/main.css') {
    event.respondWith(staleWhileRevalidate(req, CACHE_STATIC));
    return;
  }

  // Score files keep the same path when a score is revised, so a cached copy
  // would outlive the edit. Revalidate them with the server (bypassing the
  // browser's HTTP cache too) and use the cache only offline.
  if (url.origin === self.location.origin && url.pathname.startsWith('/assets/music/sheet-music/')) {
    event.respondWith(networkFirst(new Request(req, { cache: 'no-cache' })));
    return;
  }

  if (isMusicAsset(url)) {
    if (url.pathname.startsWith('/assets/js/vendor/') || url.pathname.startsWith('/assets/img/pwa/')) {
      event.respondWith(cacheFirst(req, CACHE_STATIC));
    } else {
      event.respondWith(staleWhileRevalidate(req, CACHE_STATIC));
    }
    return;
  }

  if (isRuntimeCdn(url)) {
    event.respondWith(staleWhileRevalidate(req, CACHE_RUNTIME));
    return;
  }
});
