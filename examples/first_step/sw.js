// Service worker for First Step Planner. Only the explicitly listed static
// assets and reviewed public rule pack are cached. Personal selections live in
// page memory and are never written to any cache.

const CACHE_NAME = "first-step-planner-v8";

const CACHE_ALLOWLIST = [
  "./",
  "./index.html",
  "./styles.css",
  "./assistant.css",
  "./manifest.webmanifest",
  "./icons/icon.svg",
  "./icons/icon-maskable.svg",
  "./js/app.js",
  "./js/i18n.js",
  "./js/rules.js",
  "./js/issuance.js",
  "./js/solver.js",
  "./js/plan.js",
  "./js/visit.js",
  "./js/desk.js",
  "./js/sites.js",
  "./js/handoff.js",
  "./js/print.js",
  "./js/rehearsal.js",
  "./js/voice.js",
  "./js/lab.js",
  "./js/translations.js",
  "./js/rules-replay.js",
  "./js/help.js",
  "./js/reminders.js",
  "./js/selftest.js",
  "./site.js",
  "./site-actions.js",
  "./agent-manifest.json",
  "./first_step_planner.network.json",
  "./links.json",
];

const ALLOWED_PATHS = new Set(CACHE_ALLOWLIST.map(path => new URL(path, self.location.href).pathname));

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(CACHE_ALLOWLIST)).catch(() => undefined),
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)),
    )).then(() => self.clients.claim()),
  );
});

self.addEventListener("message", event => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (!ALLOWED_PATHS.has(url.pathname)) return;
  event.respondWith(
    caches.open(CACHE_NAME).then(async cache => {
      const cached = await cache.match(url.pathname);
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response && response.ok) cache.put(url.pathname, response.clone());
        return response;
      } catch (error) {
        if (request.mode === "navigate") {
          const fallback = await cache.match(new URL("./index.html", self.location.href).pathname);
          if (fallback) return fallback;
        }
        throw error;
      }
    }),
  );
});
