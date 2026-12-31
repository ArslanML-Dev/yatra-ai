# Data sources and trust

## Principle

No place, coordinate, price, hour, or superlative claim in this build was invented.
Every `Place` record carries `source`, `sourceUrl`, `retrievedAt`, and a
`verificationStatus`. Where a fact could not be independently verified, it was either
omitted or written with hedged language ("known for", "widely described as", "reportedly")
rather than stated as settled fact.

## Verification statuses used

- **VERIFIED_STATIC** — coordinates and core facts cross-checked against Wikipedia's
  infobox and/or an independent OpenStreetMap lookup. Used for all heritage sites, both
  parks, Ekana Stadium, and both transport hubs.
- **CURATED** — coordinates confirmed against at least one mapping source, but either
  the exact business/outlet identity has some ambiguity, or facts came from secondary
  sources (food/travel write-ups) rather than a primary record. Used for the food
  establishments, the shopping/market entries, the two malls, and Gomti Riverfront Park.
- **ESTIMATED** — not currently used; reserved for values that are a reasonable guess
  rather than sourced (e.g. a future field with no available source at all).

## Deliberately omitted

- **SEWA Chikankari** has no place entry or map pin. Two similarly-named
  entities exist (the original women-artisans' NGO vs. a commercially-reviewed
  "Seva Chikan" store), and no single current, verifiable address could be confirmed
  for the genuine outlet. Since 27 Dec 2026 the market guide names its office and phone
  number, which two craft directories agree on, and tells visitors to call first.
- **Ticket prices and event schedules** are not shown as facts, because the sources we found disagree or are not first hand.
- **Superlative claims** ("largest", "oldest", "tallest") are only ever shown with
  attribution ("widely described as...", "self-described by the operator as...") —
  e.g. Bara Imambara's arched-hall size, Janeshwar Mishra Park's "largest in Asia",
  Lulu Mall/Phoenix Palassio's "biggest mall" claims, and Ekana Stadium's boundary/
  capacity records.

## Opening hours

Shown since 31 December 2026, each with its source and the day it was read. "Official source" means the place itself or a government
page. Everything else says "Not official". Where nothing could be trusted the page says "Timings not confirmed". The rules, and the
places still missing, are in [opening hours](opening-hours.md).

## Roads and the metro

- `npm test` checks every pin against its stated distance, that the 21 metro stations are in order, and 756 generated plans for closed
  places, repeats and long hops ([`route-validity.test.ts`](../../tests/route-validity.test.ts)).
- [`check-routes.ts`](../../scripts/check-routes.ts) asks a real router for the way to every place and between stops of sample plans. The
  last run, on 31 December 2026, got an answer for all 126 legs ([results](../engineering/route-check.json)).
  The first run showed that Dewa Sharif is 40 km away by road, not the 26 km the app used to say. Two short legs, to Sikandar Bagh
  and Gomti Riverfront Park, go more than twice the straight distance. Both are beside the river.
- The checks also found three pins that were wrong by 1 to 2 km: Rumi Darwaza, Lohia Park and Hanumant Dham. They are fixed.
- **Metro hours and fares are not from an official page.** The station order matches the map. The hours (about 6 am to 10 pm) come from
  guides, and one of them says the last train is at 10:30 pm. Two guides give different fares for rides of two or three stations, so the app's fare
  can be ₹5 off. It calls the fare approximate.
- Driving times come from a router that doesn't know about traffic.

## Sources used

Wikipedia (primary source for most heritage sites, parks, the stadium, and both
transport hubs), OpenStreetMap/Nominatim (coordinate cross-checks and for places
without a dedicated Wikipedia article), and a small set of food/travel write-ups for
restaurant-level detail (Tunday Kababi, Raheem's, Royal Café, Chowk food street) where
no primary record exists — these are marked `CURATED`, not `VERIFIED_STATIC`. Full
per-place citations are in each record's `sourceUrl` field and visible on every place
detail page.

## Images

All images are Wikimedia Commons photographs under an open license (GFDL or
CC BY-SA), each with `alt` text, `source`, and a `sourceUrl` crediting the original
file page. Several restaurant/market/mall entries have no image yet rather than a
stock or invented photo — the UI shows a plain placeholder in that case.
