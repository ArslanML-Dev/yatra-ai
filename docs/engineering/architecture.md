# Architecture

How Yatranama is put together, where each piece lives, and how data moves through it.

## Contents

- [Overview](#overview)
- [Diagram](#diagram)
- [Folder structure](#folder-structure)
- [Data flow](#data-flow)
- [Offline and caching](#offline-and-caching)
- [Security](#security)
- [Related documents](#related-documents)

## Overview

Yatranama is a Next.js 16 App Router app deployed on Vercel. Almost everything runs in the browser: the curated Lucknow data ships with the app, the itinerary engine and search run on the device, and the trip, saved places and emergency contacts live in `localStorage`. The server side is the route handlers in `app/api/`: Gemini (so the key never reaches the browser), live trains and flights, place search, SOS alerts and optional accounts.

The database is Supabase (`supabase/migrations`). It keeps traveller preferences, accounts with their synced trips, and live SOS positions. The app works without it: with no account, the trip stays on the device.

## Diagram

```mermaid
flowchart LR
  subgraph Browser
    UI[Pages in app/] --> F[features/*]
    F --> L[lib/ shared logic]
    F --> LS[(localStorage: trip, saved, contacts, last location)]
    SW[Service worker public/sw.js] -. offline .-> SOS[/sos, /offline/]
  end
  subgraph Vercel
    API[app/api/* route handlers] --> G[lib/security/api-guard]
  end
  F -->|plan, edit, speak, search| API
  API --> Gemini[(Google Gemini)]
  API --> DB[(Supabase)]
  API --> LIVE[(RailRadar, adsb.lol)]
  F -->|nearby essentials| OP[(Overpass / OpenStreetMap)]
  F -->|tiles| OSM[(OSM + OpenFreeMap tiles)]
  F -->|weather, AQI| OM[(Open-Meteo)]
  F -->|walk / drive routes| OSRM[(FOSSGIS OSRM)]
```

## Folder structure

Code is grouped by feature. A feature folder holds that feature's components and logic; anything used by several features stays in `components/` or `lib/`.

```
app/                     routes only: pages, layouts, route handlers
  api/                   route handlers, listed in api.md
features/
  search/                site-wide search: index, fuzzy matching, recent searches, UI
  emergency/             SOS screen, trusted contacts, last known location, helplines
  essentials/            nearby hospitals, medical stores, grocery, food on the map
  planner/               trip request parsing (nlu), chat intents (agent), conversation state
  itinerary/             planning engine (engine), trip state and exports (trip), day views
  map/                   Leaflet map, 3D god's-eye flyover
  places/                place cards, place pages, category discovery
  transport/             metro, trains, flights, route map and live navigation
  hotels/, kids/         where to stay, days out with children
  explore/               browsing places by category
  account/               optional sign-in and sync
  home/                  landing page sections
  profile/               saved travel preferences
  audio-guide/           text-to-speech place stories
components/
  layout/                header, bottom nav, footer, theme toggle, cookie notice
  ui/                    buttons, badges, skeletons, empty and error states
  providers/, pwa/, ai/  app-wide providers, service worker registration, AI status badge
lib/
  ai/                    Gemini client, prompts and request guards (server only)
  providers/             swappable sources for places, AI, maps and essentials
  data/                  curated Lucknow places and metro stations
  security/              API guard, input validation
  geo/, weather/, i18n/, hooks/, utils/, brand/
types/                   shared TypeScript types
tests/                   node:test suites, run with `npm test`
```

## Data flow

**Planning a trip.** For a trip of 2 to 15 days described in words, the planner sends the sentence and the confirmed choices to `POST /api/ai/plan`. The route passes the API guard, asks Gemini for a plan over the curated places, has the rule engine in `features/itinerary/engine` check it, and lets that engine plan if Gemini is off, slow or wrong. Offline, the same engine plans in the browser. Trips made from taps alone, and outings of a day or less (`plan-outing.ts`), are planned in the browser with no Gemini call. The result is stored by `features/itinerary/trip/trip-store.tsx` in `localStorage`.

**Searching.** `features/search/search-index.ts` builds one in-memory index from features, essentials categories, curated places and metro stations the first time search opens. `fuzzy-match.ts` scores each entry with prefix, substring and edit-distance matching, so typos and Hindi keywords both work. Nothing is sent to a server.

**Nearby essentials.** The browser asks Overpass (OpenStreetMap) directly for the chosen categories around your location or stay. If Overpass is down, `/api/nearby-essentials` asks LocationIQ when a key is configured. Results are drawn on the Leaflet map.

**Emergency.** The SOS page reads contacts and the last location from `localStorage` through `lib/utils/local-store.ts`. Calls use `tel:` and alerts use `sms:` links, which go over the phone network with no data.

## Offline and caching

Yatranama is online-first by design. The service worker in `public/sw.js`:

- precaches `/sos` and `/offline` with the scripts and styles they use, and refreshes them whenever they are opened online;
- serves `/offline` (which shows the SOS tools) for any other page opened without a connection;
- caches content-hashed static files cache-first, so repeat visits are fast on slow networks;
- never touches `/api/*` or other origins.

What that means for a traveller with no signal: [limits of navigation and SOS](../product/navigation-and-sos-limits.md).

## Security

- Every API route calls `guardApiRequest` first: same-origin check, body size cap and 30 calls per minute per IP.
- User input is validated before it is stored or put into a link (`lib/security/input.ts`).
- `next.config.ts` sets a Content Security Policy, `X-Frame-Options: DENY`, HSTS, `nosniff` and a Permissions-Policy that only allows geolocation and microphone.
- No secrets reach the browser: `GEMINI_API_KEY`, `LOCATIONIQ_API_KEY` and `RAILRADAR_API_KEY` are read only in route handlers.

## Related documents

[Features](../product/features.md) · [API](api.md) · [System design](system-design.md) · [Contributing](../../CONTRIBUTING.md) · [Changelog](../../CHANGELOG.md)

## Adding a language to navigation

1. Add it to `LANGUAGES` in `lib/i18n/languages.ts`.
2. Add its lines to `features/transport/directions/nav-text.ts` (about 30 short phrases). `npm test` names anything missing.
   The phone's own voice reads them from then on.
3. If it has a free recorded voice: spell its numbers in `scripts/voice/number-words.json`, run `scripts/voice/record_indic.py`
   (steps are in the file) and add it to `PHRASE_LANGUAGES`.
4. Set `reviewed: true` only after a native speaker has read the lines. Until then navigation shows a note.
