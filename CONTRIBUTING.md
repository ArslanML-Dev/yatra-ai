# Contributing

## Contents

- [Set up](#set-up)
- [Before you open a pull request](#before-you-open-a-pull-request)
- [Where code goes](#where-code-goes)
- [Naming](#naming)
- [Commits](#commits)
- [Adding a city](#adding-a-city)

## Set up

```bash
npm install
npm run dev          # http://localhost:3000
```

No keys are needed. `GEMINI_API_KEY` in `.env.local` turns on the Gemini features; `LOCATIONIQ_API_KEY` adds a fallback for nearby essentials. Never commit `.env.local`.

## Before you open a pull request

```bash
npm run typecheck
npm run lint
npm test
npm run build        # for anything touching routes or config
```

CI runs the same four steps on every push ([workflow](.github/workflows/ci.yml)).

## Where code goes

- A page or route handler goes in `app/`. Keep it thin: it imports from `features/`.
- Code used by one feature goes in `features/<feature>/` (components at the top or in `components/`, logic beside them).
- Code used by several features goes in `components/` (UI) or `lib/` (logic).
- Shared types go in `types/`.
- Tests go in `tests/<topic>.test.ts` and use `node:test`.

See [docs/engineering/architecture.md](docs/engineering/architecture.md) for the full map.

## Naming

- Files: `PascalCase.tsx` for components, `kebab-case.ts` for logic.
- Name things for what they do (`normalizeIndianMobile`, `searchSite`), not how clever they are.
- Comments explain why, not what.
- New UI uses the existing tokens in `app/globals.css` (ivory, navy, saffron, sandstone) so dark mode keeps working.

## Commits

[Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`. One logical change per commit.

## Adding a city

Follow [docs/guides/adding-a-city.md](docs/guides/adding-a-city.md).
