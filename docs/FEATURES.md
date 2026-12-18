# Features

One section per feature: what it does, where the code is, and how it is checked.

## Contents

- [Search](#search)
- [Emergency SOS](#emergency-sos)
- [Nearby essentials](#nearby-essentials)
- [Trip planner](#trip-planner)
- [Itinerary](#itinerary)
- [Map and 3D flyover](#map-and-3d-flyover)
- [Metro and getting around](#metro-and-getting-around)
- [Places and audio guide](#places-and-audio-guide)
- [Layout, theme and privacy](#layout-theme-and-privacy)

## Search

Always in the header, and a tab in the phone's bottom bar. Finds features, curated places, metro stations and nearby-essential categories. Tolerates typos ("imambra", "hospitl"), understands Hindi keywords ("अस्पताल", "खाना") and takes voice input in English or Hindi. Press `/` or `Ctrl+K` on a laptop. Recent searches stay on the device.

- Code: `features/search/`
- Page: `/search?q=`
- Tests: `tests/fuzzy-match.test.ts`

## Emergency SOS

A big Call 112 button, location sharing (once or live while the screen is open) by SMS to trusted contacts, WhatsApp or the share sheet, up to five trusted contacts, and every India-wide helpline. This is the only part of the app that works offline: the page is precached and its data lives on the device.

- Code: `features/emergency/`
- Page: `/sos` (and `/offline`, served by the service worker)
- Tests: `tests/emergency-storage.test.ts`, `tests/service-worker.test.ts`, `tests/input-validation.test.ts`

## Nearby essentials

Hospitals, medical stores, grocery, food, ATMs, toilets, police and malls around your location or your stay, on an OpenStreetMap map. Search results link straight to one category (`/essentials?category=food`).

- Code: `features/essentials/`, `lib/providers/overpass-essentials-provider.ts`
- Fallback API: [`GET /api/nearby-essentials`](API.md#get-apinearby-essentials)

## Trip planner

One sentence in English, Hindi or Hinglish becomes a day-wise plan. Gemini plans when a key is set; the rule engine plans otherwise.

- Code: `features/planner/`, `features/itinerary/engine/`
- API: [`POST /api/ai/plan`](API.md#post-apiaiplan)

## Itinerary

Day cards with time slots, travel legs, weather and AQI, budget, expense split, calendar export, chat edits and sharing.

- Code: `features/itinerary/`

## Map and 3D flyover

A Leaflet map of every curated place, and a MapLibre 3D flyover of each day's route on OpenFreeMap tiles.

- Code: `features/map/`

## Metro and getting around

Lucknow Metro Red Line tours with sights near each station, metro-versus-cab suggestions and typical fares.

- Code: `features/transport/`

## Places and audio guide

Place pages with history, best time, directions and a spoken story.

- Code: `features/places/`, `features/audio-guide/`

## Layout, theme and privacy

- Phone bottom bar: Home, Search, Map, Trips, SOS, with 64 px tall tap targets.
- Dark mode follows the device and can be switched in the header; the choice is remembered.
- A one-time privacy notice explains that nothing is tracked and data stays on the device; details at `/privacy`.
- A 404 page with search built in.
- Code: `components/layout/`, `app/not-found.tsx`, `app/privacy/`

---

[Architecture](ARCHITECTURE.md) · [API](API.md) · [Changelog](../CHANGELOG.md)
