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

Request: `{ "text": "2 days with family, monuments and chaat" }`. The text is trimmed and clipped. Response: a trip plan over the curated Lucknow places. `400` if `text` is missing.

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

---

[Architecture](ARCHITECTURE.md) · [Features](FEATURES.md)
