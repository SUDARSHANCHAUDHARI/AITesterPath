// Service worker: keeps the site usable offline.
//
// Strategy: stale-while-revalidate for same-origin GET requests. A cached copy is served
// at once and refreshed in the background; anything not cached yet comes from the network
// and is saved for next time. Requests to other origins are never touched.
//
// Bump CACHE when PRECACHE changes so old caches are removed on activate.

const CACHE = "atp-v2";
const CACHE_PREFIX = "atp-";

// Paths are relative to this file, so the site works under a subpath and on its own domain.
const PRECACHE = [
  "./",
  "index.html",
  "start-here.html",
  "privacy.html",
  "practice.html",
  "glossary.html",
  "flashcards.html",
  "mock.html",
  "chapters/ch1.html",
  "chapters/ch2.html",
  "chapters/ch3.html",
  "chapters/ch4.html",
  "chapters/ch5.html",
  "chapters/ch6.html",
  "chapters/ch7.html",
  "css/style.css",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "js/sw-register.js",
  "js/progress.js",
  "js/quiz.js",
  "js/glossary.js",
  "js/flashcards.js",
  "js/mock.js",
  "data/syllabus.json",
  "data/glossary.json",
  "data/questions/ch1.json",
  "data/questions/ch2.json",
  "data/questions/ch3.json",
  "data/questions/ch4.json",
  "data/questions/ch5.json",
  "data/questions/ch6.json",
  "data/questions/ch7.json",
];

const OFFLINE_MESSAGE = "You are offline, and this page has not been saved on this device yet.";

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // One missing file must not stop the rest from being cached.
      const results = await Promise.allSettled(PRECACHE.map((url) => cache.add(url)));
      results.forEach((r, i) => {
        if (r.status === "rejected") console.warn(`Not cached: ${PRECACHE[i]}`, r.reason);
      });
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE)
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  if (new URL(request.url).origin !== self.location.origin) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(request, { ignoreSearch: true });

      const refresh = fetch(request)
        .then(async (response) => {
          if (response.ok && response.type === "basic") {
            await cache.put(request, response.clone());
          }
          return response;
        })
        .catch(() => null);

      if (cached) {
        event.waitUntil(refresh);
        return cached;
      }

      const response = await refresh;
      if (response) return response;

      return new Response(OFFLINE_MESSAGE, {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    })(),
  );
});
