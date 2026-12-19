# Adding a new city

The app is Lucknow-only today, but the data and provider layers already have a
seam for more cities — `destinationId` flows through both. This is the path
to add one.

1. **Register the destination** — add an entry to `destinations` in
   [`lib/data/destinations.ts`](../lib/data/destinations.ts) (id, name,
   state, center coordinates, hero images, overview, themes).
2. **Add place data** — create `lib/data/places.<city>.<category>.ts` files
   (mirroring `places.lucknow.heritage.ts` etc.) and fold them into
   `allLucknowPlaces`-equivalent aggregation in
   [`lib/data/index.ts`](../lib/data/index.ts); extend
   `getPlacesForDestination()` to branch on the new id.
3. **Wire the provider registry** — `getPlaceProvider(destinationId)` in
   [`lib/providers/provider-registry.ts`](../lib/providers/provider-registry.ts)
   currently always returns `lucknowCuratedProvider` regardless of id; this is
   the branch point for a second city's provider.
4. **Map center** — no action needed: `LeafletMapProvider.getDefaultCenter()`
   already reads the center from `getDestination(destinationId)`.
5. **Routes** — the app's routes (`/explore`, `/map`, `/plan`, `/place/[id]`)
   are not yet city-scoped in the URL; adding a second city today means
   deciding how routing should change (e.g. a `[city]` segment) as a
   deliberate, separate change, not a side effect of adding data.

See [`docs/DATA_SOURCES_AND_TRUST.md`](DATA_SOURCES_AND_TRUST.md) for how
place data is sourced and verified.

## Theme

Each city has a look on top of the shared India layer. Add an entry to
`CITY_THEMES` in `lib/theme/city-themes.ts` (name, Hindi name, greeting,
motif) and a `[data-city="<id>"]` block in `app/globals.css` with
`--city-accent`, `--city-accent-2` and `--city-motif-shape` (an SVG mask
tile of a local landmark).
