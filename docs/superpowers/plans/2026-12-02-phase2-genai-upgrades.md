# Phase 2 — GenAI Upgrades Implementation Plan

> Executed inline (superpowers:executing-plans style). Steps use checkbox syntax.

**Goal:** Upgrade six existing features with Gemini, each with a rule-based fallback.

**Architecture:** All model calls go through `lib/ai/gemini.ts`. Server-only feature modules in `lib/ai/*` build prompts and validate output; thin routes in `app/api/ai/*` expose them; a client helper `lib/ai/client.ts` calls routes and returns `null` on any failure so components fall back locally. Trip mutations still happen only in `executeAgentIntent` / the trip reducer.

**Tech Stack:** Next.js 16 route handlers, React 19, Gemini REST (`generateContent`, structured output + function calling), Node 24 `node:test` with type stripping.

**Spec:** `docs/superpowers/specs/2026-12-02-phase2-genai-upgrades-design.md`

## Global Constraints
- No new npm dependencies.
- Gemini only via `lib/ai/gemini.ts`; keys env-only; never logged.
- Gemini output never introduces a place ID that isn't in the dataset.
- No invented prices/hours/facts; unknown values say "not verified".
- Every AI surface works (degraded) with no `GEMINI_API_KEY`.
- Commits without any AI/Co-Authored-By trailer; don't push.

---

### Task 1: Test harness
**Files:** Create `tests/setup.mjs` (resolve hook: `@/` → repo root, extensionless → `.ts`, `server-only` → empty module), `tests/gemini.test.ts`. Modify `package.json` scripts: `"test": "node --import ./tests/setup.mjs --test tests/*.test.ts"`.
- [ ] Failing test: `matchesSchema` rejects missing required key, wrong enum, non-integer; accepts valid nested object.
- [ ] Run `npm test` → harness works, tests pass against existing `matchesSchema`.

### Task 2: Gemini core — function calling + shared request core
**Files:** Modify `lib/ai/gemini.ts`. Test `tests/gemini.test.ts`.
**Produces:** `callFunctions({ prompt, functions: FunctionSpec[], userKey }) → Promise<GeminiResult<{ calls: { name: string; args: Record<string, unknown> }[]; text: string }>>`; `toOpenApiSchema(schema)` (uppercase types); `userKeyFrom(request)`; rate limit 20/min.
- [ ] Failing test: `toOpenApiSchema` uppercases nested types, keeps enums/required.
- [ ] Implement; refactor `generateJson` and `callFunctions` onto one `postGenerate()` core (cache → rate limit → fetch with timeout).

### Task 3: New intents + reducer support
**Files:** Modify `types/conversation.ts` (add `add-place {placeId, placeName, dayNumber, timeOfDay?}`, `replace-place {placeId, placeName, newPlaceId, newPlaceName}`), `lib/trip/trip-reducer.ts` (`ADD_STOP.index?`, `REPLACE_STOP`, `SET_START_DATE`), `lib/trip/trip-store.tsx`, `types/trip.ts` (`startDate?`), `lib/agent/execute-agent-intent.ts`, `lib/conversation/conversation-reducer.ts` if `mentionedPlaceIdFromIntent` must cover new kinds. Test `tests/trip-edits.test.ts`.
- [ ] Failing tests: REPLACE_STOP swaps placeId keeps slot id; refuses locked slot. ADD_STOP with index 0 inserts first. executeAgentIntent `replace-place` refuses a place already in trip; `add-place` on missing day returns honest message.
- [ ] Implement; tests pass.

### Task 4: Edit chat via function calling
**Files:** Create `lib/ai/edit-trip.ts`, `app/api/ai/edit/route.ts`, `lib/ai/client.ts`. Modify `lib/agent/use-travel-agent.ts` (async submit), `components/itinerary/TripEditChat.tsx` (pending state, date input lives on the page). Test `tests/edit-trip.test.ts`.
**Produces:** `toAgentIntents(calls, trip, places) → AgentIntent[]`.
- [ ] Failing tests: unknown placeId dropped; day out of range dropped; category outside enum dropped; replace_place with new place already in trip dropped; valid calls map to correct intents; max 3 intents.
- [ ] Implement, route, client fallback to `routeMessage`.

### Task 5: Voice Hindi/Hinglish + normalisation
**Files:** Modify `lib/hooks/use-speech-recognition.ts` (lang arg), `components/planner/VoiceInputButton.tsx` (EN/हिं toggle), `lib/ai/plan-trip.ts` (`understoodAs` first schema field), `lib/providers/ai-provider.ts` (`TripPlan.understoodAs?`), `components/planner/PlannerForm.tsx` ("Understood as").
- [ ] Extend `tests/plan-trip.test.ts`: validateDays drops unknown + duplicate IDs, adds locked place, rejects short plans.

### Task 6: Ask about this place + story
**Files:** Create `lib/ai/place-guide.ts`, `app/api/ai/place/route.ts`, `components/place/AskAboutPlace.tsx`. Modify `components/place/PlaceDetail.tsx`. Test `tests/place-guide.test.ts`.
- [ ] Failing test: `placeFacts(place)` includes only stored fields and marks missing ones "not verified"; `fallbackStory(place)` uses historicalContext else description and hi = null.

### Task 7: Budget cheaper swaps
**Files:** Create `lib/trip/cheaper-swaps.ts` (pure, client-safe), `lib/ai/budget-swaps.ts`, `app/api/ai/budget/route.ts`. Modify `components/itinerary/BudgetSummary.tsx`, `ItineraryPageClient.tsx`. Test `tests/cheaper-swaps.test.ts`.
- [ ] Failing tests: only swaps unverified-price stop → verified free/₹ unused place; prefers same category; never swaps locked; `isValidSwap` rejects AI swap to an unknown-price place.

### Task 8: Nearby ranking
**Files:** Create `lib/ai/rank-nearby.ts`, `app/api/ai/rank/route.ts`. Modify `components/place/NearbySuggestions.tsx`, `EditableItineraryDayCard.tsx` (mount on open). Test `tests/rank-nearby.test.ts`.
- [ ] Failing tests: `applyRanking` keeps only candidates, dedupes, appends missing in original order.

### Task 9: Share summary
**Files:** Create `lib/ai/share-summary.ts`, `app/api/ai/share/route.ts`. Modify `lib/trip/share-formatter.ts` (`formatTripAsText(itinerary, placesById, summary?)`, `*bold*`), `ShareTripButton.tsx`. Test `tests/share.test.ts`.
- [ ] Failing tests: assembled text uses data place names, includes intro + day lines, ignores summary lines for non-existent days.

### Task 10: Verify + review + commit
- [ ] `npm run typecheck && npm run lint && npm test && npm run build` (real output).
- [ ] E2E vs mock Gemini on built app (every route: AI path, fallback path, no-key path).
- [ ] Playwright pass (edit chat, ask, story, swaps, share).
- [ ] superpowers:verification-before-completion; gstack `/review`.
- [ ] Commit only Phase 2 files (package.json: only the `test` script hunk).
