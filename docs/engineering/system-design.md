# System design: how Yatranama serves many people on free tiers

The short version: almost all the work happens in the traveller's own browser, the server only does the parts that need a secret key, and every one of those parts has a cheap guard in front and a rule-based fallback behind.

```mermaid
flowchart LR
    U["📱 traveller's phone"] -->|HTML, JS, fonts| CDN["Vercel CDN<br/>static pages, hashed assets"]
    U -->|plan, edit, Q&A| G["/api/ai/* (serverless)"]
    U -->|hospitals, ATMs| N["/api/nearby-essentials"]
    U -->|tiles, weather, routes| P["public free APIs<br/>OSM · Open-Meteo · OSRM · Overpass"]
    G --> GUARD{{"api-guard.ts<br/>same-origin · bot UA · body cap · 30/min/IP"}}
    N --> GUARD
    GUARD --> GEM["gemini.ts<br/>schema · 15 s timeout · cache · per-user + global limit"]
    GEM -->|ok| GEMINI["Gemini Flash-Lite"]
    GEM -->|any failure| RULES["rule engine<br/>(same code the browser runs)"]
    U -.->|offline| SW["service worker<br/>cached pages + trip in localStorage"]

    classDef edge fill:#dfe6f2,stroke:#14213d,color:#14213d
    classDef guard fill:#fbe3cf,stroke:#c8742c,color:#14213d
    class CDN,P,SW edge
    class GUARD,GEM guard
```

## Where the load goes

| Work | Runs on | Cost per extra user |
|---|---|---|
| Pages, scripts, images | Vercel CDN (most routes are static, see `npm run build` output) | none on our side |
| Planning without a key, editing, scoring, clustering, budget, kharcha split, calendar export | the traveller's browser | none |
| Plan / edit / place Q&A with Gemini | one serverless call each | one Gemini call, or zero on a cache hit |
| Nearby essentials | Overpass from the browser; our route only as a fallback | one LocationIQ call when used |
| Weather, AQI, walking routes, map tiles | public APIs straight from the browser | none |
| Saved trip, saved places, expenses | `localStorage` on the phone; Supabase when signed in | none, or a small sync call when signed in |

No instance keeps user state in memory, so any instance can answer any request. What has to be stored (preferences, accounts and their synced trips, live SOS positions) is in Supabase, and an account is optional.

## Guards, from cheapest to most expensive

1. **`lib/security/api-guard.ts`** runs first on every `/api` route except the cached status check:
   - refuses cross-site calls (`Sec-Fetch-Site: cross-site` or a foreign `Origin`), so no other site can use us as a free Gemini proxy;
   - refuses script clients (curl, python-requests, Go, Scrapy, empty user agent);
   - caps POST bodies at 64 KB by `Content-Length` before parsing, and insists on JSON;
   - allows 30 calls a minute per IP across all servers, then answers `429` with `Retry-After`. Live SOS tracking has its own allowance of 90.
2. **Route validation**: each route reads only the fields it needs, clips text (1,000 characters for a plan), and rejects oversized trips (`isBoundedItinerary`: at most 15 days, 12 stops a day).
3. **`lib/ai/gemini.ts`**: 20 Gemini calls a minute per user and 200 in total, across all servers, a one-hour response cache (200 entries), a 15 s timeout (10 s for a trip of up to 5 days), and a JSON schema check on every answer. Place IDs the model invents are dropped.
   **Site text in another language** is translated once per string and kept in Vercel's data cache, which all servers share and which outlives a release (`lib/cache/lasting-cache.ts`). So the second reader of a page in Tamil costs no Gemini call. Only strings from our own source code are kept (`scripts/site-strings.mjs` lists them before each build). Text a visitor typed goes to Gemini in a separate call and is not shared.
4. **Fallback**: if any of that says no, the rule engine answers. A user never sees an error because of quota.
5. **Headers** (`next.config.ts`): strict CSP with an explicit `connect-src` allow-list, `frame-ancestors 'none'`, HSTS, `nosniff`, and a Permissions-Policy that allows only location and microphone.
6. **Secrets**: `GEMINI_API_KEY` and `LOCATIONIQ_API_KEY` are read on the server only (`config/env.ts`). The browser never sees them; `/api/ai/status` reports only whether a key exists.

| Threat | What stops it |
|---|---|
| Someone scripts our API to burn the Gemini quota | bot-UA block, per-IP limit, global Gemini cap, cache |
| Another website calls our API from its visitors' browsers | same-origin check |
| A giant request body or a 500-day trip | `Content-Length` cap, `isBoundedItinerary`, text clipping |
| Prompt injection in the trip request | the model may only return known place IDs through a fixed schema; the eval includes an injection case |
| XSS through place text or AI text | React escaping (no `dangerouslySetInnerHTML` anywhere), strict CSP |
| Key leaks | server-only env, never logged, never in the bundle |

## Honest limits, and the next step for each

- **Limits fail open.** Every server counts in its own memory first, then in one Postgres counter they all share (`lib/security/shared-limit.ts`, `take_api_slot`). If the database is slow or down, calls go ahead on the in-memory limit for 30 seconds. The limits are per IP address, and many phones on one mobile network can share an address, so raise them if real people start seeing 429s on `/dashboard`.
- **The usage totals can be inflated.** Counting is anonymous, so someone determined could send fake visits. Labels come from fixed lists (`lib/usage/allowed.ts`), so they can't store anything else. Treat the numbers as a good estimate.
- **The user-agent check is a speed bump, not a wall.** A determined bot can fake a browser. The real protection is that the expensive path (Gemini) is capped globally and always has a free fallback.
- **One city, 83 places, and nine around it.** Data is bundled with the app, which is fast and free. Many cities would move place data behind `provider-registry.ts` into a JSON file per city on the CDN, loaded on demand. [`adding-a-city.md`](../guides/adding-a-city.md) has the steps.
- **Public APIs have no uptime promise.** Overpass and OSRM mirrors do go down. Nearby essentials already falls back to LocationIQ; routes fall back to straight-line distance.

## How it is checked

- `npm test`: unit tests including `tests/api-guard.test.ts` (cross-site, bots, body size, 429 and window sliding), `tests/request-guards.test.ts` and `tests/gemini-limits.test.ts`.
- `.github/workflows/ci.yml`: typecheck, lint, tests and a production build on every push and pull request.
- Dependabot opens weekly grouped updates for npm and monthly ones for GitHub Actions.
