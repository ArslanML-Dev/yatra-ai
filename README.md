<p align="center">
  <a href="https://yatra-ai-xi.vercel.app">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="docs/assets/hero.jpg">
      <img src="docs/assets/hero.webp" width="100%" alt="Yatranama: India, starting with Lucknow. Rumi Darwaza in lights, while the sky goes from evening to night, dawn and day">
    </picture>
  </a>
</p>

<p align="center">
  <b><a href="https://yatra-ai-xi.vercel.app">Open the app</a></b> &nbsp;·&nbsp;
  <a href="https://yatra-ai-xi.vercel.app/app">Android app</a> &nbsp;·&nbsp;
  <a href="docs/product/features.md">Features</a> &nbsp;·&nbsp;
  <a href="docs/engineering/architecture.md">Architecture</a> &nbsp;·&nbsp;
  <a href="docs/README.md">All docs</a> &nbsp;·&nbsp;
  <a href="CHANGELOG.md">Changelog</a>
</p>

I live in Lucknow. If you don't, planning a trip here means hours of tabs before you even know which places are near each other. Yatranama (formerly Yatra AI) is a personalised AI travel companion for India, starting with Lucknow: you write one sentence, the way you'd text a friend, and get a day-by-day plan you can change. An early version was built for Smart India Hackathon 2026, and I'm still building it.

<h3 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/headings/one-sentence-dark.svg">
    <img src="docs/assets/headings/one-sentence-light.svg" width="460" alt="One sentence in, a trip out">
  </picture>
</h3>

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="docs/assets/plan-a-trip-dark.jpg">
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/assets/plan-a-trip-light.jpg">
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/plan-a-trip-dark.webp">
    <img src="docs/assets/plan-a-trip-light.webp" width="100%" alt="Recording of the live planner. The sentence '3 din Lucknow, family ke saath. Heritage aur kebabs.' is typed, the answers fill in as 3 days with family, and the finished trip scrolls past, stop by stop">
  </picture>
</p>

That is the live site, planning from a sentence in Hinglish. Each day gets its own theme and no place comes twice, for trips of 1 to 15 days. Every stop has a time, how long to stay, and the walk or cab from the last one. If a day isn't for you, swap that day and the rest stays.

The guide holds 83 places and 41 dishes in Lucknow and nine outside it for longer trips, such as Ayodhya and Naimisharanya. Each has a source and a link, and where I couldn't confirm something the app says so. Opening hours name who says so and when it was read, and 47 places honestly say "Timings not confirmed" ([the list](docs/product/opening-hours.md)). Its fallback planner is checked on 365 requests, and [the ones it gets wrong](docs/engineering/planner-eval-results.md) are published.

<h3 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/headings/around-the-city-dark.svg">
    <img src="docs/assets/headings/around-the-city-light.svg" width="460" alt="Around the city">
  </picture>
</h3>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/phones-dark.webp">
    <img src="docs/assets/phones-light.webp" width="100%" alt="Four screens on a phone: the food guide, metro tours on the Red Line, Where is my train, and the emergency page">
  </picture>
</p>

- **Food** opens on what the city eats at this hour.
- **Metro** takes the 21 Red Line stations and shows what is within a walk of each, with a 3D flyover of the way.
- **Trains** lists every stop, follows the train by GPS on board, and wakes you before your station, without internet once opened.
- **SOS** calls 112, shares your location and lists the helplines. It works offline, with [limits you should know](docs/product/navigation-and-sos-limits.md).

There is also a [route map with spoken directions](docs/product/features.md#route-map-and-navigation) in 17 languages, a [flight guide](docs/product/features.md#trains-and-flights), and hospitals, medicine and ATMs near you.

Once you are on the trip, it [splits the kharcha](features/itinerary/trip/expense-split.ts) between friends in exact paise, [saves the plan to your calendar](features/itinerary/trip/calendar-export.ts) and [draws a poster](features/itinerary/trip/trip-poster.ts) of it.

<h3 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/headings/who-decides-dark.svg">
    <img src="docs/assets/headings/who-decides-light.svg" width="460" alt="Who decides what">
  </picture>
</h3>

Gemini does the parts that need judgment: understanding your sentence, choosing and ordering places that suit you, and saying why. My code does the parts with a right answer: opening hours, distances, budget and meals. It can also plan the whole trip alone.

```mermaid
flowchart LR
    S["Your sentence"] --> T["Your choices<br/>read by Gemini, corrected by you"]
    T --> G["Gemini plans the days<br/>only real place ids allowed"]
    G -->|fits the schema| C["Checks<br/>hours, distance, budget, diet, repeats"]
    G -->|slow, down or wrong| R["Rule engine<br/>day themes, pace, meals nearby"]
    C -->|too little is left| R
    C --> P["Your trip"]
    R --> P
```

- **Gemini can only pick places that exist.** The place ids are part of the schema, and an id it makes up is dropped.
- **The rule engine is plain TypeScript.** It needs no key, and [`engine/`](features/itinerary/engine) is where to read it. If you only tap your choices, or go out for a day or less, it plans the trip with no Gemini call.
- **A place you ask for stays.** If the plan leaves it out, the code puts it back.

[How planning works](docs/engineering/planner.md) follows one sentence through the files.

<h3 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/headings/tested-dark.svg">
    <img src="docs/assets/headings/tested-light.svg" width="460" alt="Tested on 20 requests">
  </picture>
</h3>

English, Hindi, Hinglish and awkward cases such as "20 days" and gibberish, run in early December 2026. The baseline is my rule engine with no AI at all.

| | Rules only | With Gemini |
|:--|--:|--:|
| Real places, none repeated | 20 of 20 | 20 of 20 |
| Right number of days | 13 of 20 | **19 of 20** |
| Budget read correctly | 16 of 20 | **20 of 20** |
| Median time | **1 ms** | 3.7 s |

Gemini planned 18 of the 20. The other two hit the 15-second limit, and the rules took over. [Every request, with its failures](docs/engineering/planner-eval-results.md)

<h3 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/headings/did-not-work-dark.svg">
    <img src="docs/assets/headings/did-not-work-light.svg" width="460" alt="What didn't work">
  </picture>
</h3>

- **Bigger Gemini models.** They took 32 to 52 seconds to answer one word, so every plan would have timed out. Flash-Lite answers in under 2.
- **Grouping stops only by distance.** Later days ran out of places. Now each day gets a theme first, and meals sit near that day's sights.

<h3 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/headings/run-it-dark.svg">
    <img src="docs/assets/headings/run-it-light.svg" width="460" alt="Run it">
  </picture>
</h3>

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck && npm run lint && npm test
```

It runs without any key. `GEMINI_API_KEY` in `.env.local` turns on the Gemini features ([free key](https://aistudio.google.com/apikey)). `LOCATIONIQ_API_KEY` adds a second source for places nearby, and `RAILRADAR_API_KEY` adds live train delays.

Next.js 16, React 19, TypeScript, Tailwind CSS, Gemini, Leaflet and MapLibre on OpenStreetMap, deployed on Vercel. Every push goes through type checks, lint, tests and a build in [CI](.github/workflows/ci.yml).

<details>
<summary>What is in each folder</summary>

| Folder | What is in it |
|:--|:--|
| [`app/`](app) | Pages, and the server routes under `app/api/` |
| [`features/`](features) | One folder per feature. Start with `planner/` and `itinerary/` |
| [`lib/`](lib) | Gemini client, place data, API guard, languages |
| [`tests/`](tests), [`eval/`](eval) | Unit tests, and the planner's test against real Gemini |
| [`android/`](android) | The Android app, a wrapper around the site |
| [`docs/`](docs/README.md) | Product, engineering, guides and the project's history |

</details>

<h3 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/headings/limits-dark.svg">
    <img src="docs/assets/headings/limits-light.svg" width="460" alt="What it can't do">
  </picture>
</h3>

It only guides you around Lucknow. Gemini can misread you, which is why the answers stay on screen to correct before you build the plan. Fares, metro hours and road distances are approximate. The 3D flyover joins stops to show their order, so it is not the road. Flights come from route records, so check times with the airline. The spoken directions in languages other than English and Hindi haven't been checked by native speakers yet.

---

<p align="center">
  Designed and built by <a href="https://github.com/ArslanML-Dev">Arslan Khan</a>, with help from AI tools<br>
  <a href="LICENSE">License</a> &nbsp;·&nbsp; <a href="CONTRIBUTING.md">Contributing</a> &nbsp;·&nbsp; <a href="https://yatra-ai-xi.vercel.app/credits">Photo credits</a><br>
  Rumi Darwaza photo: <a href="https://commons.wikimedia.org/wiki/File:Rumi_Darwaza_at_Night.JPG">Kthankbye, CC BY-SA 4.0</a>, sky replaced
</p>

## Build log: the ten-phase plan

- **Phase 1, landing and database.** One migration holds every table (`supabase/migrations/20261231000000_ten_phases.sql`). `/health` is for uptime monitors.
- **Phase 2, one sentence to a trip.** `/ask` and `lib/bot/`: Groq (`GROQ_API_KEY`) first, then Gemini, then the site's own engine for Lucknow. Five requests a day per device. The PDF is written without a library.
- **Phase 3, places from travellers.** Five likes verify a place, three "Not worth it" hide it. Two photos, price, seasons, 60 cities, levels, and a map on `/picks`. Rules: `docs/engineering/traveller-picks.md`.
- **Phase 4, cold start.** `/explore/fifty` maps the founder's fifty places in Lucknow (`lib/data/founder-fifty.ts`), crafts and kitchens first. `/festivals` lists twelve months of 2027, and the next four are on the home page. The badge “Founder-Verified” appears only after Arslan confirms a place.
- **Phase 5, small businesses.** `/vendor` lists stalls, workshops, homestays, guides and drivers. The owner confirms ₹1 to their UPI ID, then gets a page with their numbers and a QR poster. Without `RAZORPAYX_ACCOUNT`, travellers pay them straight by UPI. With it, money goes through Razorpay, less 3% after the first 30 days, and a payout that bounces is tried again and then refunded (`lib/pay/`). Webhook: `/webhook/razorpay`.
- **Phase 6, share and split.** `/t/[id]` opens for anyone with the link. Friends say yes or no, the maker splits the cost with a UPI link for each person, and after the trip three short questions ask how it went. `/t/[id]/pdf` is the PDF.
- **Phase 7, walk with me.** `/walk` keeps one day on the phone: the stops, the walking road and the few map pieces under them, so it opens with no signal. An SOS text works by SMS. The phone's location is read only while walking and never leaves it.
- **Phase 8, WhatsApp.** `/webhook/whatsapp` answers a trip in one line with the plan, a link and a PDF, asks three questions after the trip, and erases a person who sends DELETE. Trips asked for while the AI is down wait in a queue. Four channel posts are written each week for pasting, because WhatsApp has no way to post to a channel by itself.
- **Phase 9, jobs, stories and status.** One daily job at 9 AM in India (`/api/cron/daily`, `lib/jobs/daily.ts`) reminds businesses, asks how trips went and warns from day 55 of the WhatsApp token. On Sundays it also writes the channel posts and the Google Drive copy. `/blog` opens one new story every Monday. `/about` shows uptime, places and trips. Setup: `docs/engineering/ten-phases.md`.
- **Phase 10, founder dashboard.** `/dashboard` is for the owner's account only. It shows messages, people, trips, places, businesses, payments and progress on the five goals. The owner also sends businesses their ₹1 check, removes them, ticks places they have visited and copies the Sunday channel posts there.
