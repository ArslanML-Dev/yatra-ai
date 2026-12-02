# Phase 2 — GenAI upgrades to existing features (design)

Status: approved by the user's "go — continue with Phase 2 as already planned" (2026-12-02).

## Principles (carried from Phase 1)
- Every Gemini call goes through `lib/ai/gemini.ts` (schema check, timeout, cache, per-user rate limit). Every feature has a rule-based fallback; nothing breaks without a key.
- Gemini only ever references place IDs from our dataset; every ID is validated server-side and unknown ones are dropped.
- Never invent facts. 20 of 26 places have `priceRange: "unknown"`; nothing claims a price we don't have.

## 1. TripEditChat → Gemini function calling
- `gemini.ts` gains `callFunctions({ prompt, functions, userKey })` → `{ calls: {name,args}[], text }`, sharing the same cache/rate-limit/timeout core as `generateJson`.
- `lib/ai/edit-trip.ts` declares one function per agent intent the chat can perform: remove_category, remove_place, keep_place, add_near, move_place, set_day_pace, adjust_budget, set_food_or_walking, plus two new intents: `add-place` (named place on a day, at a time of day) and `replace-place` (swap one stop for another). `toAgentIntents()` validates every call (real place IDs, day in range, enums) and converts it into the existing closed `AgentIntent` union — Gemini never mutates the trip directly; `executeAgentIntent` stays the only mutation point.
- `/api/ai/edit` returns `{ intents, reply }` or `null`. `useTravelAgent.submit` becomes async: with a trip, it asks the route first; if Gemini is unavailable or returns no valid call, the existing regex `routeMessage` runs (it still owns navigation/create-trip/deictic intents). If both fail, Gemini's text reply (e.g. a clarification) is shown.
- "Sunday morning" needs dates: `Trip.startDate?` (YYYY-MM-DD) with a "Trip starts on" date input on the itinerary page (Phase 3 needs this too). Without a date, Gemini is told days are undated and asks which day.
- Reducer: `ADD_STOP` gains optional `index`; new `REPLACE_STOP { slotId, place }` (refuses locked slots).

## 2. Voice in Hindi/Hinglish
- Voice button gets an English / हिन्दी toggle (`en-IN` / `hi-IN` speech recognition).
- Planner: the plan schema's first field is `understoodAs` — Gemini's English normalisation of the request, generated before the plan. The planner shows "Understood as: …". The edit chat prompt accepts Hindi/Hinglish directly.

## 3. Place details: "Ask about this place" + story
- `/api/ai/place` with `{ placeId, question }` → `{ answer, inData }`, grounded only in that place's stored fields; if the data doesn't cover it, it says so. `{ placeId, story: true }` → `{ en, hi }` short story from stored history/description.
- Fallback without AI: Q&A says AI is unavailable and points to the page's data; story shows the stored English history, Hindi marked unavailable.

## 4. Budget: cheaper swaps when over budget
- Over budget = user budget set and the estimate for the selected tier exceeds it.
- "Suggest cheaper swaps": swap a stop whose price is *not verified* for an unused place whose price is *verified* free/₹. Rule fallback: same category first, then nearest. Gemini picks/justifies among valid candidates only; validator enforces the same rule. Each swap has "Apply" (REPLACE_STOP).

## 5. Nearby suggestions ranked by preferences
- Candidates stay computed locally. `/api/ai/rank` reorders them using the traveller's preferences (trip, else profile) with a one-line reason each; validator keeps only candidate IDs and appends any missing in distance order. Without prefs or AI: distance order (today's behaviour). Day cards only mount suggestions when their "What next?" panel is opened, to avoid a call per day.

## 6. Share summary
- `/api/ai/share` returns `{ intro, days: [{ dayNumber, line }] }`; the text is assembled locally with place names from our data (Gemini writes only the intro and one line per day). WhatsApp formatting (`*bold*`). Fallback: the existing formatter (now with `*bold*` day headers). Generated after the itinerary is stable for 2 s.

## Rate limit
Per-user limit raised from 8 to 20 calls/min — Phase 2 adds four more AI surfaces. Cache hits don't count.

## Testing
- Unit tests with Node's built-in runner (`node --test`, TS type-stripping, a small resolve hook for `@/` and `server-only`): no new dependencies.
- Covers: schema check, plan validation, function-call → intent validation, swap rules, rank validation, share assembly, reducer actions, new intent execution.
- End-to-end: built app against a mock Gemini server (all routes, fallback paths); Playwright browser pass.
