# API

The route handlers in `app/api/`. All of them run on the server, call `guardApiRequest` first, and answer JSON.

## Contents

- [Common behaviour](#common-behaviour)
- [GET /api/ai/status](#get-apiaistatus)
- [POST /api/ai/plan](#post-apiaiplan)
- [POST /api/ai/edit](#post-apiaiedit)
- [POST /api/ai/place](#post-apiaiplace)
- [POST /api/ai/rank](#post-apiairank)
- [POST /api/ai/share](#post-apiaishare)
- [POST /api/ai/budget](#post-apiaibudget)
- [POST /api/ai/localize](#post-apiailocalize)
- [GET /api/nearby-essentials](#get-apinearby-essentials)
- [Other AI routes](#other-ai-routes)
- [Travel, search and SOS](#travel-search-and-sos)
- [Accounts and sync](#accounts-and-sync)

## Common behaviour

| Rule | Value |
|---|---|
| Origin | Same-origin requests only; others get `403` |
| Rate limit | 30 calls per minute per IP; then `429` with `Retry-After` |
| Body size | 64 KB by default; larger bodies get `413` |
| Without `GEMINI_API_KEY` | AI routes still answer, from the rule engine |

Source: `lib/security/api-guard.ts`.

## GET /api/ai/status

Whether Gemini is on. Response: `{ "enabled": boolean, "model": string }`. Cached for 60 seconds.

## POST /api/ai/plan

Request: `{ "text": "2 days with family, monuments and chaat", "preferences": UserPreferences }`. The planner page sends both: `preferences` holds the choices the traveller confirmed, and they win over the text. With text alone, Gemini reads the preferences too. The text is trimmed and clipped. Response: `{ preferences, itinerary, understoodAs? }`, where `itinerary.plannedBy` is `"gemini"` or `"rule-based"`. `400` if both are missing.

## POST /api/ai/edit

Request: `{ "text": "swap day 2 lunch for something veg", "trip": Trip }`. Response: the edited trip, or the reason it could not be applied.

## POST /api/ai/place

Request: `{ "placeId": "bara-imambara", "question": "why is it called Bhool Bhulaiya?" }`. Response: a short answer grounded in the place's curated facts.

## POST /api/ai/rank

Request: `{ "originId": string, "candidateIds": string[] }`. Response: the candidates ordered as the best next stops from the origin.

## POST /api/ai/share

Request: `{ "itinerary": Itinerary }`. Response: a short shareable summary of the trip.

## POST /api/ai/budget

Request: `{ "itinerary": Itinerary }`. Response: cheaper swaps for paid stops.

## POST /api/ai/localize

Request: `{ "text": string, "sample": string }`. Response: `text` rewritten in the language and script of `sample`.

## GET /api/nearby-essentials

Fallback source for nearby essentials when Overpass is unreachable. Needs `LOCATIONIQ_API_KEY`; without it the route answers `503`.

Query: `lat`, `lon`, `radiusMeters` (at most 10 000) and `categories`, a comma-separated list of `hospital, pharmacy, grocery, food, atm, police, mall`.

Response: `{ "results": EssentialPOI[] }`. `400` on invalid input, `502` if LocationIQ fails.

## Other AI routes

| Route | Request | Response |
|---|---|---|
| `POST /api/ai/understand` | `{ text }` | `{ hints }` that fill in the planner's answers. `503` means use the on-device reading |
| `POST /api/ai/search` | `{ query }` | `{ answer, places }` for searches that are questions. Only places from the guide |
| `POST /api/ai/transcribe` | `{ audio, mimeType, lang }`, audio in base64 | `{ text }` |
| `POST /api/ai/listen` | `{ lang }` | `{ token, setup }`, a one-use pass for live transcription |
| `GET /api/ai/tts` | `lang`, `text`, optional `voice=man` | `audio/wav`, kept by the CDN |

## Travel, search and SOS

| Route | What it returns |
|---|---|
| `GET /api/trains?no=12004` | Delay, platforms and stops from RailRadar. Add `station=LKO` for the coach order |
| `GET /api/flights?callsign=IGO2052` or `?lat=&lng=` | Live aircraft positions from adsb.lol |
| `GET /api/search?q=` | Places the guide doesn't have. Add `in=india` to look across the country |
| `POST /api/overpass` | Relay for the nearby-essentials query, in that exact shape only |
| `GET`, `POST /api/sos/alert` | Which alert channels are on; sends an alert to up to five contacts |
| `POST /api/feedback` | Saves one answer about a place's timings or a trip plan. No sign-in, 6 a minute per IP |
| `GET`, `POST /api/sos/track` | The live position shown on `/track` |

## Accounts and sync

| Route | Request | Response |
|---|---|---|
| `POST /api/account` | `{ action: "signup" or "login", username, password }` | `{ key }`, the account's sync key |
| `GET`, `PUT /api/preferences` | `device` (and `profile` to save) | `{ profile }` or `204` |
| `GET`, `PUT /api/progress` | header `x-yatra-device` to read; `device` and the progress to save | `{ progress }` or `204` |
| `POST /api/count` | `{ events: [{ kind, label }] }`, labels from `lib/usage/allowed.ts` | `204`, after adding to the anonymous daily totals |

---

[Architecture](architecture.md) · [Features](../product/features.md)
