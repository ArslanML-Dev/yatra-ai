# Changelog

All notable changes to Yatra AI. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## Contents

- [0.4.0 - 2026-12-18](#040---2026-12-18)
- [0.3.0 - 2026-12-18](#030---2026-12-18)
- [0.2.0 - 2026-12-18](#020---2026-12-18)
- [0.1.0 - 2026-12-17](#010---2026-12-17)

## [0.8.0] - 2026-12-19

### Added
- Quick sign-in sheet: one-tap Google, email behind a button, opened from the account icon and a "Save this trip" prompt. Preferences stay one tap away.
- "Where to next" links on every feature page so users find hotels, plans, fares, Nearby and SOS without hunting.
- India + city theme layer: tricolour band, Lucknow arch motif, jaali texture and city greeting, set per city in `lib/theme/city-themes.ts`.
- Footer "Privacy choices" link reopens the consent banner.

### Changed
- Consent banner shows again for everyone (new storage key) and uses neutral ids so ad blockers don't hide it.

## [0.7.0] - 2026-12-18

### Added
- Yatra's own directions page (`/directions`): road or walking route on our map, travel time, fair fares and turn-by-turn steps. Every "Directions" link and the SOS location link now open it instead of Google Maps.
- Trip at a glance board on the trip plan: dates, hotel, arrival, emergency contacts and the nearest hospital, pharmacy, ATM and police, plus jump links to each part of the plan.
- Signed Android APK served at `/downloads/yatra-ai.apk` (Android 7+).
- Monthly OpenStreetMap snapshot of Lucknow (`public/data/lucknow-osm.json`, workflow `osm-snapshot.yml`).

### Changed
- Nearby and Hotels answer instantly from the snapshot; the live Overpass query is only a fallback.
- Explore intro is a fast-cut reel: 14 shots, a different cut each time and a flash on every cut.
- Faster pages: category and place pages are prebuilt, photos load straight from Wikimedia's CDN at the right size, page fade shortened.

## [0.6.0] - 2026-12-18

### Added
- Installable app everywhere: richer manifest with shortcuts, "Get the app" button and page, share button.
- Android app (Trusted Web Activity) with a CI workflow that builds a signed APK and Play-ready AAB.
- Sign in with Google or email (Supabase Auth), next to username accounts.

### Changed
- New title: "Your personalised AI travelling agent".
- SOS alerts: Telegram removed; WhatsApp, SMS and email remain.

## [0.5.0] - 2026-12-18

### Added
- SOS rebuilt: situation picker, one-tap alert to saved contacts with a live-tracking link, prefilled WhatsApp per contact, SMS fallback, silent text to 112, and a call button for only the right service.
- Automatic email alerts when configured (`RESEND_API_KEY`, `SOS_EMAIL_FROM`); paid WhatsApp Cloud API and Twilio slots.
- Live tracking page for contacts (`/track/[id]`).
- Accounts: sign up or log in from the header; trip, saved places, contacts and preferences follow you to any device.
- Hotels page: choose by area or by the sights you want, typical prices, live-price links, and plans that start from your hotel.
- Getting Around: every way into Lucknow, transport guide, fair-fare checker and anti-scam tips.
- Explore: cinematic city intro and a proper city introduction.
- Install card and SOS home-screen shortcut.

### Changed
- Map moved to MapLibre vector maps with light and dark styles and category badges.
- Nearby: 5 km search for malls, shops, grocery, medical stores, hospitals and gyms; SOS banner removed.
- Footer copy rewritten.

## [0.4.0] - 2026-12-18

### Added
- Studio narrator voice for the audio guide and flyover (`/api/ai/tts`, Gemini text-to-speech); falls back to the clearest neural voice the browser has.
- Preferences save automatically to Postgres (Supabase, `supabase/migrations/`) through `/api/preferences`, keyed by a random device id; no Save button.
- Standard cookie consent banner (Accept all / Necessary only).
- Page fade-in, scroll-in sections, card hover lift and press feedback, all off for reduced motion.

### Changed
- Larger 18px base text and roomier spacing across the site.
- Hand-picked category cover photos; photos for Marine Drive, Lucknow Zoo, Sahara Ganj Mall and Lohia Park.
- Product footer; explanatory disclaimers removed from pages.

## [0.3.0] - 2026-12-18

### Added
- New planner at `/plan`: pick time available (2 hours, 3 hours, half day, full day, 2+ days), start time, places and/or food, mood, diet (veg, non-veg, vegan, Jain), budget and group. Choices are saved on the device and shown as a one-tap summary with a Change button.
- Time-boxed outing engine (`features/itinerary/engine/plan-outing.ts`): fits stops to the clock, adds a meal, respects opening times, diet and budget.
- Station guide for all 21 Red Line stations on `/metro`: places within a walk, short rides, fares from the airport and Charbagh, directions.
- Ten new places: Imambara Shah Najaf, Sikandar Bagh, Dilkusha Kothi, Jama Masjid, La Martinière, State Museum, Lucknow Zoo, Lohia Park, Marine Drive, Sahara Ganj Mall and Phoenix United Mall.
- Mood grid on the home page with "Plan this" links (`/plan?mood=parks`).
- `/api/overpass` relay so Nearby Essentials can reach every public Overpass mirror.

### Changed
- The "Modern Lucknow" category is now "Culture & Leisure" (`culture`); malls moved to Shopping. `/explore/modern` redirects to `/explore/culture`.
- Place photos use 960 px Wikimedia thumbnails loaded directly, with the original file and a designed gradient as fallbacks.
- The AI guide voice uses one shared speech engine that unlocks on tap and no longer goes silent mid-flight.

### Removed
- The old preferences form and the "Two sides of Lucknow" section.

## [0.2.0] - 2026-12-18

### Added
- Site-wide search in the header and at `/search`: typo-tolerant, Hindi keywords, English and Hindi voice input, `/` and `Ctrl+K` shortcuts, recent searches.
- Emergency SOS page at `/sos`: Call 112, one-off or live location sharing by SMS, WhatsApp or the share sheet, up to five trusted contacts, all India-wide helplines.
- Food as a nearby-essentials category, and deep links such as `/essentials?category=hospital`.
- Bottom navigation on phones (Home, Search, Map, Trips, SOS) with 64 px tap targets.
- Dark mode that follows the device, with a header toggle.
- One-time privacy notice and a `/privacy` page.
- 404 page with search built in.
- Input validation for search queries, contact names and Indian mobile numbers.
- Docs: Architecture, Features, API, Contributing and this changelog.

### Changed
- Code grouped by feature under `features/` (moved with `git mv`, history kept).
- Typography: Playfair Display headings and Manrope body text, with Yatra One and Mukta kept for Devanagari.
- Offline support is now for emergencies only: the service worker precaches `/sos` and `/offline`, and every other page opened offline shows the SOS tools.

### Removed
- Verification badges and "View source" links on place cards and pages.
- The unused handwriting preview page, its font and the `opentype.js` dependency.

## [0.1.0] - 2026-12-17

First public build: day-wise planner with Gemini and a rule-engine fallback, curated Lucknow places, map, 3D flyover, metro tours, nearby essentials, budget and expense split, calendar export and sharing.

[0.2.0]: https://github.com/ArslanML-Dev/yatra-ai/compare/50b3b8d...master
[0.1.0]: https://github.com/ArslanML-Dev/yatra-ai/tree/50b3b8d
