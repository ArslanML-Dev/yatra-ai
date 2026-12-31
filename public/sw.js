// Yatranama service worker. No library; offline is for emergencies and trains.
// Author: ArslanML-Dev
//
// Yatranama is online-first by design: plans, search and essentials
// always come from the network, like YouTube. Only the emergency tools, the train
// tracker and the day you are walking, used where there is no signal, work offline:
// - /sos, /offline, /trains and /walk are precached with the scripts and styles they use,
//   and refreshed (network-first) whenever they are opened online. A
//   stalled network (no answer in NAV_TIMEOUT_MS) gets the saved copy.
// - Any other page opened offline gets /offline, which shows the SOS tools.
// - /_next/static/*, icons, /voice/nav-* (spoken directions) and /rail/* (station lists, versioned by ?v=):
//   cache-first (immutable), so
//   repeat visits load fast on slow networks.
// - The street map (tiles.openfreemap.org): pieces already seen are kept, up to MAX_TILES.
// - /api/* and every other cross-origin request (AI, weather, routing,
//   Overpass): never touched here; the app shows its own "unavailable" states.
//
// Bump VERSION to drop old caches after changing this file.

const VERSION = "v11";
const PAGES = `yatra-pages-${VERSION}`;
const STATIC = `yatra-static-${VERSION}`;
const MAP = "yatra-map-v1";
const MAX_STATIC = 300;
const MAX_TILES = 400;
const MAP_HOST = "https://tiles.openfreemap.org";
const NAV_TIMEOUT_MS = 4000;
const OFFLINE_PAGES = ["/sos", "/offline", "/trains", "/walk"];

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
    Promise.allSettled(OFFLINE_PAGES.map(precachePage)).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("yatra-") && k !== PAGES && k !== STATIC && k !== MAP).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const isStatic = (url) =>
  url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/pwa-icon/") || url.pathname.startsWith("/fonts/") || url.pathname.startsWith("/rail/") || url.pathname.startsWith("/voice/nav-") || url.pathname.startsWith("/voice/hello-");

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin === MAP_HOST) return event.respondWith(mapPiece(event));
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(OFFLINE_PAGES.includes(url.pathname) ? networkFirstPage(event) : onlinePage(request));
  } else if (isStatic(url)) {
    event.respondWith(cacheFirst(event));
  }
});

async function networkFirstPage(event) {
  const { request } = event;
  const cache = await caches.open(PAGES);
  // These pages are the same whatever follows the "?" (the Android app opens /sos?sent=1).
  const { pathname } = new URL(request.url);
  const network = fetch(request).then((response) => {
    if (response.ok) {
      const copy = response.clone();
      keepAlive(event, cache.put(pathname, copy));
    }
    return response;
  });
  const saved = cache.match(pathname);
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

// Online-only pages: straight to the network; with no connection, the
// offline page with the emergency tools.
async function onlinePage(request) {
  try {
    return await fetch(request);
  } catch {
    return (await caches.match("/offline", { cacheName: PAGES })) ?? Response.error();
  }
}

// Tiles, letters and icons never change under one address. The style and tile list do, so those ask the network first.
async function mapPiece(event) {
  const { request } = event;
  const cache = await caches.open(MAP);
  const hit = await cache.match(request);
  if (hit && /\.(pbf|png|webp)$/.test(new URL(request.url).pathname)) return hit;
  try {
    const response = await fetch(request);
    if (response.ok) {
      const copy = response.clone();
      keepAlive(event, cache.put(request, copy).then(() => trim(cache, MAX_TILES)));
    }
    return response;
  } catch (error) {
    if (hit) return hit;
    throw error;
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
