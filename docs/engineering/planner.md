# How planning works

What happens between your sentence and the finished trip, and which file does it.

## A new trip

1. [`app/api/ai/plan`](../../app/api/ai/plan/route.ts) receives the sentence and passes it to [`plan-trip.ts`](../../lib/ai/plan-trip.ts).
2. Gemini gets the list of places and must answer in a fixed JSON shape, choosing only from the real place ids. [`gemini.ts`](../../lib/ai/gemini.ts) holds the timeout, the cache and the rate limits for every call.
3. `validateDays` drops unknown and repeated places and non-veg stops for veg travellers, limits the stops in a day, and puts back any place you named that was left out.
4. If Gemini did not answer, the rule engine plans the trip. It also takes over when a day comes back almost empty, using what Gemini understood of the request.

## The rule engine

The same request always gives the same places in the same order.

| Step | File |
|---|---|
| Read days, group, interests, pace and budget from the sentence | [`parse-preferences.ts`](../../features/planner/nlu/parse-preferences.ts) |
| Score every place for this traveller | [`scoring.ts`](../../features/itinerary/engine/scoring.ts) |
| Choose a different theme for each day | [`day-themes.ts`](../../features/itinerary/engine/day-themes.ts) |
| Place sights by pace, then meals near them | [`generate-itinerary.ts`](../../features/itinerary/engine/generate-itinerary.ts) |
| Fit a short outing to the clock | [`plan-outing.ts`](../../features/itinerary/engine/plan-outing.ts) |

Interests rank the themes and do not remove them. Someone who picks only markets gets market days first, then other kinds of day.

## Changing a trip by chat

```mermaid
flowchart LR
    M["'remove it'<br/>'take me to Rumi Darwaza'<br/>'make day 2 more relaxed'"] --> R{"intent-router.ts"}
    R -->|edit| E["parse-edit-command.ts<br/>execute-edit-intent.ts"]
    R -->|navigate, nearby, how far| A["execute-agent-intent.ts"]
    R -->|"'it' could mean two places"| Q["asks which one"]
    E --> T["updated trip"]
    A --> T
```

[`resolve-reference.ts`](../../features/planner/agent/resolve-reference.ts) decides what "it" means. It answers only when exactly one place was mentioned recently.

## What the rules understand

| You say | What it picks up | File |
|---|---|---|
| "a long weekend", "4 nights", "two weeks" | trip length (4 nights is 5 days) | [`parse-preferences.ts`](../../features/planner/nlu/parse-preferences.ts) |
| "with my parents", "honeymoon", "work trip" | family, couple, business | [`patterns.ts`](../../features/planner/nlu/patterns.ts) |
| "kebabs", "imambara", "chikankari" | food, heritage, shopping | [`patterns.ts`](../../features/planner/nlu/patterns.ts) |
| "remove shopping", "keep Tunday Kababi" | edit and lock | [`parse-edit-command.ts`](../../features/planner/nlu/parse-edit-command.ts) |
| "make day 2 more relaxed", "cheaper" | pace and budget changes | [`edit-command-patterns.ts`](../../features/planner/nlu/edit-command-patterns.ts) |
| "what's next", "how far", "take me to…" | live navigation | [`intent-router.ts`](../../features/planner/agent/intent-router.ts) |
| "veg only", "not spicy", "minimal walking" | food and walking preferences | [`agent-intent-patterns.ts`](../../features/planner/agent/agent-intent-patterns.ts) |

How well this works against real requests: [planner eval results](planner-eval-results.md).
