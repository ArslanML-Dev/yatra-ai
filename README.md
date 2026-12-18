<p align="center">
  <img src="docs/assets/banner.png" alt="Yatra AI banner: Pehle aap, Lucknow. A mehrab arch with a kesar sun and the word यात्रा">
</p>

<h3 align="center">
  <a href="https://yatra-ai-five.vercel.app">Open the live app</a> &nbsp;·&nbsp;
  <a href="docs/ARCHITECTURE.md">Architecture</a> &nbsp;·&nbsp;
  <a href="docs/FEATURES.md">Features</a> &nbsp;·&nbsp;
  <a href="docs/API.md">API</a> &nbsp;·&nbsp;
  <a href="CHANGELOG.md">Changelog</a>
</h3>

<p align="center">
  <a href="https://github.com/ArslanML-Dev/yatra-ai/actions/workflows/ci.yml"><img src="https://github.com/ArslanML-Dev/yatra-ai/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
  <img src="https://img.shields.io/badge/Next.js-16-0e3a41?style=flat-square" alt="Next.js 16">
  <img src="https://img.shields.io/badge/Gemini-Flash--Lite-e0702a?style=flat-square" alt="Gemini Flash-Lite">
  <img src="https://img.shields.io/badge/SOS-works_offline-3d6a48?style=flat-square" alt="SOS works offline">
  <img src="https://img.shields.io/badge/Smart_India_Hackathon-2026-c33f67?style=flat-square" alt="Smart India Hackathon 2026">
</p>

---

I live in Lucknow. Planning a trip to a city you don't know means hours of tabs and blogs before you even know which places are near each other. With Yatra AI you write one sentence, the way you'd text a friend, and it plans the trip so that each day stays in one part of the city.

<h2><img src="docs/assets/h/see-it-plan.svg" height="64" alt="See it plan"></h2>

<p align="center">
  <img src="docs/assets/storyboard.gif" width="800" alt="Animation from the homepage: a sentence is typed, read back as chips (2 days, friends, heritage, food, relaxed pace), the planned places light up on a map of Lucknow and each day's route is drawn">
</p>

This is the homepage explainer, and none of it is mocked. The chips are what the parser read, the dots are the 26 real places at their real coordinates, and the routes are the engine's actual plan for that sentence, computed when the page builds.

<h2><img src="docs/assets/h/fly-over.svg" height="64" alt="Fly over the city"></h2>

<p align="center">
  <img src="docs/assets/hero.png" width="860" alt="Homepage hero: Lucknow at dusk, with Rumi Darwaza, the Bara Imambara domes and the clock tower in layered silhouette, kites in a peacock-to-kesar sky, the gold title Pehle aap, Lucknow. and a box to type the trip">
</p>

The homepage opens on Lucknow at dusk. The skyline is three layers drawn in SVG (Bara Imambara, Rumi Darwaza, the Husainabad clock tower) that part as you scroll, and the box under the title takes your sentence straight to the planner.

Every plan, and the homepage demo, then gets a **god's-eye view**: a tilted 3D Lucknow from OpenStreetMap buildings ([MapLibre GL](https://github.com/maplibre/maplibre-gl-js) with [OpenFreeMap](https://openfreemap.org) tiles, no API key). The camera flies stop to stop while the route draws itself. Turn on the **AI guide** and Gemini tells each place's story from our own data, read aloud by the browser. Without WebGL or a connection it falls back to a flat sketch of the same route.

<h2><img src="docs/assets/h/metro.svg" height="64" alt="Ride the Red Line"></h2>

<p align="center">
  <img src="docs/assets/metro.png" width="860" alt="Metro tours page: the Lucknow Metro Red Line drawn to its real shape from CCS Airport to Munshipulia, with the five stations that have walks highlighted in gold">
</p>

`/metro` takes the 21 Red Line stations from OpenStreetMap and works out, for each one, which places in the guide are within a 1.5 km walk. You get the walk in order, the time, the number of stations and the approximate fare from the airport and from Charbagh, and a 3D flyover of the walk with the metro line under it. It also says plainly that the old-city monuments are off the line today, with the nearest station and the e-rickshaw hop.

<h2><img src="docs/assets/h/designed.svg" height="64" alt="Designed to feel like Lucknow"></h2>

<table>
<tr>
<td width="34%" valign="top"><img src="docs/assets/home-phone.png" alt="Homepage on a phone: Pehle aap, Lucknow. headline in Yatra One over a jaali pattern"></td>
<td valign="top">

The look comes from the city, not a template:

- **Pehle aap** (after you), Lucknow's famous courtesy line, is the headline.
- **A dusk skyline** of Rumi Darwaza, the Imambaras and the clock tower, with patang kites and gold dust.
- **Mehrab arches** like Rumi Darwaza frame the photos.
- **Jaali** lattice from the Imambaras is the background tile.
- **Chikan** running-stitch dots underline every page title.
- **Rail-ticket stubs** hold the parsed trip and each poster day.
- **Colours:** chikan ivory, kesar, lakhori brick, peacock teal and Lucknow rose.
- **Type:** [Yatra One](https://fonts.google.com/specimen/Yatra+One), drawn from Indian hand-painted signs, with [Mukta](https://fonts.google.com/specimen/Mukta) for Hindi and English body text.

</td>
</tr>
</table>

<h2><img src="docs/assets/h/talk.svg" height="64" alt="Talk to it"></h2>

<table>
<tr>
<td width="50%"><img src="docs/assets/plan-parse.png" alt="The planner reading back the Hinglish sentence '3 din Lucknow mein family ke saath, heritage aur kebabs, aaram se' as 3 days, family, heritage, food"></td>
<td width="50%"><img src="docs/assets/itinerary.png" alt="Day 1 of the plan: Sharma Ji Ki Chai, then Bara Imambara, with walk, drive and auto fare between them"></td>
</tr>
<tr>
<td>It reads the sentence back before planning anything, so you can fix what it got wrong. Hinglish works too.</td>
<td>Each stop has a reason, the hop from the last one (walk, drive, auto fare) and a Google Maps link.</td>
</tr>
</table>

<h2><img src="docs/assets/h/gemini.svg" height="64" alt="Where Gemini comes in"></h2>

Gemini (`gemini-3.1-flash-lite`) does the language work; my own code keeps it honest. Every call goes through one file, [`lib/ai/gemini.ts`](lib/ai/gemini.ts), which forces a JSON schema on the answer, times out after 15 s, caches, and rate-limits per user. If Gemini is down, slow, or returns something that doesn't fit, the app quietly uses the rule engine below, so it never breaks. A badge on the planner says which one is answering.

| Feature | What Gemini does | Code |
|---|---|---|
| Plan from one sentence | Reads English, Hindi or Hinglish and picks days, stops and reasons, only from the 26 real place IDs | [`lib/ai/plan-trip.ts`](lib/ai/plan-trip.ts) |
| Edit by chat | Turns "swap day 2 lunch for something veg" into function calls on the trip | [`lib/ai/edit-trip.ts`](lib/ai/edit-trip.ts) |
| Ask about a place | Answers questions using only that place's sourced facts | [`lib/ai/place-guide.ts`](lib/ai/place-guide.ts) |
| What next / cheaper swaps / share text / replies in your language | Ranks nearby stops, suggests budget swaps, writes the share summary | [`lib/ai/`](lib/ai) |

How well it does is measured, not guessed: [`eval/`](eval) runs the same requests against real Gemini, a fake model and no key. Results: [`docs/eval-results.md`](docs/eval-results.md).

<h2><img src="docs/assets/h/rule-engine.svg" height="64" alt="The rule engine underneath"></h2>

When there is no AI, understanding your sentence and building the plan are plain TypeScript rules that run in your browser. The same sentence always gives the same plan, and every decision has a line of code I can point at. At SIH a judge asked me to open the code and show exactly that, so here is the map.

```mermaid
flowchart LR
    S["💬 your sentence"] --> P["parse-preferences.ts<br/>days · group · interests · pace · budget"]
    P --> SC["scoring.ts<br/>score every place"]
    SC --> CL["cluster-places.ts<br/>group within 4 km"]
    CL --> SL["slot-rules.ts<br/>breakfast → night"]
    SL --> G["generate-itinerary.ts<br/>one cluster per day"]
    G --> PLAN["🗺️ day-wise plan"]

    classDef nlu fill:#fbe3cf,stroke:#c8742c,color:#14213d
    classDef eng fill:#dfe6f2,stroke:#14213d,color:#14213d
    classDef end1 fill:#14213d,stroke:#14213d,color:#f7f1e6
    class S,PLAN end1
    class P nlu
    class SC,CL,SL,G eng
```

Once the plan exists, every chat message takes a second route:

```mermaid
flowchart LR
    M["💬 'remove it'<br/>'take me to Rumi Darwaza'<br/>'make day 2 more relaxed'"] --> R{"intent-router.ts"}
    R -->|edit| E["parse-edit-command.ts<br/>→ execute-edit-intent.ts"]
    R -->|navigate / nearby / how far| A["execute-agent-intent.ts"]
    R -->|"'it' could mean two places"| Q["asks you which one"]
    E --> T["updated trip"]
    A --> T

    classDef q fill:#fbe3cf,stroke:#c8742c,color:#14213d
    classDef n fill:#dfe6f2,stroke:#14213d,color:#14213d
    class Q q
    class M,R,E,A,T n
```

Three rules I held myself to:

1. **A place you lock never gets dropped.** If its area doesn't fit the trip, it moves to the nearest day instead. See `guaranteeLockedPlacement` in [`generate-itinerary.ts`](features/itinerary/engine/generate-itinerary.ts).
2. **It doesn't guess on anything destructive.** "Remove it" only works if exactly one place was mentioned recently. Otherwise it asks. See [`resolve-reference.ts`](features/planner/agent/resolve-reference.ts).
3. **No made-up facts.** Each of the 26 Lucknow places has a source, a link and a verification status. Where I couldn't verify something, the app says "reportedly" instead of stating it. See [`DATA_SOURCES_AND_TRUST.md`](docs/DATA_SOURCES_AND_TRUST.md).

<h2><img src="docs/assets/h/say.svg" height="64" alt="Things you can say to it"></h2>

| You say | What it picks up | Where that happens |
|---|---|---|
| "a long weekend", "4 nights", "two weeks" | trip length (4 nights → 5 days) | [`parse-preferences.ts`](features/planner/nlu/parse-preferences.ts) |
| "with my parents", "honeymoon", "work trip" | family / couple / business | [`patterns.ts`](features/planner/nlu/patterns.ts) |
| "kebabs", "imambara", "chikankari" | food / heritage / shopping | [`patterns.ts`](features/planner/nlu/patterns.ts) |
| "remove shopping", "keep Tunday Kababi" | edit and lock | [`parse-edit-command.ts`](features/planner/nlu/parse-edit-command.ts) |
| "make day 2 more relaxed", "cheaper" | pace and budget changes | [`edit-command-patterns.ts`](features/planner/nlu/edit-command-patterns.ts) |
| "what's next", "how far", "take me to…" | live navigation | [`intent-router.ts`](features/planner/agent/intent-router.ts) |
| "veg only", "not spicy", "minimal walking" | food and walking preferences | [`agent-intent-patterns.ts`](features/planner/agent/agent-intent-patterns.ts) |

You can also speak instead of typing (Web Speech API, [`use-speech-recognition.ts`](lib/hooks/use-speech-recognition.ts)).

<h2><img src="docs/assets/h/trip.svg" height="64" alt="On the trip itself"></h2>

Planning is the first hour. These are for the next three days, and none of them needs a key, an account or a signal.

<table>
<tr>
<td width="50%" valign="top"><img src="docs/assets/kharcha-split.png" alt="Split the kharcha: three friends log ₹4,050 and the app says Kabir pays Me ₹1,200 and Riya pays Me ₹450, each with a Pay with UPI button"></td>
<td width="25%" valign="top"><img src="docs/assets/safety-card.png" alt="Safety card on a phone: tap-to-call 112, 1363 tourist helpline and 1091 women's helpline, and a Send my location on WhatsApp button"></td>
<td width="25%" valign="top"><img src="docs/assets/trip-poster.png" alt="A story-size trip poster: a peacock-teal arch with लखनऊ and '3 days in Lucknow', then one coloured ticket per day"></td>
</tr>
<tr>
<td valign="top"><b>Split the kharcha.</b> Log who paid for the kebabs and the auto. It works out the fewest payments to settle up, and on Android opens GPay, PhonePe or Paytm with the amount filled in (<code>upi://pay</code>). Money is counted in paise, so ₹100 split three ways still adds up. <a href="features/itinerary/trip/expense-split.ts"><code>expense-split.ts</code></a></td>
<td valign="top"><b>In case of trouble.</b> 112, the tourist helpline 1363 and the women's helpline 1091 as tap-to-call buttons, from the <a href="https://www.incredibleindia.gov.in/en/emergency">Ministry of Tourism</a>, plus "send my location". Cached for offline.</td>
<td valign="top"><b>Trip poster.</b> A 1080×1920 image for your story or the family group, drawn in the browser. With Gemini on, its one-line trip summary becomes the tagline. <a href="features/itinerary/trip/trip-poster.ts"><code>trip-poster.ts</code></a></td>
</tr>
</table>

**Add to calendar** downloads the plan as an `.ics` file, so every stop lands in Google Calendar, Apple Calendar or Outlook with a map link and a reminder 30 minutes before ([`calendar-export.ts`](features/itinerary/trip/calendar-export.ts)).

<h2><img src="docs/assets/h/traffic.svg" height="64" alt="Built to take real traffic"></h2>

Most of Yatra AI is static pages and code that runs on your phone, so a thousand more users cost the server almost nothing. The only paid path, Gemini, sits behind four guards: other websites and scripts are refused, request bodies are capped, each IP gets 30 calls a minute, and Gemini itself is rate-limited and cached. If any guard says no, the rule engine answers instead, so nobody sees an error. The design, the threat table and the honest limits are in [`docs/SYSTEM_DESIGN.md`](docs/SYSTEM_DESIGN.md). Every push runs typecheck, lint, the test suite and a production build in [CI](.github/workflows/ci.yml).

<h2><img src="docs/assets/h/code.svg" height="64" alt="If you want to read the code"></h2>

Start with [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the diagram and data flow, and [`docs/FEATURES.md`](docs/FEATURES.md) for where each feature lives. The README headings are SVGs drawn by [`scripts/readme-headings.mjs`](scripts/readme-headings.mjs). In short:

```
app/            routes: plan · explore · map · metro · place/[id] · essentials · sos · search · saved
features/
  search/       typo-tolerant, Hindi-aware, voice search across the whole app
  emergency/    SOS: call 112, live location to trusted contacts, helplines (works offline)
  essentials/   hospitals, medical stores, grocery, food near you on an open map
  planner/      sentence → preferences (nlu), chat intents (agent)      ← start here
  itinerary/    scoring, 4 km clustering, time slots (engine); trip state, budget, sharing (trip)
  map/          Leaflet map and the 3D god's-eye flyover
  transport/    metro tours, fares, live navigation
  places/, home/, profile/, audio-guide/
components/     shared layout (header, bottom nav, footer) and UI primitives
lib/            shared logic: AI client, providers, curated data, security, geo, weather
docs/           architecture, features, API, PRD, design, data sourcing
```

Server code is small: [`app/api/ai/`](app/api/ai) holds the Gemini routes (the key never reaches the browser), and [`app/api/nearby-essentials/route.ts`](app/api/nearby-essentials/route.ts) finds hospitals, ATMs and pharmacies near you. Every one of them goes through [`lib/security/api-guard.ts`](lib/security/api-guard.ts) first. The rest runs in the browser.

<h2><img src="docs/assets/h/run.svg" height="64" alt="Run it"></h2>

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck && npm run lint && npm test
```

No API keys needed to run it. Put `GEMINI_API_KEY` in `.env.local` (free key from [Google AI Studio](https://aistudio.google.com/apikey)) to turn on the Gemini features; without it everything runs on the rule engine. `LOCATIONIQ_API_KEY` is optional and only adds a second source for nearby essentials.

<h2><img src="docs/assets/h/why.svg" height="64" alt="Why the problem is real"></h2>

- Travellers spend **303 minutes** with travel content in the 45 days before booking. ([Expedia Group, 2023](https://www.expedia.com/newsroom/eg-path-to-purchase-research))
- **22% of U.S. adults** call building the itinerary one of the most frustrating parts of planning a trip. ([Priceline / The Harris Poll](https://press.priceline.com/new-priceline-research-finds-average-traveler-spends-two-full-work-days-to-plan-and-book-trips/))

<h2><img src="docs/assets/h/honest.svg" height="64" alt="What's honest to say about it"></h2>

It only knows Lucknow, and only 26 places. Without a Gemini key the NLU is keyword rules, so an unusual sentence falls back to defaults, which you can fix on the form before generating. With Gemini, it can still misread you, which is why it reads the request back ("Understood as…") before you generate. The 3D flyover joins stops with curves to show their order, not the road route, and metro fares and hours are approximate (₹10 to ₹60, about 6 am to 10 pm), so check at the station. Adding a city is mostly data work: [`docs/adding-a-city.md`](docs/adding-a-city.md).

---

<sub>Designed and built by <a href="https://github.com/ArslanML-Dev">Arslan Khan</a>. See <a href="LICENSE">LICENSE</a>.</sub>
