@AGENTS.md

## Development Environment
- OS: Windows 10.0.26200
- Shell: Git Bash
- Path format: Windows (use forward slashes in Git Bash)
- File system: Case-insensitive
- Line endings: CRLF (configure Git autocrlf)

## Git commits
- Never add a `Co-Authored-By: Claude ...` trailer (or any AI co-author
  trailer) to commit messages in this repo. This repo's authorship is
  attributed solely to ArslanML-Dev — see LICENSE and the README
  authorship banner. Commit messages should contain only the actual
  change description.

## Project
AI-assisted trip planner (Lucknow pilot), live at https://yatra-ai-five.vercel.app. Runs almost fully client-side.

## Stack
Next.js 16.3 (App Router), React 19, TypeScript, Tailwind CSS v4, Leaflet + react-leaflet (OpenStreetMap), MapLibre GL with OpenFreeMap tiles (3D flyover), framer-motion, Web Speech API. Deployed on Vercel.

## Key directories
- `app/`: routes (`plan`, `explore`, `map`, `place`, `saved`, `essentials`, `transport`); `app/api/nearby-essentials` is the only server route (Overpass, LocationIQ fallback).
- `lib/itinerary/`: scoring, clustering and time-slot engine. `lib/nlu/`, `lib/conversation/`, `lib/agent/`: parsing the user's request.
- `app/metro`: metro tours; `components/map/GodsEyeMap.tsx`: the 3D flyover.
- `lib/data/`: city data. `lib/providers/`: external data sources. `types/`: shared types. `components/`: UI by feature.
- `docs/`: design docs; `docs/adding-a-city.md` for new cities.

## Commands
```bash
npm install
npm run dev         # http://localhost:3000
npm run lint
npm run typecheck
npm run build
```
There is no test suite. Run `npm run typecheck` and `npm run lint` before saying a change works, and `npm run build` for anything touching routes or config.

## Rules
- Make minimal, focused diffs. Don't reformat or refactor untouched code.
- Don't add dependencies without asking.
- Never read or commit `.env.local`; `LOCATIONIQ_API_KEY` is optional.
