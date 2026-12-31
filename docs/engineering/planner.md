# How planning works

What happens between your sentence and the finished trip, and which file does it.

## A new trip

1. The planner page turns the sentence into choices (days, food, budget, company) and the traveller corrects them. [`understand-trip.ts`](../../lib/ai/understand-trip.ts) asks Gemini for the reading, and [`parse-taps.ts`](../../features/planner/nlu/parse-taps.ts) reads it on the device at once.
2. For 2 to 15 days described in words, "Build my plan" sends the sentence and the confirmed choices to [`app/api/ai/plan`](../../app/api/ai/plan/route.ts). The choices win where the two disagree.
3. [`trip-pool.ts`](../../features/itinerary/engine/trip-pool.ts) keeps the places that suit the diet and the budget. Gemini gets that list and must answer in a fixed JSON shape, choosing only from those ids. [`gemini.ts`](../../lib/ai/gemini.ts) holds the timeout, the cache and the rate limits for every call.
4. [`check-plan.ts`](../../features/itinerary/engine/check-plan.ts) checks each stop: a real place, not used before, open at that hour, near the rest of its day, and no more sights than the pace allows. A stop at a closed hour moves to an open one if it can. Trips out of the city need 4 days and are never back to back.
5. The rule engine adds missing meals near the sights and any place you named that was left out. It plans a day itself when too little of Gemini's is left.
6. If Gemini did not answer in time, or more than half its days failed the check, the rule engine plans the whole trip from the same choices. Offline, it does that in the browser.

Gemini is not called when it would add nothing. Taps with no sentence go straight to the rule engine, which reads every choice already. An outing of a day or less goes to [`plan-outing.ts`](../../features/itinerary/engine/plan-outing.ts), because it has to fit the clock.

Opening hours are checked for the 43 of 90 places whose hours are in the data. The rest say "Timings not confirmed" ([opening hours](../product/opening-hours.md)). A plan made without a start date can't know which day is Monday, so the trip page names the stops that shut one day a week.

## The rule engine

The same request always gives the same places in the same order.

| Step | File |
|---|---|
| Put Hindi, Hinglish and other languages into the same plain words | [`normalize-request.ts`](../../features/planner/nlu/normalize-request.ts) |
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

## Tested against real requests

The rule engine alone is checked on 365 requests: [results and failures](planner-eval-results.md).

With real Gemini, the same 20 requests ([`eval/requests.ts`](../../eval/requests.ts)) in English, Hindi, Hinglish and edge cases:

| | 4 December 2026 | 25 December 2026 |
|---|---|---|
| Where | on a laptop, before `check-plan.ts` | the live site, with `check-plan.ts` |
| Planned by Gemini | 18 | 18 |
| Planned by the rule engine | 2, after a 15 s timeout | 2, each answered in about 2 s (the reason wasn't logged) |
| Real places only, no repeats | 20 | 20 |
| Right number of days | 19 ("0 days" became 3) | 19 (the same one) |
| Time | 5.3 s on average | 1.8 to 5.7 s |

Both runs send only the sentence. Of the 18 on 25 December, 14 kept every day Gemini planned. In the other 4 the rule engine planned one or two of the days. Details of the first run: [planner eval results](planner-eval-results.md).
