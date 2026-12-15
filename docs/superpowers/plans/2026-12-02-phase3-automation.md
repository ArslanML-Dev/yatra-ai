# Phase 3 — Automation Implementation Plan

> Executed inline (superpowers:executing-plans style).

**Goal:** Automatic trip checks (rain, closures, meals, route order, pacing) with one-tap accept, plus chat replies in the user's language.
**Architecture:** Pure check functions → `Proposal { id, kind, dayNumber, title, changes[], trip }`; panel commits `proposal.trip` via `replaceTrip`. Weather from Open-Meteo in the browser. Localisation through `lib/ai/gemini.ts`.
**Spec:** `docs/superpowers/specs/2026-12-02-phase3-automation-design.md`

## Global Constraints
- No new dependencies; no invented data (closures/prices/hours); estimates labelled approximate.
- Every Gemini call via `lib/ai/gemini.ts` with fallback.
- Commit without AI trailer; don't push.

### Task 1: simulateTrip + SET_DAY_ORDER
Files: `lib/trip/trip-actions.ts`, `lib/trip/trip-reducer.ts`, `lib/agent/run-intents.ts`. Test `tests/trip-auto.test.ts`.
- [ ] RED: SET_DAY_ORDER reorders and relabels; ignores an order that doesn't cover the day; simulateTrip returns same object when nothing changes.

### Task 2: Weather
Files: `lib/weather/open-meteo.ts` (`parseDailyForecast`, `isRainy`, `fetchDailyForecast`). Test `tests/weather.test.ts`.
- [ ] RED: parse aligns arrays by date; nulls → undefined; rainy by probability or mm.

### Task 3: Route order
Files: `lib/trip/route-order.ts` (`bestDayOrder`). Test `tests/route-order.test.ts`.
- [ ] RED: zig-zag day gets reordered; fixed indices stay; null under thresholds.

### Task 4: Checks
Files: `lib/trip/auto-checks.ts`, `types/place.ts`, `lib/data/places.lucknow.heritage.ts`. Test `tests/auto-checks.test.ts`.
- [ ] RED per check: rain move/swap, reported closure label, missing lunch/dinner insert + veg filter, packed day lighter version.

### Task 5: Reply language
Files: `lib/i18n/detect-language.ts`, `lib/ai/localize.ts`, `app/api/ai/localize/route.ts`, `lib/agent/use-travel-agent.ts`. Test `tests/detect-language.test.ts`.
- [ ] RED: Devanagari → hi, Hinglish → hinglish, English → en.

### Task 6: UI
Files: `components/itinerary/TripChecksPanel.tsx`, `ItineraryPageClient.tsx`, `EditableItineraryDayCard.tsx` (remove old banner).

### Task 7: Verify + review + commit
Gates, live Open-Meteo probe, e2e localize via mock Gemini, Playwright pass, verification-before-completion, code review, commit.
