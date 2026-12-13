# Yatra AI

**A trip planner for Lucknow that turns one sentence into a day-by-day plan.** Built for Smart India Hackathon 2026.

**Live:** https://yatra-ai-five.vercel.app

You type (or say) something like *"3 days in Lucknow with family, we love heritage and street food, relaxed pace"*. Yatra AI reads that, shows you what it understood, and builds an itinerary where each day stays in one part of the city. Then you can keep talking to it: *"remove shopping"*, *"make day 2 more relaxed"*, *"keep Tunday Kababi"*.

<p align="center">
  <img src="docs/assets/plan-parse.png" width="720" alt="The planner showing the parsed request: 3 days, family, heritage, food, relaxed pace">
</p>

## Why I built it

Planning a trip to a city you don't know means hours of tabs, blogs and maps before you even know what is close to what.

- Travellers spend **303 minutes** with travel content in the 45 days before booking a trip. ([Expedia Group, *Path to Purchase*, 2023](https://www.expedia.com/newsroom/eg-path-to-purchase-research))
- **22% of U.S. adults** say building the itinerary is one of the most frustrating parts of planning a trip. ([Priceline / The Harris Poll](https://press.priceline.com/new-priceline-research-finds-average-traveler-spends-two-full-work-days-to-plan-and-book-trips/))

## How it works

There is no LLM call in the planning path. Everything below is plain TypeScript that runs in the browser, so the same input always gives the same plan, and I can point to the exact line that made each decision.

```
 "3 days, family, heritage + food, relaxed"
        │
        ▼
 lib/nlu/parse-preferences.ts      text → { days, group, interests, pace, budget }
        │
        ▼
 lib/itinerary/scoring.ts          score every place against those preferences
        │
        ▼
 lib/itinerary/cluster-places.ts   group places within 4 km so a day stays in one area
        │
        ▼
 lib/itinerary/slot-rules.ts       fill morning / lunch / afternoon / dinner / night slots
        │
        ▼
 lib/itinerary/generate-itinerary.ts   one cluster per day, locked places always kept
```

After the plan exists, every chat message goes through `lib/agent/intent-router.ts`, which decides what kind of request it is (edit the trip, navigate, "what's near me", "how far is it") and hands edits to `lib/nlu/parse-edit-command.ts`.

A few rules I cared about:

- **A place you lock is never dropped.** If its area doesn't fit the trip length, it is moved to the nearest day instead (`guaranteeLockedPlacement` in `generate-itinerary.ts`).
- **No guessing on destructive edits.** "Remove it" only works when exactly one place was mentioned recently; otherwise it asks (`lib/agent/resolve-reference.ts`).
- **No invented facts.** Each of the 26 Lucknow places has a source, a source URL and a verification status. See [`docs/DATA_SOURCES_AND_TRUST.md`](docs/DATA_SOURCES_AND_TRUST.md).

<p align="center">
  <img src="docs/assets/itinerary.png" width="480" alt="Generated itinerary after the edit 'remove shopping and make day 2 more relaxed'">
</p>

## Where to find things

| If you want to see… | Open |
|---|---|
| How a sentence becomes preferences | [`lib/nlu/parse-preferences.ts`](lib/nlu/parse-preferences.ts), keywords in [`lib/nlu/patterns.ts`](lib/nlu/patterns.ts) |
| How edits like "remove shopping" are understood | [`lib/nlu/parse-edit-command.ts`](lib/nlu/parse-edit-command.ts) → [`lib/nlu/execute-edit-intent.ts`](lib/nlu/execute-edit-intent.ts) |
| How place names in a message are matched | [`lib/nlu/named-place-matcher.ts`](lib/nlu/named-place-matcher.ts) |
| How a chat message is routed | [`lib/agent/intent-router.ts`](lib/agent/intent-router.ts) → [`lib/agent/execute-agent-intent.ts`](lib/agent/execute-agent-intent.ts) |
| The itinerary engine | [`lib/itinerary/`](lib/itinerary): `scoring.ts`, `cluster-places.ts`, `slot-rules.ts`, `day-rhythm.ts`, `generate-itinerary.ts` |
| Budget estimate | [`lib/trip/budget-estimator.ts`](lib/trip/budget-estimator.ts) |
| Distance, bearing, nearest places | [`lib/geo/`](lib/geo) |
| Curated Lucknow data | [`lib/data/`](lib/data), one file per category |
| Swappable data / AI / map sources | [`lib/providers/`](lib/providers) (e.g. `RuleBasedAIProvider` behind the `AIProvider` interface) |
| Voice input | [`lib/hooks/use-speech-recognition.ts`](lib/hooks/use-speech-recognition.ts) |
| The only server code (nearby hospitals, ATMs, etc.) | [`app/api/nearby-essentials/route.ts`](app/api/nearby-essentials/route.ts) |
| Pages | [`app/`](app): `plan`, `explore`, `map`, `place/[id]`, `saved`, `essentials`, `transport` |
| UI components | [`components/`](components), grouped by feature |

```
app/            routes (Next.js App Router)
components/     UI, one folder per feature
lib/
  nlu/          sentence → preferences, sentence → edit command
  agent/        routes a chat message to the right action
  itinerary/    scoring, clustering, time slots, plan generation
  trip/         trip state, budget, sharing, saving
  geo/          distance and direction helpers
  data/         curated Lucknow places with sources
  providers/    interfaces + implementations for places, AI, maps, essentials
types/          shared types
docs/           design, requirements, data sourcing, adding a new city
```

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Leaflet + OpenStreetMap, Web Speech API, framer-motion. Deployed on Vercel. Runs almost fully client-side, so hosting costs nothing.

## Run it locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck
npm run lint
```

No API keys are needed. `LOCATIONIQ_API_KEY` in `.env.local` is optional and only adds a second source for the "Nearby essentials" page.

## Docs

- [`docs/PRD.md`](docs/PRD.md): the problem, users and scope
- [`docs/TECHNICAL_REQUIREMENTS.md`](docs/TECHNICAL_REQUIREMENTS.md) and [`docs/DESIGN_DOCUMENT.md`](docs/DESIGN_DOCUMENT.md)
- [`docs/adding-a-city.md`](docs/adding-a-city.md): what it takes to add a second city
- [`docs/build-log/`](docs/build-log): how the build went, day by day

## Author

Designed and built by [Arslan Khan](https://github.com/ArslanML-Dev). See [LICENSE](LICENSE).
