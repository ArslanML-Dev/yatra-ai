# lib/

All the logic lives here. Nothing in this folder renders UI.

| Folder | What it does | Start with |
|---|---|---|
| `nlu/` | Turns text into structured data: a trip request into preferences, a chat message into an edit command. Keyword and regex rules, no LLM. | `parse-preferences.ts`, `parse-edit-command.ts` |
| `agent/` | Decides what a chat message is asking for and runs it against the current trip. | `intent-router.ts` |
| `itinerary/` | The planning engine: score places, cluster them by distance, fill time slots, build the days. | `generate-itinerary.ts` |
| `trip/` | Trip state (reducer + store), budget estimate, share text, local saving. | `trip-reducer.ts`, `budget-estimator.ts` |
| `geo/` | Haversine distance, bearing, nearest places, directions links. | `distance.ts` |
| `data/` | Curated Lucknow places, one file per category, each with a source. | `index.ts` |
| `providers/` | Interfaces for places, AI, maps and nearby essentials, plus the implementations in use. | `provider-registry.ts` |
| `conversation/`, `profile/`, `hooks/`, `utils/` | Chat state, saved travel profile, browser hooks (voice, GPS), small helpers. | |
