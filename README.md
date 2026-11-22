> **Lead Architect & Sole Developer:** ArslanML-Dev
> *This project was architected, coded, and maintained entirely by ArslanML-Dev.*

## Authorship

Yatra AI — concept, architecture, and full implementation by ArslanML-Dev,
built solo. All rights reserved — see [LICENSE](./LICENSE).

# Yatra AI

**AI-assisted trip planning, piloted for Lucknow at Smart India Hackathon 2026.**

**Live:** https://yatra-ai-five.vercel.app

Tell Yatra AI how you like to travel, typed or spoken, and it builds an editable day-wise itinerary on a live map: heritage, food, shopping and parks, grouped so you are not zig-zagging across the city.

## Why this matters

I built Yatra AI because planning a trip to an unfamiliar city means hours of tabs, blogs and maps before you even know what is close to what.

- Travellers spend **303 minutes, just over 5 hours,** with travel content in the 45 days before booking a trip. ([Expedia Group, *Path to Purchase*, 2023](https://www.expedia.com/newsroom/eg-path-to-purchase-research))
- **22% of U.S. adults** say creating the trip itinerary is one of the most frustrating parts of planning and booking a trip. ([Priceline / The Harris Poll](https://press.priceline.com/new-priceline-research-finds-average-traveler-spends-two-full-work-days-to-plan-and-book-trips/))

Yatra AI collapses that into one conversation: your preferences go in, and a realistic plan comes out that you can edit, lock and follow on a map.

## How it works

- **Itinerary engine:** multi-factor place scoring, about 4 km geographic clustering so each day stays in one area, and meal/time-slot assignment that always keeps the places you lock.
- **Voice or text input** through the Web Speech API.
- **Live map** with Leaflet and OpenStreetMap.
- Runs fully client-side, so it costs nothing to host.

**Stack:** Next.js, React, TypeScript, Tailwind CSS, Leaflet + OpenStreetMap, Web Speech API, Vercel.

More detail lives in [`docs/`](./docs), including the design document and the guide to adding a new city.

## Running locally

```bash
npm install
npm run dev     # http://localhost:3000
```

