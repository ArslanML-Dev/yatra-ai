# Phase 3 — Automation (design)

Status: approved by the user's "go … continue with Phase 3 as already planned" (2026-12-02).

## Shape
One **Trip check** panel on the itinerary page lists automatic proposals. Each proposal carries a ready-made adjusted `Trip` and a plain list of what changes; **Accept** commits it in one step (`replaceTrip`), **Dismiss** hides it. All checks are pure functions over `(trip, places, weather)`; proposals are built by running the real trip reducer on a local copy (`simulateTrip`), so every invariant (relabelling, locks) holds exactly as for manual edits.

## Checks
1. **Rain** (Open-Meteo, no key). With a trip start date within the 16-day forecast window, a day is rainy when `precipitation_probability_max ≥ 60%` or `precipitation_sum ≥ 5 mm` (labelled heuristic constants). Open-air stops on a rainy day (subcategory `urban-park`, `memorial-park`, `riverfront`, `gateway`, `clock-tower`, `ruins`) move to a dry day (fewest stops first); with no dry day, they swap for an unused covered place (`mall`); anything left is reported as "no covered alternative in our data".
2. **Closures.** `OpeningHours.closedDays` (verified) and `reportedClosedDays` (reported, not verified) — weekday numbers. The dataset has no verified closures; Bara Imambara gets `reportedClosedDays: [1]` from its own stored note ("a few separately mention a Monday closure that others don't corroborate"), always shown as "reportedly closed — not verified". Proposal: move the stop to a day it's open.
3. **Meals.** A day with 2+ stops and no lunch (a `mealSlot: lunch` place, or a food stop in the afternoon) gets the nearest unused food place to the stop before mid-day (lunch places first); same for dinner at the end of the day. Veg travellers never get `dietary: non-veg`.
4. **Route order.** Brute-force the best order of a day's stops (≤ 8, straight-line distance), keeping the first stop and food/locked stops in place. Proposed only if it saves ≥ 1 km and ≥ 10%. Time shown as an estimate (straight line × 1.3 at 15 km/h — labelled approximate; Phase 4 brings real routes).
5. **Pacing.** Day load = visit minutes + estimated travel. Over 9 h or 7 stops = packed. Lighter version: move the last unlocked non-food stops to the lightest day that stays under the limit, else remove them, until under 7.5 h. Replaces the day card's old stop-count banner.
6. **Reply language.** Detect the user's language (Devanagari → Hindi; 2+ common Hinglish words → Hinglish). Non-English chat replies are rewritten by Gemini in the user's language and script (`/api/ai/localize`, place names unchanged); fallback = the English reply.

## New reducer action
`SET_DAY_ORDER { dayNumber, slotIds }` (route order). `simulateTrip(trip, fn)` replaces the inline local-reducer loop in `run-intents.ts`.

## Testing
TDD per unit (`node --test`): forecast parsing + rain rule, each check, route optimiser, language detection, simulateTrip/SET_DAY_ORDER. Weather is checked through the parser plus one live Open-Meteo call; localisation end-to-end via the mock Gemini; UI via Playwright.
