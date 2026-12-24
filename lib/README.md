# lib/

Logic shared by several features. Nothing here renders UI. Feature-specific logic lives beside its feature in `features/` (see [docs/engineering/architecture.md](../docs/engineering/architecture.md)).

| Folder | What it does |
|---|---|
| `ai/` | Gemini client, prompts, limits and request guards. Server only. |
| `providers/` | Interfaces for places, AI, maps and nearby essentials, plus the implementations in use. Start with `provider-registry.ts`. |
| `data/` | Curated Lucknow places, one file per category, and metro stations. |
| `security/` | The guard in front of every API route, and validation for typed input. |
| `geo/` | Haversine distance, bearing, nearest places, directions and flyover arcs. |
| `weather/` | Open-Meteo weather and air quality. |
| `i18n/` | Language detection for Hindi, Hinglish and English. |
| `hooks/` | Browser hooks: geolocation, speech recognition, live navigation. |
| `utils/` | Formatting, class names, slugs and the `localStorage` store helper. |
| `brand/` | Icon drawing shared by the app icons. |
