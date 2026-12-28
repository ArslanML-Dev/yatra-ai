<p align="center">
  <a href="https://yatra-ai-xi.vercel.app">
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcset="docs/assets/hero.jpg">
      <img src="docs/assets/hero.webp" width="100%" alt="The name Yatra AI standing behind Rumi Darwaza in Lucknow, while the sky goes from evening to night, dawn and day">
    </picture>
  </a>
</p>

<p align="center">
  <b><a href="https://yatra-ai-xi.vercel.app">Open the app</a></b> &nbsp;·&nbsp;
  <a href="docs/product/features.md">Features</a> &nbsp;·&nbsp;
  <a href="docs/engineering/architecture.md">Architecture</a> &nbsp;·&nbsp;
  <a href="docs/README.md">All docs</a> &nbsp;·&nbsp;
  <a href="CHANGELOG.md">Changelog</a>
</p>

I live in Lucknow. If you don't, planning a trip here means hours of tabs before you even know which places are near each other. Yatra AI is your personalised AI travel companion: you write one sentence, the way you'd text a friend, and get a day-by-day plan you can change. An early version was built for Smart India Hackathon 2026, and I'm still building it.

<h2>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/headings/one-sentence-dark.svg">
    <img src="docs/assets/headings/one-sentence-light.svg" height="34" alt="One sentence in, a trip out">
  </picture>
</h2>

<p align="center">
  <picture>
    <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="docs/assets/plan-a-trip-dark.jpg">
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/assets/plan-a-trip-light.jpg">
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/plan-a-trip-dark.webp">
    <img src="docs/assets/plan-a-trip-light.webp" width="100%" alt="Recording of the live planner. The sentence '3 din Lucknow, family ke saath. Heritage aur kebabs.' is typed, the answers fill in as 3 days with family, and the finished trip scrolls past, stop by stop">
  </picture>
</p>

That is the live site, planning from a sentence in Hinglish. Each day gets its own theme and no place comes twice, for trips of 1 to 15 days. Every stop has a time, how long to stay, and the walk or cab from the last one. If a day isn't for you, swap that day and the rest stays.

The guide holds 57 places in Lucknow and nine outside it for longer trips, such as Ayodhya and Naimisharanya. Each has a source and a link, and where I couldn't confirm something the app says so.

<h2>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/headings/around-the-city-dark.svg">
    <img src="docs/assets/headings/around-the-city-light.svg" height="34" alt="Around the city">
  </picture>
</h2>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/phones-dark.webp">
    <img src="docs/assets/phones-light.webp" width="100%" alt="Four screens on a phone: the food guide, metro tours on the Red Line, Where is my train, and the emergency page">
  </picture>
</p>

- **Food** opens on what the city eats at this hour.
- **Metro** takes the 21 Red Line stations and shows what is within a walk of each, with a 3D flyover of the way.
- **Trains** lists every stop, follows the train by GPS on board, and wakes you before your station, without internet once opened.
- **SOS** calls 112, shares your location and lists the helplines. It works offline.

There is also a [route map with spoken directions](docs/product/features.md#route-map-and-navigation) in 16 languages, a [flight guide](docs/product/features.md#trains-and-flights), and hospitals, medicine and ATMs near you.

<h2>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/headings/who-decides-dark.svg">
    <img src="docs/assets/headings/who-decides-light.svg" height="34" alt="Who decides what">
  </picture>
</h2>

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

- **Gemini can only pick places that exist.** The place ids are part of the schema, and an id it makes up is dropped. In a [recorded test of 20 requests](docs/engineering/planner-eval-results.md) from December 2026, it planned 18, and every id was real. The rule engine planned the other two.
- **The rule engine is plain TypeScript.** It needs no key, and [`engine/`](features/itinerary/engine) is where to read it. At SIH a judge asked me to open the code and show where a decision is made. This is that code.
- **Gemini is used only where it helps.** If you only tap your choices, or go out for a day or less, the rules plan it with no Gemini call.
- **A place you ask for stays.** If the plan leaves it out, the code puts it back.
- **It asks before it removes.** "Remove it" works only when one place was mentioned. With two, it asks which one.

[How planning works](docs/engineering/planner.md) follows one sentence through the files.

<h2>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/headings/on-the-trip-dark.svg">
    <img src="docs/assets/headings/on-the-trip-light.svg" height="34" alt="On the trip">
  </picture>
</h2>

- **Split the kharcha.** Log who paid for the kebabs and the auto. It works out a short list of payments to settle up and can open a UPI app with the amount filled in. Money is counted in paise, so ₹100 between three still adds up. [`expense-split.ts`](features/itinerary/trip/expense-split.ts)
- **Add to calendar** saves the plan as an `.ics` file with a map link and a reminder for each stop. [`calendar-export.ts`](features/itinerary/trip/calendar-export.ts)
- **Trip poster** draws a story-size picture of the trip in the browser. [`trip-poster.ts`](features/itinerary/trip/trip-poster.ts)

<h2>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/headings/run-it-dark.svg">
    <img src="docs/assets/headings/run-it-light.svg" height="34" alt="Run it">
  </picture>
</h2>

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck && npm run lint && npm test
```

It runs without any key. `GEMINI_API_KEY` in `.env.local` turns on the Gemini features ([free key](https://aistudio.google.com/apikey)). `LOCATIONIQ_API_KEY` adds a second source for places nearby, and `RAILRADAR_API_KEY` adds live train delays.

<h2>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/headings/inside-dark.svg">
    <img src="docs/assets/headings/inside-light.svg" height="34" alt="Inside the repo">
  </picture>
</h2>

Next.js 16, React 19, TypeScript, Tailwind CSS, Gemini, Leaflet and MapLibre on OpenStreetMap, deployed on Vercel. Every push goes through type checks, lint, tests and a build in [CI](.github/workflows/ci.yml).

| Folder | What is in it |
|:--|:--|
| [`app/`](app) | Pages, and the server routes under `app/api/` |
| [`features/`](features) | One folder per feature. Start with `planner/` and `itinerary/` |
| [`lib/`](lib) | Gemini client, place data, API guard, languages |
| [`tests/`](tests), [`eval/`](eval) | Unit tests, and the planner's test against real Gemini |
| [`android/`](android) | The Android app, a wrapper around the site |
| [`docs/`](docs/README.md) | Product, engineering, guides and the project's history |

<h2>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/headings/limits-dark.svg">
    <img src="docs/assets/headings/limits-light.svg" height="34" alt="What it can't do">
  </picture>
</h2>

It only guides you around Lucknow. Gemini can misread you, which is why the answers stay on screen to correct before you build the plan. Fares, metro hours and road distances are approximate. The 3D flyover joins stops to show their order, so it is not the road. Flights come from route records, so check times with the airline. The spoken directions in languages other than English and Hindi haven't been checked by native speakers yet.

---

Designed and built by <a href="https://github.com/ArslanML-Dev">Arslan Khan</a>, with help from AI tools · <a href="LICENSE">License</a> · <a href="CONTRIBUTING.md">Contributing</a><br>
Rumi Darwaza photo: <a href="https://commons.wikimedia.org/wiki/File:Rumi_Darwaza_at_Night.JPG">Kthankbye, CC BY-SA 4.0</a>, sky replaced. All photos: <a href="https://yatra-ai-xi.vercel.app/credits">credits</a>.
