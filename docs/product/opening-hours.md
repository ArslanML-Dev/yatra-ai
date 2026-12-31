# Opening hours

The hours are in [`opening-hours.lucknow.ts`](../../lib/data/opening-hours.lucknow.ts), read on 29 December 2026. Of 90 places, 11 have hours from an
official page, 32 from a guide or listing, and 47 have none.

## The rules

1. **No source, no hours.** A place page then says "Timings not confirmed" and asks you to call or ask nearby.
2. **Say who says so.** "Official source" is the place itself or a government page. Anything else is shown as "Not official". Both link to the page and give the day it was read.
3. **The branch must match.** Hours for another branch of the same shop are not used. Ram Asrey and Wahid Biryani have none for this reason.
4. **When sources disagree**, the note says so, or the hours are left out. The National Botanical Garden is out because one source closes it on Sundays and another at weekends.
5. **A closing day is a fact only from an official page.** From anywhere else it is "reported". Plans avoid both.

## What a plan does with them

- A stop is placed only where the whole visit fits before closing.
- A trip with a start date is checked for closed days. Without one, the trip page names the stops that shut one day a week.
- An outing today knows the weekday, and leaves out what is shut.
- A place with no hours is planned at the usual time for its kind, and its page says the timings are not confirmed.

Hours change on festivals, on Fridays at mosques, on match days at the stadium, and with the season. The page says festivals can change them.

## Not confirmed yet

Qaiserbagh, Husainabad Clock Tower, Imambara Shah Najaf, Jama Masjid, Tomb of Saadat Ali Khan, Satkhanda, Teele Wali Masjid, Nadan Mahal, Musa Bagh, Raheem's Kulcha Nihari, Chowk Food Street, Dastarkhwan, Naimat Khana, Rattilal's, South Indian Madrasi Dosa, Jain Chat Bhandar, Dixit Chaat House, Prem Misthan Bhandar, Shree Lassi Corner, Hotel Charminar, Jahangir Hotel, Ram Asrey, Netram Mishthan Bhandar, Bajpai Kachori Bhandar, Haldiram's, Sagar Ratna, 1090 Chauraha food stalls, Makhan malai sellers at Gol Darwaza, Mubeen's, Wahid Biryani, Sakhawat Restaurant, Raja ki Mashahur Thandai, Radhey Lal Parampara Sweets, Durga Khasta Corner, Avadh Shilpgram, Nakhas Market, Janpath Market, Lulu Mall, Begum Hazrat Mahal Park, National Botanical Garden, Ekana Cricket Stadium, Gomti Riverfront Park, Marine Drive, Kudiya Ghat, Hanumant Dham, Brahmavart Ghat in Bithoor, Dewa Sharif.

Rumi Darwaza, Chowk Chikankari Market, Aminabad Market and Hazratganj have a closing day or a note, but no opening and closing time that could be
confirmed. Naimisharanya shows its main temple's hours, and plans don't enforce them because the town has many temples.

## How to fix one

Find the place's own page, a government page or two independent listings that agree. Add a line to the table with the source, its link and
the day you read it, then run `npm test`. Travellers can also answer "Were these timings right?" on the place page. Their
answers go to the owner's page and are never copied into the table without a source.
