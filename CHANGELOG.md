# Changelog

All notable changes to Yatra AI. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## Contents

- [0.2.0 - 2026-12-18](#020---2026-12-18)
- [0.1.0 - 2026-12-17](#010---2026-12-17)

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
