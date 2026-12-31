# Traveller picks

A traveller adds a place they liked. The owner checks it once. Other travellers decide whether it joins the listings.
The idea is a bazaar: people come for the bazaar and pass every small shop in it, so a stall needs no website of its own.

## The path of a pick

1. **Waiting.** `/picks/add` sends a photo, a name, a kind, a few words and a pin. Only its author can see it.
2. **On show as new.** The owner approves it on `/dashboard`. It appears on `/picks` under "New from travellers".
3. **Listed.** At 5 likes (and, if it has reviews, an average of 4 stars) it also appears on Yatranama's own food, shopping, sights or
   hotels page, in a section of its own that says travellers added it.

Nothing stores "listed". It is counted each time from the likes and reviews, so a pick drops out again when support does.
The numbers are in one place: `private.pick_bar()` in `supabase/migrations/20261228000000_traveller_picks.sql`. The words
on `/picks` and `/privacy` repeat them, so change both.

## Why it is built this way

| Risk | What stops it |
|---|---|
| Fake likes | One per account. Only accounts with Google or a confirmed email, a day old, count towards the bar |
| Praising your own shop | You can't like or review your own pick, and owners are asked to say so |
| Rude or private photos | A person approves each pick. Three reports hide it again until the owner looks |
| Hidden location in a photo | Redrawn on the phone, which drops it; the database refuses a photo that still has it |
| Adverts | Links, handles and phone numbers are refused |
| The same place twice | A similar name close by asks "Is it this one?" first. The same photo is refused |
| Filling the free database | 150 KB a photo, two photos a place, 750 places, 100 waiting, 3 picks a week per account, and five likes before a fourth |

The rules are in the database, not in the Next.js server, because the publishable key lets anyone call the database directly.
Photos are kept in Postgres so that a photo waiting to be checked is never at a public address and goes when its pick goes.
At the limit they use about 225 MB of the free 500 MB; past that they should move to file storage.

## Another city

Each pick stores its city, worked out from the pin, and the city stores its state. To open one, add a row to
`traveller_pick_cities` with its name, state and edges, and pass its id to `PicksStrip` on that city's pages. The add
page's map and the "Is it this one?" check still start from Lucknow's own guide.

## Hearts on Yatranama's own places

The heart that saves a place is also its star: signed in, it counts once per account (`place_loves`). No second button was
added. A count shows only from five, so a new place never looks unwanted, and the most loved come first in each category.

## Known gaps

- Nobody is told when a pick is waiting: the owner has to open `/dashboard`.
- Someone with several Google accounts can still add several likes.
- The owner's check is by eye. Nothing scans photos automatically.
