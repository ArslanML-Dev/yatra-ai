# Phase 4 — Travel integrations (design)

Status: approved by the user's "go … continue with Phase 4 as already planned" (2026-12-02). Branch: `feat/genai-companion`.

## Data and sources (verified this session)
- **Lucknow Metro (Red Line):** 21 stations with coordinates and Hindi names from OpenStreetMap station nodes (`network=Lucknow Metro`, operator LMRC), station order from OSM route relation 8299495 (CCS Airport → Munshipulia). © OpenStreetMap contributors, ODbL; OSM data timestamp 2026-12-02T10:09:36Z. Stored statically with node ids for audit.
- **Routes:** FOSSGIS OSRM servers used by openstreetmap.org — `routing.openstreetmap.de/routed-foot` (walking) and `/routed-car` (driving). `router.project-osrm.org` was rejected: its `foot` profile returns car results. Driving times are free-flow (no traffic) and labelled so.
- **Ride links:** Uber universal link (`m.uber.com/ul/?action=setPickup…`, developer.uber.com) and Ola web deep link (`book.olacabs.com/?drop_lat…&dsw=yes`, developers.olacabs.com). Rapido publishes no deep-link format, so its button opens rapido.bike without a pre-filled drop — said so in the UI.
- **Weather + air quality:** Open-Meteo forecast (16 days) and air-quality API (hourly `us_aqi`, up to 7 days; daily = max hour). AQI bands are the US EPA ones.
- **Hours / ticket prices:** shown from the dataset; anything missing reads "not verified" (most places). Closing days reuse Phase 3's `closedDays` / `reportedClosedDays`.

## Behaviour
1. **Per hop** (between consecutive stops): walking and driving distance/time from one OSRM request per day per mode (legs); straight-line estimate when OSRM fails, labelled. Approximate auto/e-rickshaw fare from a configurable rate (`config/fares.ts`, an assumption, not an official tariff). Metro suggestion when both stops are within 1 km of a station, the stations differ, and the ride is ≥ 2 stops: "Walk 0.4 km to X → ride N stops toward Y → walk 0.3 km", each walk with a Google Maps walking link.
2. **Per stop:** Open in Google Maps + Uber / Ola / Rapido buttons; opening hours and ticket price (or "not verified"); closing-day warning for that day; "Nearby essentials" (ATM, toilet, pharmacy, hospital) via the existing essentials provider, loaded on open (adds a `toilet` category — Overpass `amenity=toilets`; LocationIQ fallback skips it).
3. **Per day:** weather (WMO code label, min/max °C, rain %) and air quality (max US AQI + band) when the trip has a start date in range.
4. Weather is fetched once on the itinerary page and shared with the Trip check panel (no duplicate fetch). CSP adds the two new hosts.

## Testing
TDD for pure units: metro suggestion, OSRM parsing + fallback, fare, ride-link URLs, AQI aggregation + bands, WMO labels, closure-on-date helper. Live probes for OSRM, air quality. Browser pass on the built app.
