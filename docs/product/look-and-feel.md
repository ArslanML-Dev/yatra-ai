# Look and feel

Visual language: Lucknow itself. The homepage is Rumi Darwaza at dusk, and every other page belongs to one
of the city's **worlds** (`lib/theme/worlds.ts`): heritage is lakhauri brick and scalloped arches, food is a
dastarkhwan with copper thalis, shopping is dyed chikankari drying on a line, parks are neem leaves, the
riverfront is the old bridge over the Gomti at dusk, culture is a gallery wall, travel is Charbagh in fog,
kids are kites, hotels are lamplit haveli windows, nearby is a bazaar lane, trips are white chikankari, and
SOS is plain red.

**How it works.** `WorldHead` puts `data-world` on the page once. `app/worlds.css` turns that world's hue into
every colour on the page, light and dark, at fixed lightness steps so contrast never depends on the hue.
`WorldScene` draws the top. Cards take their shape from the place's category (`data-tint`). The trade-off:
one `:has()` rule recolours the whole page with no JavaScript, and browsers older than 2023 show the default
indigo and muslin instead.

**Type** is Marcellus with Tiro Devanagari for titles, and Anek (Ek Type) for everything else. Photos are
real and show the exact place; the scenes are drawn, and never pass for a photo.

**The signature.** A line of running stitch whose last thread is left loose, under page titles and in the footer. The logo is the plain words "Yatra AI".

**Movement** lives in `components/motion/SiteMotion.tsx` (GSAP ScrollTrigger, Lenis for mouse wheels).
One moment per page: on the homepage the lettering sinks behind the gate, on a trip a train follows the
day's route. A category's photo on Explore grows into the top of its page (React ViewTransition). It loads after the page is usable, moves only transforms and opacity, and is not loaded for `prefers-reduced-motion`.

**Passages** are how one page becomes the next: `lib/nav/passages.ts` says which page gets which, `app/passages.css` draws
them, `components/motion/Passage.tsx` is the layer that crosses the screen. Explore opens through the arch of Rumi Darwaza,
heritage in light through a jali, food out of steam, shopping behind a seam, parks from under neem branches, trips behind a
jharokha's shutters. The first time on a visit, two photos of that
side of the city are cut in before it, quick as a reel (`CUTS` in the same file, pictures in `public/reel`). With them it
takes a little over a second, without them less. SOS has none, and neither does reduced motion.
The browser's own Back button skips them.

**The opening.** Once a day the homepage starts with three seconds of Lucknow cut like a reel
(`features/home/components/OpeningReel.tsx`, `app/reel.css`): the city plays inside its own Urdu name, the name opens into
full pictures, and the last cut lands on the gate the page starts with. A tap, a key or a scroll ends it, SOS stays on top of
it, and it gives way if the photos are slow, data saver is on or motion is reduced.

**Pace.** The site moves the way a slow song is sung, without playing or naming one: things glide on a bent path,
a page starts unhurried and quickens further down, and every fifth beat is left empty. No text is
set on a curve: the owner asked for that to go. One line per section stands at the top of its page (`lib/data/lucknow-verses.ts`);
pages opened in a hurry (SOS, travel, nearby) have none.

**Culture** sits after the useful part of the page it belongs to, each fact with its source (`lib/data/lucknow-culture.ts`).

**Photos** of places and dishes are stored in `public/places` and `public/dishes`: Wikimedia refuses pages that load many
originals at once. `tests/photos.test.ts` keeps it that way.

**Palettes by hand.** The planner and the food page have their own colours, written out for light and for dark in
`app/lucknow.css` instead of worked out from one hue: pista paper, betel green and paan red by day, the plum of dusk and
lamplight by night; saffron milk and sheermal by day, iron black and live coal by night. The planner's sky and the food
page's opening list follow the hour in Lucknow. Other pages still use `app/worlds.css`.

**Nothing is picked for the visitor.** Nearby opens with no kind of place chosen, then lists ten at a time, numbered to match
the pins. Words a first-time visitor to India may not know are explained where they appear.

## Screens

**Homepage** (`/`) — Rumi Darwaza at dusk with the city's name in Urdu behind it, and one box
to type or say a trip. Below: quick links to food, directions, trains and help, eight places from
the time of the Nawabs, how a plan is stitched together, six kinds of day, and what to eat.

**Explore hub** (`/explore`) — All seven categories as cards, each with a one-line
description, linking to its listing page. Prevents the "wall of places" problem the
directive explicitly warns against.

**Category listing** (`/explore/[category]`) — A grid of `PlaceCard`s for one category,
with an empty state for categories still being curated.

**Place detail** (`/place/[id]`) — Image, category + verification badges, why-visit,
history, "known for" (hedged claims only), time required, best time, address, a
"Get directions" external link, source link, and a nearby-places list. One consistent
shape reused everywhere a place is shown in depth.

**Map** (`/map`) — Full Leaflet map (OpenStreetMap tiles, no API key) with category
toggle buttons filtering markers client-side. Dynamically imported to avoid SSR issues.

**Planner** (`/plan`) — A free-text box parsed by the rule-based NLU, an always-visible
structured fallback form (day stepper, group, interests, pace, budget), and a live
"here's what we understood" chip summary so either input path stays editable before
generating.

**Itinerary** (`/plan/itinerary`) — Preferences are carried via URL query params (a
stateless, deep-linkable design). Renders one card per day with morning/afternoon/
evening/night slots, an honest disclaimer, and links back to adjust preferences or view
the plan on the map.

**Transport** (`/transport`) — Airport/station cards plus static, area-specific mobility
guidance (old-city walking vs. modern-area cabs) — deliberately not live traffic data.

**Route map** (`/directions`) — Two fields and a map. Every way to go is drawn at once: the chosen one in
coach blue (metro red, walking dotted), the rest grey, each with its time in a small bubble. Best first in
the list below, with the reason in one line. Times are labelled as estimates. While navigating, only the
next turn and the map stay on a phone's screen.

## Responsive & accessibility

Mobile-first grid utilities throughout (`grid-cols-1` base, `sm:`/`lg:` overrides); a
collapsible mobile nav menu; semantic landmarks (`header`/`main`/`footer`); visible
focus rings; `aria-pressed`/`role="group"` on toggle-button clusters; alt text and
source attribution on every image; a contrast-checked accent color for text-on-white
usage; global and per-route loading/error/not-found states.
