# Yatra AI

**Describe your trip in English, Hindi or Hinglish and get a day-by-day Lucknow plan you can edit, check and follow on a map.**

**Live:** https://yatra-ai-xi.vercel.app · piloted for Lucknow at Smart India Hackathon 2026

![Yatra AI home page](docs/screenshots/home.png)

## Why this matters

I built Yatra AI because planning a trip to an unfamiliar city means hours of tabs, blogs and maps before you even know what is close to what.

- Travellers spend **303 minutes, just over 5 hours,** with travel content in the 45 days before booking a trip. ([Expedia Group, *Path to Purchase*, 2023](https://www.expedia.com/newsroom/eg-path-to-purchase-research))
- **22% of U.S. adults** say creating the trip itinerary is one of the most frustrating parts of planning and booking a trip. ([Priceline / The Harris Poll](https://press.priceline.com/new-priceline-research-finds-average-traveler-spends-two-full-work-days-to-plan-and-book-trips/))

Yatra AI collapses that into one conversation: your preferences go in, and a realistic plan comes out that you can edit, lock and follow on a map.

## Screenshots

| Describe the trip | AI-planned itinerary with trip checks | Place story with audio guide |
|---|---|---|
| ![Planner](docs/screenshots/planner.png) | ![Itinerary](docs/screenshots/itinerary.png) | ![Place story](docs/screenshots/place-story.png) |

## Features

**Planning**
- Describe the trip in your own words, typed or spoken (Web Speech API), in English, Hindi or Hinglish; or pick days, group, interests and pace in a form.
- Gemini turns the request into preferences and a day-by-day plan using only the 26 curated Lucknow places. Places you name are always kept.
- Without an AI key, or when the AI fails, a rule-based engine plans the trip instead (place scoring, ~4 km clustering per day, meal and time-of-day slots).

**Your itinerary**
- Edit by chat ("swap day 2 lunch for something veg", "make day 1 lighter"): Gemini picks from 10 edit functions, and each call is checked before it is applied. Without AI, a pattern-based intent router handles the same requests.
- Lock must-visit places, move and remove stops; the trip is saved on your device.
- **Trip check:** flags closures on your dates, rain on open-air days, missing meals, overloaded days and long detours, each with a one-tap fix you can accept or dismiss.
- **Per day:** weather and air quality for your dates (Open-Meteo).
- **Per stop:** walking and driving times from the previous stop (OSRM), a metro suggestion when it clearly helps, and an approximate auto fare (marked as approximate).
- Budget estimate with cheaper swaps, and a shareable trip summary written by the AI (plain format without it).

**Places**
- Explore by category, a live map (Leaflet + OpenStreetMap), saved places, and nearby essentials such as ATMs, pharmacies and toilets (OpenStreetMap Overpass).
- **Ask about a place:** answers use only our stored facts about it, and say so when the data doesn't cover the question.
- **Place story** in English or हिन्दी, read aloud by the audio guide using the device's own voices (Listen, Pause, Resume, Stop).
- "View in 3D" opens the place in Google Earth.
- Nearby suggestions ranked by AI for your preferences (distance order without it).

**Works offline (PWA)**
- Installable, with a service worker that keeps your trip and the pages you've visited available offline. AI, maps, weather and routes need a connection.

## How the AI works

- **Model:** Google Gemini `gemini-3.1-flash-lite`, called only from server routes (`app/api/ai/*`). The key never reaches the browser.
  Flash-Lite was chosen for speed: on 2026-12-05 the larger Flash models took 32–52 s even for a one-word reply,
  past our 15 s timeout, while Flash-Lite answered in 1.4–2 s ([measurements](docs/eval-results.md#why-gemini-31-flash-lite)).
  `GEMINI_MODEL` overrides it.
- **Planner:** one structured-output call. The response schema limits place IDs to the real catalog, and the prompt
  forbids inventing places, prices or hours. The request is restated in English first, so Hindi and Hinglish plan the same way.
- **Validation:** every reply is parsed and checked against the schema again on the server. Unknown or repeated places are
  dropped, named places are added back, and a plan that doesn't cover the requested days is rebuilt by the rule engine.
- **Function-calling edits:** chat edits are Gemini function calls (`remove_place`, `move_place`, `set_day_pace` and 7 more),
  validated against the current trip before they run.
- **Fallback:** every AI feature has a non-AI path. No key, a timeout, a rate limit or a bad reply all fall back to rules,
  so the app never stops working.
- **Cache:** identical requests are answered from an in-memory cache for 1 hour (up to 200 entries).
- **Rate limits:** 20 AI calls per minute per visitor and 200 per minute overall, so one visitor can't use up the quota.
- **Untrusted input:** user text is treated as data; the prompt tells the model to ignore instructions inside it.

## Evaluation

20 requests (6 English, 4 Hindi, 4 Hinglish, 6 edge cases including prompt injection), run through the same code as the
planner route. Full tables, failures included: [`docs/eval-results.md`](docs/eval-results.md).

| Run | Planned by model | Valid JSON | Model's place IDs real | Days right | Budget right | Avg latency |
|---|---|---|---|---|---|---|
| Real Gemini (Flash-Lite) | 18/20 | 18/20 | 18/18 | 19/20 | 20/20 | 5.3 s (median 3.7 s) |
| Fake Gemini (pipeline check) | 20/20 | 20/20 | 20/20 | 20/20 | 20/20 | local |
| No key (rules only) | 0/20 | – | – | 13/20 | 16/20 | < 20 ms |

The 2 real-Gemini misses were 15 s timeouts, and both fell back to the rule engine with the right number of days.

## Limitations

- **Lucknow only, 26 curated places.** Long trips run out of places: a 15-day plan has empty days.
- **Most prices and many opening hours are not verified** in our data. The app shows "not verified" or "approximate" rather than guessing.
- **The rule-based fallback is weaker than the AI:** it doesn't read day counts written in Hindi or Hinglish, "weekend", or stated budgets, and some of its plans leave a day empty.
- **AI latency:** median 3.7 s, but 2 of 20 eval requests hit the 15 s timeout (they still got a rule-based plan).
- **Cache and rate limits live in memory,** so they reset when a server instance restarts and aren't shared between instances.
- **Free external services** (OSRM, Overpass, Open-Meteo) can be slow or down; the app shows "unavailable" states when they are.
- **The audio guide uses the device's voices,** so Hindi depends on a Hindi voice being installed. Pause on Android Chrome is untested.
- **No accounts:** trips and saved places live in this browser only.

## Roadmap

- Read Hindi/Hinglish day counts and budgets in the rule-based fallback, and stop it leaving days empty.
- More curated places in Lucknow, then a second city ([adding a city](docs/adding-a-city.md)).
- A 3D map view with Cesium.
- A shared cache and rate limiter (e.g. Redis) for multiple server instances.
- Accounts, to keep trips across devices.

## Running locally

```bash
npm install
cp .env.local.example .env.local   # add GEMINI_API_KEY to turn on the AI features (optional)
npm run dev                        # http://localhost:3000
```

Checks: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.
Eval: see the commands in [`docs/eval-results.md`](docs/eval-results.md).

**Stack:** Next.js 16 (App Router), React, TypeScript, Tailwind CSS, Google Gemini API, Leaflet + OpenStreetMap,
OSRM, Open-Meteo, Overpass, Web Speech API, Vercel.

More detail lives in [`docs/`](./docs), including the design document and the guide to adding a new city.

> **Lead Architect & Sole Developer:** ArslanML-Dev
> *This project was architected, coded, and maintained entirely by ArslanML-Dev.*

## Authorship

Yatra AI — concept, architecture, and full implementation by ArslanML-Dev,
built solo. All rights reserved — see [LICENSE](./LICENSE).
