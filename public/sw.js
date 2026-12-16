// Yatra AI service worker: offline support without any library.
// Author: ArslanML-Dev
//
// - /_next/static/* and icons: cache-first (content-hashed, immutable).
// - Page navigations: network-first; good responses are cached, so pages
//   you've visited open offline. A stalled network (no answer in
//   NAV_TIMEOUT_MS) gets the saved copy if there is one. Not cached -> /offline.
// - Precached pages also save the scripts and styles their HTML uses, so
//   they start (and read the trip from this device) offline even if the
//   worker wasn't running yet when they were first opened.
// - /api/* and every cross-origin request (AI, weather, routing, map tiles,
//   Overpass): never touched here; the app shows its own "unavailable" states.
//
// Bump VERSION to drop old caches after changing this file.

const VERSION = "v3";
const PAGES = `yatra-pages-${VERSION}`;
const STATIC = `yatra-static-${VERSION}`;
const MAX_PAGES = 50;
const MAX_STATIC = 300;
const NAV_TIMEOUT_MS = 4000;
// /plan/itinerary without query params renders the trip stored on the device.
// /essentials holds the helpline card, which must open with no signal.
const PRECACHE = ["/", "/offline", "/plan/itinerary", "/essentials"];

const assetsIn = (html) => [...new Set(html.match(/\/_next\/static\/[^"'\s)<>]+/g) ?? [])];

async function precachePage(url) {
  const response = await fetch(url);
  if (!response.ok) return;
  const html = await response.clone().text();
  await (await caches.open(PAGES)).put(url, response);
  const statics = await caches.open(STATIC);
  // One failed asset must not block the rest.
  await Promise.allSettled(assetsIn(html).map((asset) => putIfOk(statics, asset)));
}

async function putIfOk(cache, url) {
  const response = await fetch(url);
  if (response.ok) await cache.put(url, response);
}

// Oldest entries first (Cache keys keep insertion order).
// Keeps the worker alive for a cache write. If the response was already
// served (a stalled page answered later), the write still runs best-effort.
function keepAlive(event, promise) {
  try {
    event.waitUntil(promise);
  } catch {
    promise.catch(() => {});
  }
}

async function trim(cache, max) {
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - max)).map((k) => cache.delete(k)));
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    // One failed page must not block installing the worker.
    Promise.allSettled(PRECACHE.map(precachePage)).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("yatra-") && k !== PAGES && k !== STATIC).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const isStatic = (url) =>
  url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/pwa-icon/") || url.pathname.startsWith("/fonts/");

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirstPage(event));
  } else if (isStatic(url)) {
    event.respondWith(cacheFirst(event));
  }
});

async function networkFirstPage(event) {
  const { request } = event;
  const cache = await caches.open(PAGES);
  const network = fetch(request).then((response) => {
    if (response.ok) {
      const copy = response.clone();
      keepAlive(event, cache.put(request, copy).then(() => trim(cache, MAX_PAGES)));
    }
    return response;
  });
  const saved = cache.match(request);
  let timer;
  const stalled = new Promise((resolve) => {
    timer = setTimeout(() => saved.then((hit) => hit && resolve(hit)), NAV_TIMEOUT_MS);
  });
  try {
    // A slow network still wins if nothing is saved: `stalled` only
    // resolves when there is a saved copy to show.
    return await Promise.race([network, stalled]);
  } catch {
    return (await saved) ?? (await cache.match("/offline")) ?? Response.error();
  } finally {
    clearTimeout(timer);
  }
}

async function cacheFirst(event) {
  const { request } = event;
  const cache = await caches.open(STATIC);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok) {
    const copy = response.clone();
    keepAlive(event, cache.put(request, copy).then(() => trim(cache, MAX_STATIC)));
  }
  return response;
}
