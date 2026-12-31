# What navigation and SOS can't do

Yatranama needs the internet for almost everything. Read this before you count on it in a lane with no signal or in an emergency.

## Navigation

**Download the area in Google Maps or carry a printed map if you will be without signal.** Yatranama has no offline maps.

| Situation | What happens |
|---|---|
| No signal before you start | No map, search or route. Any page you open shows the offline page with the SOS tools |
| Signal drops after navigation has started | The route and the list of turns stay on screen, and the arrow keeps following GPS. Turns are still spoken in languages with a recorded voice, if the recordings had finished loading |
| Signal drops and you leave the route | It can't plan a new way. You see that you are off the route and have to find your way back |
| Signal drops and the map moves to a new part | Streets you haven't seen yet stay blank |
| You close or reload the page without signal | The route is gone |
| You lock the phone or switch to another app | The browser may stop following you and stop speaking |

It also has limits with a good signal:

- Routes come from OpenStreetMap through a free public router, with no promise that it is always up. If it fails, you get a straight-line estimate and the app says it is one.
- It doesn't know about traffic, road works, processions or lanes closed for the day.
- GPS can be 20 to 50 metres off between tall buildings and in the lanes of Chowk.
- Follow signs and police over the app, and don't read the screen while driving.

What does work offline: the SOS page, and [trains](features.md#trains-and-flights) you have opened once with signal.

## SOS

**In danger, call 112 yourself. Yatranama is not an emergency service.** Nobody at Yatranama watches the alerts, and the app never calls 112 or the police for you.

| | Needs | Limits |
|---|---|---|
| Call 112 or a helpline | Phone network | The button opens the dialler. You press call |
| One-tap SOS in the Android app | Phone network, SMS balance, the app set up once, permission to send texts | Texts your trusted contacts after three seconds. It can't tell whether they read it. Some phones or operators block or limit automatic texts |
| SOS on the website or iPhone | Phone network, SMS balance | A website may not send texts. It fills in the message and you press Send |
| WhatsApp and the share sheet | Internet | You choose the person and press Send |
| Live location link | Internet on your phone and theirs, and the page kept open | It stops when the screen locks or the page closes. The link shows the last place it knew |

- The SOS page opens offline only if this browser has opened Yatranama before with signal. Open it once before you travel.
- Your contacts are kept on the phone. Clearing the browser's data removes them.
- With no phone network at all, nothing leaves the phone. India's networks usually carry a 112 call on any operator's signal.
- The location can be old or rough indoors. The message says what time it is from.

## What was tested, and what wasn't

- The offline pages are tested in [`service-worker.test.ts`](../../tests/service-worker.test.ts) with a pretend browser cache.
- One-tap SOS runs on an Android emulator in [`android-sos-test.sh`](../../scripts/android-sos-test.sh), which checks the texts that were really written. An emulator has no SIM, so no text has been followed through a real operator.
- Turn-by-turn directions are tested with recorded positions, not by driving every road.
- Nobody has measured how long the battery lasts with navigation on.
