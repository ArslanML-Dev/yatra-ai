# Phase 5 — Audio guide, offline PWA, 3D view

No new dependencies (decided 2026-12-04: the Cesium in-app globe was dropped in favour of a Google Earth 3D link).

## Audio guide
- Reads the place story (already grounded: stored facts only, English / हिन्दी, with a no-AI fallback) aloud using the browser's Web Speech `speechSynthesis`. No server, no key, works offline once the story is on screen.
- Text is split into sentence chunks (≤ 220 chars, Hindi `।` included) because long utterances get cut off in Chromium.
- Voice: exact language match (`hi-IN` / `en-IN`), then same base language, else the browser default plus an honest note ("No Hindi voice on this device").
- Controls: Listen / Pause / Resume / Stop. Stops when the user leaves the page or switches language.

## Offline PWA
- `app/manifest.ts` (Next built-in) with 192/512 icons generated from the existing brand glyph (`app/pwa-icon/[size]`).
- Hand-written `public/sw.js` (Serwist would be a dependency):
  - `/_next/static/*`, fonts and icons: cache-first (immutable, hashed).
  - Page navigations: network-first; successful pages are cached; offline → last cached copy of that page, else `/offline`.
  - `/api/*` and all cross-origin requests (Gemini routes, Open-Meteo, OSRM, Overpass, map tiles): never cached — the app's existing "unavailable" states handle them.
- Headers for `/sw.js` per the Next PWA guide (no-cache, JS content type, strict CSP).
- Registered in production only. Trips already persist in `localStorage`, so a visited itinerary page works offline.
- `/offline` page says what still works (saved trip, visited places) and what doesn't (maps, weather, AI).

## 3D view
- Per place: "Open in Google Earth (3D)" link to `earth.google.com/web/@lat,lng,…` (tilted view). Opens outside the app; 3D buildings depend on Google's coverage (not verified per place).

## Tests
- `splitForSpeech`, `pickVoice`, `buildEarthUrl` unit tests.
- Browser: install manifest served, SW registered, itinerary + visited place page load with the network offline, audio controls render.
