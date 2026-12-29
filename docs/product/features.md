# Features

One section per feature: what it does, where the code is, and how it is checked.

## Contents

- [Search](#search)
- [Emergency SOS](#emergency-sos)
- [Nearby essentials](#nearby-essentials)
- [Trip planner](#trip-planner)
- [Itinerary](#itinerary)
- [Map and 3D flyover](#map-and-3d-flyover)
- [Metro and getting around](#metro-and-getting-around)
- [Route map and navigation](#route-map-and-navigation)
- [Trains and flights](#trains-and-flights)
- [Places and audio guide](#places-and-audio-guide)
- [Hotels, kids and accounts](#hotels-kids-and-accounts)
- [Layout, theme and privacy](#layout-theme-and-privacy)

## Search

Always in the header, and a tab in the phone's bottom bar. Finds features, curated places, metro stations and nearby-essential categories. Tolerates typos ("imambra", "hospitl"), understands Hindi keywords ("अस्पताल", "खाना") and takes voice input in English or Hindi. Press `/` or `Ctrl+K` on a laptop. Recent searches stay on the device.

- Code: `features/search/`
- Page: `/search?q=`
- Tests: `tests/fuzzy-match.test.ts`

## Emergency SOS

One tap texts every trusted contact from the Android app: a three-second countdown, then an SMS with the location, no internet needed (`SosActivity`, a home-screen widget and an app shortcut; contacts are handed over once through `yatranama://sos-setup`). A website may not send a text, so there the same button opens the message app with everyone and the location filled in. It never contacts 112 by itself.

A big Call 112 button, location sharing (once or live while the screen is open) by SMS to trusted contacts, WhatsApp or the share sheet, up to five trusted contacts, and every India-wide helpline. This is the only part of the app that works offline: the page is precached and its data lives on the device.

- Code: `features/emergency/`
- Page: `/sos` (and `/offline`, served by the service worker)
- Android: `android/app/src/main/java/app/yatraai/twa/Sos*.java`, tested on an emulator by `scripts/android-sos-test.sh`
- Tests: `tests/one-tap.test.ts`, `tests/emergency-storage.test.ts`, `tests/service-worker.test.ts`, `tests/input-validation.test.ts`

## Nearby essentials

Hospitals, medical stores, grocery, food, ATMs, toilets, police and malls around your location or your stay, on an OpenStreetMap map. Search results link straight to one category (`/essentials?category=food`).

- Code: `features/essentials/`, `lib/providers/overpass-essentials-provider.ts`
- Relay: `POST /api/overpass` (server-side, reaches every public Overpass mirror)
- Fallback API: [`GET /api/nearby-essentials`](../engineering/api.md#get-apinearby-essentials)

## Trip planner

Five taps: time available (2 hours to several days), start time, places and/or food, mood, diet (veg, non-veg, vegan, Jain), budget and group. Short outings are fitted to the clock by `plan-outing.ts`; 2+ days use the day engine. Choices are saved on the device with a Change button. Typing or speaking a sentence (English, Hindi, Hinglish) still works; Gemini plans when a key is set.

- Code: `features/planner/`, `features/itinerary/engine/`
- API: [`POST /api/ai/plan`](../engineering/api.md#post-apiaiplan)

## Itinerary

Trips of 1 to 15 days, each day with its own theme and no place twice. A day can be swapped for another. Day cards with time slots, travel legs, weather and AQI, budget, expense split, calendar export, chat edits and sharing.

- Code: `features/itinerary/`

### Walk with me

One day at a time while you are out: the next stop, how far it is, and its story read aloud when you reach it. A stop counts as reached within 100 m (up to 50 m more when GPS is rough), and only if it is the nearest stop of the day, so neighbours don't set each other off. "I'm here" does the same without GPS. The page has to stay open: browsers stop GPS when the screen is off.

- Code: `features/itinerary/trip/walk.ts`, `features/itinerary/components/WalkWithMe.tsx`
- Tests: `tests/walk-and-bookings.test.ts`

### Your bookings

In "Before you go". A pasted train, flight, bus or hotel message is read on the phone into a form to check and save. The message is not kept, and bookings stay in the browser: they are left out of the account sync on purpose.

- Code: `features/itinerary/trip/bookings.ts`, `features/itinerary/components/TripBookings.tsx`

## Markets on your way

Each day offers at most one market and one snack the visitor already passes, at an hour they are open. Nothing joins the trip until it is added. A market shows what to buy there, how to tell the real thing, a typical price with its source, a check for the price a shopkeeper asked, and what to watch out for. Prices are ranges from shopping guides, not official rates.

- Code: `features/itinerary/trip/on-your-way.ts`, `features/places/components/MarketGuide.tsx`
- Data: `lib/data/lucknow-finds.ts`
- Tests: `tests/markets.test.ts`

## Map and 3D flyover

A Leaflet map of every curated place, and a MapLibre 3D flyover of each day's route on OpenFreeMap tiles.

- Code: `features/map/`

## Metro and getting around

A guide card for all 21 Red Line stations (places within a walk, short rides, fares, directions), walking tours from the best stations, metro-versus-cab suggestions and typical fares.

- Code: `features/transport/metro/`

## Route map and navigation

From anywhere in India to anywhere in India: up to three road routes, walking and the metro, drawn together with their times. Live navigation speaks the turns in 16 languages, one instruction at a time and each to its end. A green board shows the next turn as a sign (a roundabout shows how far round and which exit), the same turn is painted on the road as a white arrow, and "Preview the route" drives it on screen. There is no live traffic or lane guidance. It starts from your location, and suggests places near you.

- Code: `features/transport/directions/`
- Page: `/directions`
- Tests: `tests/navigation.test.ts`, `tests/nav-voice.test.ts`, `tests/direction-suggestions.test.ts`, `tests/india-nav-voice.test.ts`

## Trains and flights

`/trains` finds trains between stations, lists every stop, and on board uses GPS to show the next stop and sound an alarm before yours. Live delays need `RAILRADAR_API_KEY`. `/flights` lists direct flights to and from Lucknow by city and airline, follows a plane's live position and says what to do after landing. The flight list comes from route records, so it is not a timetable.

Both pages answer "it's late or cancelled": what to do first, what you are owed and by when, and other ways to go. The rules are the railway's and DGCA's, kept in one file with the date they were checked.

- Code: `features/transport/trains/`, `features/transport/flights/`
- Late or cancelled: `features/transport/plan-b/`, `tests/real-problems.test.ts`
- Data: `scripts/build-travel-data.mjs`, `scripts/lucknow-flights.mjs`

## Places and audio guide

Place pages with history, best time, directions and a spoken story. Six of the busiest places suggest a quieter one, which can be swapped into the trip (`lib/data/quieter-places.ts`).

- Code: `features/places/`, `features/audio-guide/`

## Hotels, kids and accounts

Where to stay near your stops, days out with children, and an optional account that syncs trips and saved places between devices ([sign-in guide](../guides/app-and-sign-in.md)).

- Code: `features/hotels/`, `features/kids/`, `features/account/`

## Layout, theme and privacy

- Phone bottom bar: Home, Search, Map, Trips, SOS, with 64 px tall tap targets.
- Dark mode follows the device and can be switched in the header; the choice is remembered.
- A one-time privacy notice explains that nothing is tracked, and that data stays on the device unless you sign in; details at `/privacy`.
- A 404 page with search built in.
- Code: `components/layout/`, `app/not-found.tsx`, `app/privacy/`

---

[Architecture](../engineering/architecture.md) · [API](../engineering/api.md) · [Changelog](../../CHANGELOG.md)
