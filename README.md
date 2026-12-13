<p align="center">
  <img src="docs/assets/banner.png" alt="Yatra AI: one sentence in, a day-wise Lucknow plan out, with each day kept to one part of the city">
</p>

<p align="center">
  <a href="https://yatra-ai-five.vercel.app"><b>Open the live app →</b></a>
  &nbsp;·&nbsp; Built solo for Smart India Hackathon 2026
  &nbsp;·&nbsp; Next.js 16 · TypeScript · Leaflet
</p>

---

I live in Lucknow. Planning a trip to a city you don't know means hours of tabs and blogs before you even know which places are near each other. With Yatra AI you write one sentence, the way you'd text a friend, and it plans the trip so that each day stays in one part of the city.

> *"3 days in Lucknow with family, we love heritage and street food, relaxed pace"*

<table>
<tr>
<td width="58%"><img src="docs/assets/plan-parse.png" alt="The planner reading the sentence back as: 3 days, family, heritage, food, relaxed pace"></td>
<td width="42%"><img src="docs/assets/itinerary.png" alt="The generated plan after asking it to 'remove shopping and make day 2 more relaxed'"></td>
</tr>
<tr>
<td><sub>It reads the sentence back before planning anything, so you can fix what it got wrong.</sub></td>
<td><sub>Then you keep talking to it: <i>"make day 2 more relaxed"</i>.</sub></td>
</tr>
</table>

## There is no LLM in the planning path

Understanding your sentence and building the plan are both plain TypeScript rules that run in your browser. So the same sentence always gives the same plan, and every decision has a line of code I can point at. At SIH a judge asked me to open the code and show exactly that, so here is the map.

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

1. **A place you lock never gets dropped.** If its area doesn't fit the trip, it moves to the nearest day instead. See `guaranteeLockedPlacement` in [`generate-itinerary.ts`](lib/itinerary/generate-itinerary.ts).
2. **It doesn't guess on anything destructive.** "Remove it" only works if exactly one place was mentioned recently. Otherwise it asks. See [`resolve-reference.ts`](lib/agent/resolve-reference.ts).
3. **No made-up facts.** Each of the 26 Lucknow places has a source, a link and a verification status. Where I couldn't verify something, the app says "reportedly" instead of stating it. See [`DATA_SOURCES_AND_TRUST.md`](docs/DATA_SOURCES_AND_TRUST.md).

## Things you can say to it

| You say | What it picks up | Where that happens |
|---|---|---|
| "a long weekend", "4 nights", "two weeks" | trip length (4 nights → 5 days) | [`parse-preferences.ts`](lib/nlu/parse-preferences.ts) |
| "with my parents", "honeymoon", "work trip" | family / couple / business | [`patterns.ts`](lib/nlu/patterns.ts) |
| "kebabs", "imambara", "chikankari" | food / heritage / shopping | [`patterns.ts`](lib/nlu/patterns.ts) |
| "remove shopping", "keep Tunday Kababi" | edit and lock | [`parse-edit-command.ts`](lib/nlu/parse-edit-command.ts) |
| "make day 2 more relaxed", "cheaper" | pace and budget changes | [`edit-command-patterns.ts`](lib/nlu/edit-command-patterns.ts) |
| "what's next", "how far", "take me to…" | live navigation | [`intent-router.ts`](lib/agent/intent-router.ts) |
| "veg only", "not spicy", "minimal walking" | food and walking preferences | [`agent-intent-patterns.ts`](lib/agent/agent-intent-patterns.ts) |

You can also speak instead of typing (Web Speech API, [`use-speech-recognition.ts`](lib/hooks/use-speech-recognition.ts)).

## If you want to read the code

Start with [`lib/README.md`](lib/README.md). In short:

```
lib/
  nlu/          sentence → preferences, sentence → edit command   ← start here
  agent/        decides what a chat message is asking for
  itinerary/    scoring, 4 km clustering, time slots, the plan     ← the engine
  trip/         trip state, budget estimate, sharing, saving
  geo/          haversine distance, bearing, nearest places
  data/         26 curated Lucknow places, each with a source
  providers/    swappable sources for places, AI, maps, nearby essentials
app/            pages: plan · explore · map · place/[id] · saved · essentials · transport
components/     UI, one folder per feature
docs/           PRD, design, data sourcing, adding a second city
```

The only server code is [`app/api/nearby-essentials/route.ts`](app/api/nearby-essentials/route.ts), which finds hospitals, ATMs and pharmacies near you. Everything else runs in the browser, so hosting costs nothing.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck && npm run lint
```

No API keys needed. `LOCATIONIQ_API_KEY` in `.env.local` is optional and only adds a second source for nearby essentials.

## Why the problem is real

- Travellers spend **303 minutes** with travel content in the 45 days before booking. ([Expedia Group, 2023](https://www.expedia.com/newsroom/eg-path-to-purchase-research))
- **22% of U.S. adults** call building the itinerary one of the most frustrating parts of planning a trip. ([Priceline / The Harris Poll](https://press.priceline.com/new-priceline-research-finds-average-traveler-spends-two-full-work-days-to-plan-and-book-trips/))

## What's honest to say about it

It only knows Lucknow, and only 26 places. The NLU is keyword rules, so a sentence phrased in a way I didn't anticipate falls back to defaults, which you can fix on the form before generating. Adding a city is mostly data work: [`docs/adding-a-city.md`](docs/adding-a-city.md).

---

<sub>Designed and built by <a href="https://github.com/ArslanML-Dev">Arslan Khan</a>. See <a href="LICENSE">LICENSE</a>.</sub>
