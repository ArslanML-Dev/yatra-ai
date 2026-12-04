# Phase 4 — Travel Integrations Implementation Plan

> Executed inline (superpowers:executing-plans style).

**Goal:** Per-hop routes, metro, fares and ride links; per-stop hours, prices, closures and essentials; per-day weather and air quality.
**Spec:** `docs/superpowers/specs/2026-12-02-phase4-travel-integrations-design.md`

## Global Constraints
- No new dependencies; every external call has a labelled fallback; no invented data (hours/prices/stations/fares are sourced or marked "not verified"/"approximate").
- Commit without AI trailer; don't push; branch `feat/genai-companion`.

### Task 1: Metro
`lib/data/metro-stations.lucknow.ts`, `lib/transport/metro.ts` — test `tests/metro.test.ts`: suggestion when both ends near stations; none when too far / same station / 1 stop; direction = terminus.
### Task 2: Routes
`lib/transport/osrm.ts` — test `tests/osrm.test.ts`: parse legs; non-Ok → null; straight-line fallback legs flagged `estimated`.
### Task 3: Fares + ride links
`config/fares.ts`, `lib/transport/fare.ts`, `lib/transport/ride-links.ts` — tests: base fare under base km, per-km after, rounding; Uber/Ola URL params; Google walking mode.
### Task 4: Weather labels + air quality
`lib/weather/open-meteo.ts` (WMO labels, AQ fetch/parse, EPA bands) — tests.
### Task 5: Closure on a date
`lib/trip/closures.ts` (shared with auto-checks) — test.
### Task 6: Essentials toilet category
`types/essentials.ts`, Overpass map, LocationIQ map (Partial), icon/filter/explorer lists.
### Task 7: UI
`lib/trip/use-trip-weather.ts`, `components/itinerary/HopInfo.tsx`, `StopDetails.tsx`, `DayConditions.tsx`; wire into day card/slot; CSP hosts; TripChecksPanel takes weather prop.
### Task 8: Verify + /review (Phase 3 + 4) + commit
