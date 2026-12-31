# Changelog

All notable changes to Yatranama, called Yatra AI until 0.26. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## Contents

- [0.33.0 - 2026-12-31](#0330---2026-12-31)
- [0.32.0 - 2026-12-31](#0320---2026-12-31)
- [0.31.0 - 2026-12-29](#0310---2026-12-29)
- [0.30.0 - 2026-12-29](#0300---2026-12-29)
- [0.29.0 - 2026-12-29](#0290---2026-12-29)
- [0.28.0 - 2026-12-29](#0280---2026-12-29)
- [0.27.0 - 2026-12-28](#0270---2026-12-28)
- [0.26.0 - 2026-12-28](#0260---2026-12-28)
- [0.25.0 - 2026-12-28](#0250---2026-12-28)
- [0.24.0 - 2026-12-28](#0240---2026-12-28)
- [0.23.0 - 2026-12-28](#0230---2026-12-28)
- [0.22.0 - 2026-12-28](#0220---2026-12-28)
- [0.21.0 - 2026-12-27](#0210---2026-12-27)
- [0.20.0 - 2026-12-27](#0200---2026-12-27)
- [0.19.0 - 2026-12-27](#0190---2026-12-27)
- [0.18.0 - 2026-12-27](#0180---2026-12-27)
- [0.17.0 - 2026-12-27](#0170---2026-12-27)
- [0.16.0 - 2026-12-25](#0160---2026-12-25)
- [0.15.1 - 2026-12-24](#0151---2026-12-24)
- [0.15.0 - 2026-12-24](#0150---2026-12-24)
- [0.14.0 - 2026-12-24](#0140---2026-12-24)
- [0.13.0 - 2026-12-24](#0130---2026-12-24)
- [0.12.1 - 2026-12-24](#0121---2026-12-24)
- [0.12.0 - 2026-12-24](#0120---2026-12-24)
- [0.11.0 - 2026-12-23](#0110---2026-12-23)
- [0.10.1 - 2026-12-23](#0101---2026-12-23)
- [0.10.0 - 2026-12-23](#0100---2026-12-23)
- [0.9.0 - 2026-12-23](#090---2026-12-23)
- [0.8.0 - 2026-12-19](#080---2026-12-19)
- [0.7.0 - 2026-12-18](#070---2026-12-18)
- [0.6.0 - 2026-12-18](#060---2026-12-18)
- [0.5.0 - 2026-12-18](#050---2026-12-18)
- [0.4.0 - 2026-12-18](#040---2026-12-18)
- [0.3.0 - 2026-12-18](#030---2026-12-18)
- [0.2.0 - 2026-12-18](#020---2026-12-18)
- [0.1.0 - 2026-12-17](#010---2026-12-17)

## [0.33.0] - 2026-12-31

### Added
- Ask about a trip to any Indian city in plain words on `/ask`.
- A festival calendar and 50 old places in Lucknow to visit first.
- Pages for local businesses to join, with a poster and a UPI code. They open when the database update is applied.
- Trips to share with friends: votes, a cost split and a PDF. These also need the database update.
- Walk mode with the next stop, the map kept offline and an SOS text message.
- Trips on WhatsApp, ready to switch on.
- A story every Monday, an About page with uptime, and one daily job.
- A dashboard for the owner at `/dashboard`, in place of `/admin`.

## [0.32.0] - 2026-12-31

### Added
- Opening hours and closed days on place pages, cards and trip stops, with the source and the day it was read, and whether the place is open now. Places nobody could confirm say "Timings not confirmed".
- "Were these timings right?" on every place, and "Would this plan work for you?" under every trip. No sign-in, and no name is saved.
- 365 planning requests with their expected answers, and a page of results that lists the failures.
- Tests that every generated plan can be walked, and a script that checks every place against real roads.
- A page on what navigation and SOS can't do without a signal.

### Changed
- Plans only send you to a place while it is open, for places whose hours are known. A place you ask for by name takes the hour of one you didn't.

### Fixed
- Requests with "5,000 rupees", "1 lakh", "2 दिन", "do din", "vegetarian" or "no malls" are read correctly when the AI is busy.
- Asking for the Chhota Imambara no longer adds the Bara Imambara too.
- Bara Imambara's hours, and the map pins of Rumi Darwaza, Lohia Park and Hanumant Dham.
- Dewa Sharif is 40 km away by road, not 26.

## [0.31.0] - 2026-12-29

### Added
- Odia, the 17th language, for voices, navigation and site text. Its directions were written by AI and are marked as not yet checked by a speaker. There is no recorded voice for it.

### Changed
- The site's own text is translated once per language and kept for everyone, instead of once per visitor. Text a visitor typed is translated separately and is not shared.

## [0.30.0] - 2026-12-29

### Added
- A map beside the day plan on laptops. It shows the day you are reading with the plan's own stop numbers, marks the stop you point at, and a pin takes you back to its stop. On phones, "See day 1 on the map" opens it full screen.

### Changed
- Bigger photos for every stop in the day plan, with Directions and visit info on one line.
- "What kind of day?" on the home page shows six large photos instead of small ones.

### Fixed
- Pins on every map open when pressed. They used to jump away under the finger or mouse.

## [0.29.0] - 2026-12-29

### Added
- Walk with me: start a day when you go out, and the trip shows the next stop, how far it is, and reads its story aloud when you reach it. "I'm here" works without GPS, and sound can be turned off for a shrine.
- Your bookings: paste the message from a train, flight, bus or hotel booking and the phone picks out the number, PNR, date, time and seat for you to check. A train opens its live status. Bookings never leave the browser.
- Stops you have seen or skipped are marked in the day plan.

## [0.28.0] - 2026-12-29

### Added
- One-tap SOS in the Android app: after a three-second countdown it texts your people your location by itself, without internet. There is a home-screen button too. It needs a new download from Get the app.
- The website's SOS page starts with one big button that writes the text to everyone with your location. A website can't press Send, and the page says so.
- Choose or change your hotel inside the trip budget: every hotel by class, nearest to your stops, with an estimated price and a link to the day's price and reviews. Type in the real price and the budget uses it.
- 220 more Lucknow hotels from Overture Maps, the five-star ones among them.
- Links to a place's reviews on Google Maps and Tripadvisor, and a Swiggy search for places to eat.

### Changed
- Uber opens with pickup and drop filled in on computers too. Rapido takes no trip from other apps, so its button copies the drop to paste.
- Place pages show the whole photo at its own shape, and the cards cut less.
- Places without a free photo show the street map around them. Two got a photo, and Baati Chokha a photo of its dish.
- The map data is read again every Monday, and hotels and nearby places say when it was last updated.

## [0.27.0] - 2026-12-28

### Changed
- Yatra AI is now Yatranama. A "nama" is a chronicle, as in Akbarnama, so the name means the chronicle of a journey. The link, saved trips and accounts stay as they were.
- A logo: the pillar between two cusped arches makes a Y and holds up a gold dome. It is in the header, the browser tab, share pictures and the app icon.
- The spoken greeting says "Welcome to Yatranama" in every recorded language, and the English voices now pronounce "Namaste" properly.

## [0.26.0] - 2026-12-28

More of Lucknow's food and makers, and a calmer Explore.

### Added
- 41 dishes, makhan malai among them, each with its own page: what it is, how to order it, when to go and where to eat it. They used to open Google Maps.
- 26 more places, such as 1090 Chauraha, Mubeen's, Satkhanda, Kudiya Ghat and Avadh Shilpgram, with stories in Hindi and English.
- A city-wide list of 1,055 places to eat and 92 craft shops from Overture Maps, with filters, a search box and nearest first. Yatra has not visited them, and the page says so.
- Every place says where its details come from, when they were last checked, and that nobody from Yatra has been there yet.

### Changed
- Explore, food and shopping share one centred layout, with pictures in scalloped arches edged in gold thread.
- Search finds dishes, and a small typing mistake no longer hides the right one.
- Shopping lists the old bazaars and Avadh Shilpgram before the malls.
- Dishes and city lists are stored per city, ready for the next one.

## [0.25.0] - 2026-12-28

### Added
- Navigation shows the next turn on a green highway board: arrows for turns, forks and U-turns, and roundabouts drawn with the way round and the exit number. A turn right after it is shown too.
- The same turn is painted on the road as a white arrow, and the road behind you turns grey.
- Arrival time, your speed (when the phone measures it), the list of all turns, and the whole route at a tap.

### Changed
- The preview drives at a real pace near turns, with a button to skip to the next one. The map looks further ahead and zooms in for each turn.
- "Now" is said about seven seconds before a turn, so earlier on a fast road.
- Streets and their names can be read on the dark map.

### Fixed
- The voice no longer breaks off: each instruction used to stop the one before it, and now waits for it.
- A roundabout's instruction stays up until you leave it.
- After End, the page comes back to the map.

## [0.24.0] - 2026-12-28

### Added
- Traveller picks (`/picks`): signed-in travellers add a food place, shop, stay or sight with a photo, a few words and a pin. The owner approves each one on `/admin`, then others like and review it. At 5 likes and 3 good reviews it joins the food, shopping, sights or hotels page, marked as added by travellers.
- One like and one review per account, never for your own pick. Likes count towards the listings only from accounts with Google or a confirmed email, at least a day old.
- Reports: three hide an entry until the owner has looked.
- Hidden photo details, such as the location, are removed on the phone. The database refuses photos that still have them, and words with links or phone numbers.
- Hearts count: when you are signed in, saving a place also adds one to its public count. From five up a place says "Loved by 12", and the most loved come first in each category.
- Signing in from a page now brings you back to that page.

## [0.23.0] - 2026-12-28

### Changed
- The homepage opens with Rumi Darwaza's own lamps coming on, in place of the three-second photo reel. Nothing to skip, nothing extra to download.
- Switching tabs: two tabs of one section turn in 0.4 s towards the side the tab is on, behind a gold-stitched hem. Moving between sections keeps its own passage, without the quick photo cuts before it.
- Plan, Nearby, Map and Route map are built ahead of time, so their tabs open on the page instead of a grey outline.
- Trains, Flights and Rides look through scalloped arches at Charbagh, the airport and Hazratganj. A finished trip shows its own stops in the arches.
- Explore's pictures are held for six seconds and melt into each other. They can be paused.
- Pages without a colour of their own are warm muslin instead of cool grey.
- A trip's own tabs slide, and Directions is a small button beside each stop.

### Removed
- The list of every page on the homepage. The same links are in the tabs and the footer.

## [0.22.0] - 2026-12-28

Ready for more visitors.

### Changed
- Pages are 1.2 to 1.5 MB lighter on a phone: the Hindi font lost an unused width axis (726 KB to 258 KB), the cloth pictures have phone sizes, and the Explore photos come from this site instead of Wikimedia.
- Trip stops use the full width of a phone, so the reason to go is no longer cut off.
- The privacy notice is smaller, section tabs scroll to the open page and fade instead of cutting a word, and map buttons are 44 px on touch screens.
- The homepage says what Yatra gives you, and that nobody pays to be listed.
- Terms: a clear "Copying Yatra AI" section.

### Fixed
- When a free service is busy, messages say so instead of blaming the visitor's connection.
- Loading saved preferences no longer uses up the AI allowance of people who share one internet address.
- A tab left open during a release reloads itself once instead of showing an error.
- iPhones no longer zoom the page when a small text field is tapped.
- The Gomti Riverfront photo is now credited.
- Rides and fares no longer shows photos picked by Wikipedia; one of them was from Manila, not Lucknow.

## [0.21.0] - 2026-12-27

### Added
- Forgot password, for accounts made with an email: a link that works once sets a new password and signs out your other devices.
- Keyboard users can skip the menu and go straight to the page.

## [0.20.0] - 2026-12-27

### Added
- Trains and Flights: what to do when yours is late, cancelled or overbooked, what you are owed, and other ways to go. The train part works offline.
- Six of the busiest places suggest a quieter one, and can swap it into your trip.
- Market guide: how to buy from the embroiderers' own association, and who to call if you were cheated. The same numbers are on the fares page.

## [0.19.0] - 2026-12-27

### Added
- Two-step sign-in, if you want it: an authenticator app and eight backup codes, on the account panel.
- A list of the devices signed in to your account. Sign out one, or all the others.
- A record of security events that can only be added to, and nightly copies of the account tables kept for a week.

### Changed
- A login is now a cookie that page scripts can't read. It is renewed daily, and a copied old one closes that session.
- Every failed login gives the same answer, so it never says which part was wrong.

## [0.18.0] - 2026-12-27

### Added
- Undo after you remove a stop, a trip, a saved place or an emergency contact. "Delete all trips" needs a press and hold.
- Saved places: choose several, then add them to your trip or remove them together.
- Search can be narrowed to places, food, metro and so on, and can switch light and dark, start the tour or call 112.
- A four-card tour, opened from the footer or from search. It never opens by itself.
- A half-written trip request is kept if you leave the page.
- The trip budget can also be shown in your own currency, at the European Central Bank's daily rate.
- Names appear on icon buttons for mouse and keyboard.

### Changed
- Emergency contact boxes have visible labels, and each mistake is explained under its own box.
- Luggage moved under "More options" on the plan page.
- Small movements that answer a tap: sliding section tab, filling heart, menus that grow from their button, a plan button that shows progress. All are off with reduced motion.
- Long lists skip drawing the rows you can't see yet.

## [0.17.0] - 2026-12-27

### Added
- One cache for AI answers, map search and nearby places. It uses Redis when an Upstash store is connected in Vercel, and the server's own memory until then. People who ask the same thing at the same moment share one request.
- When Gemini or the map search keeps failing, Yatra stops asking for 30 seconds and uses its own rules at once.
- Every API request gets an id, a timing and one log line that holds no address and nothing typed. The usage page shows the time 95 in 100 answers beat.
- `/api/health`, and a check of the live site every half hour and after each release that opens a GitHub issue when something breaks.
- The anonymous counts also go to PostHog, sent by our server. No PostHog script or cookie runs in the browser, and SOS is left out.
- A firewall rule at Vercel turns away scans for WordPress, PHP and secret files.
- Tests for the API routes, the cache, retries and the circuit breaker.

### Changed
- Trains, flights and search try again after a dropped connection, and have a "Try again" button when that fails.
- Nearby places are looked up for the nearest 100 metres, so the exact spot stays with Yatra.
- Next.js 16.5.3 and other small updates.

## [0.16.0] - 2026-12-25

### Changed
- Gemini plans trips of 2 to 15 days again when you describe them in words. Trips made from taps alone, and outings of a day or less, need no Gemini call. Since the planner began to ask for your choices first (20 December), only the rule engine had planned them. Gemini now gets the choices you confirmed along with your sentence.
- The rule engine checks each stop Gemini proposes for hours, distance, budget, diet and repeats. It adds missing meals, plans a day that came back too thin, and plans the whole trip when Gemini is slow, down or wrong.

### Fixed
- A place you name in the sentence is kept in the plan, and "skip Hazratganj" no longer counts as asking for it.

## [0.15.1] - 2026-12-24

### Changed
- The Android app (1.0.5) opens yatra-ai-xi.vercel.app, and `/downloads/yatra-ai.apk` serves it. It is signed with the same key, so it installs over the old one.

## [0.15.0] - 2026-12-24

### Added
- A private usage page at `/admin`: visits, sections, places, searches, AI requests and errors as daily totals. Only accounts listed in `usage_admins` can read it. Nothing about a person is counted, and the privacy page says what is.
- Request limits shared by every server, in Postgres. Each server's own limits still run first and take over if the database is slow.

### Changed
- Live SOS tracking has its own request allowance, so other traffic on the same network can't use it up.
- The server runs in Mumbai, next to the database.

### Fixed
- "Build my plan" no longer ignores words typed in the box above it.
- Live SOS positions are now deleted after 24 hours, as the privacy page promises. They were only hidden before.
- The privacy page now says that travel preferences are saved under a random ID without an account.

### Security
- An SOS tracking link can only be used to follow the pin. Only the sender's phone can move it.
- The public database key has no direct rights on any table, on top of row-level security.
- The narrator's recordings count against a limit for everyone together.
- An account's sync key travels in a header, not in the address, so it stays out of server logs.
- SOS alerts are limited by the address the platform reports, not one the caller can write.

## [0.14.0] - 2026-12-24

### Added
- Trips of up to 15 days. Each day has its own theme and no place repeats: the Nawabs' old city, 1857, chikankari, the zoo, a slow day, and days out to Ayodhya, Bithoor and Kanpur, Naimisharanya, Dewa Sharif, Nawabganj bird sanctuary and Chandrika Devi.
- Nine places outside the city, with stories in English and Hindi. They appear in trips and search, not in the city lists or the map.

### Changed
- Your interests now rank the days instead of removing places, and meals sit near each day's sights. Before, stops were grouped by distance only, so later days ran out.
- The planner and the trip page are leaf green, paan red and cream, with one arch photo a day in place of cards.

## [0.13.0] - 2026-12-24

### Added
- Flights page, in the order a visitor needs it: direct flights to and from Lucknow by city and airline, follow a flight, what to do after landing, planes around an airport. Flight numbers come from the route records already on the site (`scripts/lucknow-flights.mjs`), so they are not a timetable. Times, prices, gates and delays link to Google Flights and the airport's own board.
- Nearby always offers "Current location", next to your hotel or any place you type. Choosing what you need asks for your location.

### Changed
- Choosing a language or voice says hello at once. It used to download the whole 700 KB voice first; each greeting is now its own 6 to 13 KB file, fetched when the menu opens.
- Place stories start sooner: recordings are fetched before you tap Listen, and the online narrator begins with a short passage.
- The logo is "Yatra AI" in the same letters on every screen and in every language.
- The trip box on the homepage lets the photo show through.

### Fixed
- The man's voice is a man's everywhere the online narrator speaks; it used to be a woman's outside the recordings. Telugu, whose recorded "man" sounded like a woman, now has one voice, as do French, German, Spanish, Japanese and Arabic.

## [0.12.1] - 2026-12-24

### Changed
- The route map starts from your current location. It asks once you choose where to go, or uses it at once if you allowed it before. You can still pick any other start.
- Suggestions follow you: the nearest places in Lucknow, or the stations and airport around you anywhere else in India. Each says how far it is, and the list says you can type any place in India.
- Search results near you come first when you are outside Lucknow.

## [0.12.0] - 2026-12-24

### Added
- Live navigation from anywhere in India, to anywhere in India. The route map used to stop anyone more than 50 km from Lucknow. Place search on the route map covers the whole country too.
- Built-in voices: a woman and a man, each in English and Hindi, for every place story and every turn. They are recordings served with the app (`public/voice`), so they need no speech service, key or quota. Choose one under the language button.
- A written story for each of the 57 places in both languages, from the place data. It opens at once instead of waiting for the AI.
- `scripts/voice` records the voices again after a text changes, with the open Kokoro-82M model (Apache 2.0).

### Changed
- On a phone, live navigation fills the screen. The next turn used to slide under the header.
- Spoken directions leave out road names, which stay on the screen.
- Trips outside Lucknow show time and distance, without Lucknow's fares.

### Fixed
- With a weak GPS signal, navigation gave turns from the wrong place and never planned a new route.
- Indoors and on laptops, where GPS gives no fix, the network's position is used instead of an error.
- A failed new route is tried again, and the screen stays awake after switching apps.

## [0.11.0] - 2026-12-23

### Added
- Where is my train (`/trains`): trains between stations, every stop, and GPS tracking on board with the next stop, speed and an alarm before your station. Works without internet once opened.
- Live delay, platforms, coach order and notices for a train, from RailRadar, when `RAILRADAR_API_KEY` is set on the server. Without it the page links to the railway's own site.
- Where is my flight (`/flights`): a plane's live position, height, speed and distance left, and the planes around an airport, from adsb.lol.
- `scripts/build-travel-data.mjs` rebuilds the station, route and airport files from public-domain data.
- Route map (`/directions`, a tab under Travel). Pick a start and a destination by typing, by tapping the map, by dragging the pins or from your location.
- Up to three road routes, walking and the metro, drawn together with their times. Tap a route or its time to choose it, then go straight into live navigation. For a metro trip, navigation takes you to the station first.
- The best route weighs time against fare, so a longer road wins only when it saves enough time. One line says why it won.

### Changed
- Every stop in a trip has a large Directions button that opens the route map, and the Budget tab has one for each stop too. It used to sit inside two menus.
- Travel opens on Trains.
- Road times allow for city traffic by hour of the day and for finding a ride. They are estimates, not live traffic.
- One screen replaces the old directions page and its separate metro card. Old links still work.

## [0.10.1] - 2026-12-23

### Fixed
- Dark mode: white text on the homepage hero and departure board was unreadable, black buttons vanished on dark cards, and dark panels had no visible edge. Buttons and selected chips are now light on dark.
- Explore and Metro fell back to the light theme for visitors who ask for reduced motion, and so did "not found" pages.
- Small grey text is full strength in both themes. Every page measures at least 4.5:1 for text (3:1 for large text).
- "Ask Yatra" answers in the language of the question.

## [0.10.0] - 2026-12-23

### Added
- New look across every page: an Indian railway station, with yellow name boards, a departure board and a blue coach of photos. A small brush stroke over the line of each board is the site's signature.
- Scroll movement with GSAP and Lenis, off when the device asks for reduced motion.
- Search: "Did you mean" for misspelled words, whole questions, dishes, live results from all of Lucknow (petrol pumps, temples, cinemas and more, through OpenStreetMap), and "Ask Yatra" for an AI answer that links to real places in the guide.
- A microphone on "Ask about this place".
- `lib/algo`: trie, trigram index, k-d tree and top-k heap, used by search and nearby places.

### Changed
- One microphone button everywhere. It adapts to background noise, records up to 20 seconds and says exactly what went wrong.
- The privacy page says where voice recordings and searches are sent.

### Fixed
- Speech was cut off at 8 seconds and 120 characters, the mic could stay on after leaving a page, and Safari could hear only silence.
- The language button showed a microphone and looked like a broken one.

## [0.9.0] - 2026-12-23

### Added
- Back button on every page, which returns to the page you came from and works inside the installed app.
- My trips (`/trips`): every trip you make is kept on the device, newest first. The planner no longer opens with a ready-made trip.
- Automatic hotel: trips of two days or more get a hotel close to the stops and in your budget class. Swap it or turn it off in one tap.
- Door-to-door comparison (walk, auto, metro) using Dijkstra's algorithm over the metro and road graph.
- Shared algorithms in `lib/algo`: binary heap, Dijkstra, binary search. Day order uses Held-Karp.
- Claude skills used on the site, in `.claude/skills` with their licences.

### Changed
- Five sections (Explore, Trips, Travel, Nearby, SOS) replace the long menus; each page belongs to one of them.
- Live navigation matches GPS to the route, turns the arrow by travel direction or compass, reminds before each turn, and re-plans when you leave the route.
- One narrator voice for every language, cached by the CDN; the device voice is the fallback, and goes first only for turn-by-turn prompts.
- One line-icon set instead of emoji, calmer motion, plainer copy, and larger tap targets on every page.
- `/api/ai/tts` is now GET.

### Fixed
- The narrator failed because its text-to-speech model had been retired.
- Photos of places in other cities and countries are gone. Dish photos say so, and a place without a photo shows a plain tile.
- White and red text on the dark theme's SOS page.

### Removed
- Homepage storyboard, 3D flyover and metro teaser (still available on the trip and metro pages).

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
