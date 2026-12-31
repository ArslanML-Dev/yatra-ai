// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { HoursStatus, OpeningHours } from "@/types/place";
import { hoursText } from "@/lib/places/hours";

/**
 * Every opening time the app knows, each with the page it was read on.
 * A place that is not here has no hours we could confirm: the app says
 * "Timings not confirmed" and never guesses.
 *
 * Add a place only with a source that names it (and the right branch).
 * docs/product/opening-hours.md has the rules and the list of gaps.
 */
type Row = Pick<OpeningHours, "windows" | "closedDays" | "reportedClosedDays" | "note"> & {
  /** Replaces the built text, for hours that windows can't say. */
  text?: string;
  from: [status: HoursStatus, name: string, url: string];
};

const CHECKED_ON = "2026-12-29";
const daily = (from: number, to: number): [number, number][] => [[from, to]];
const india = (path: string): Row["from"] => ["official", "Incredible India, Ministry of Tourism", `https://www.incredibleindia.gov.in/en/uttar-pradesh/${path}`];
const trawell = (path: string): Row["from"] => ["reported", "Trawell travel guide", `https://www.trawell.in/uttar-pradesh/lucknow/${path}`];
const wanderlog = (path: string): Row["from"] => ["reported", "Wanderlog listing", `https://wanderlog.com/place/details/${path}`];
const eazydiner = (path: string): Row["from"] => ["reported", "EazyDiner listing", `https://www.eazydiner.com/lucknow/${path}`];
/** District Magistrate's weekly closing list of January 2021, the newest one we found. */
const closingList: Row["from"] = ["reported", "Patrika, on the 2021 closing-day order", "https://www.patrika.com/lucknow-news/lucknow-market-weekly-closing-saptahik-bandi-2021-new-calendar-6611895/"];
const OLD_LIST = "The closing day is from the district's 2021 list, the newest we found. Each shop sets its own hours, so ask before you go.";

const ROWS: Record<string, Row> = {
  // Monuments
  "bara-imambara": { windows: daily(9, 17), closedDays: [1], from: india("lucknow/bara-imambara"), note: "Many travel guides say 6 AM and no closing day. We follow the tourism ministry. Entry can change in Muharram." },
  "chhota-imambara": { windows: daily(6, 18), from: trawell("chhota-imambara"), note: "We found no official hours. Bara Imambara nearby is closed on Mondays, so ask there. Entry can change in Muharram." },
  "british-residency": { windows: daily(10, 17), closedDays: [1], from: india("lucknow/lucknow-residency") },
  "husainabad-picture-gallery": { windows: daily(10, 17), reportedClosedDays: [5], from: trawell("hussainabad-picture-gallery") },
  "rumi-darwaza": { text: "Seen from the road at any hour", from: india("lucknow/rumi-darwaza") },
  "sikandar-bagh": { windows: daily(9, 18), from: trawell("sikandar-bagh") },
  "dilkusha-kothi": { windows: daily(8, 18), from: trawell("dilkusha-kothi") },
  "chattar-manzil": { windows: daily(9.5, 18), from: trawell("chattar-manzil"), note: "We couldn't confirm that visitors are let inside. The outside can be seen from the road." },
  "la-martiniere": { windows: daily(6, 18), from: trawell("la-martiniere-college"), note: "This is a working school. Ask at the gate, above all on school days." },
  // Museums, zoo, parks
  "state-museum-lucknow": { windows: daily(10.5, 16.5), closedDays: [1], from: ["official", "Museums of India, Ministry of Culture", "https://museumsofindia.org/museum/12333/state-museum-lucknow"], note: "A state government page adds that it also shuts on some Sundays." },
  "lucknow-zoo": { windows: daily(8.5, 17), closedDays: [1], from: ["official", "Lucknow Zoo", "https://lucknowzoo.com/home.php"], note: "8:30 AM to 5 PM from November to January. It stays open until 5:30 PM from February to April and August to October, and 8 AM to 6 PM from May to July. Last entry is an hour before closing." },
  "indira-gandhi-planetarium": { windows: daily(13, 18), closedDays: [1], from: ["official", "Indira Gandhi Planetarium", "https://cstupplanetarium.in/ShowsD.html"], note: "Shows start at 1 PM, 2:30 PM, 4 PM and 5 PM, with one more at 6 PM in the summer holidays." },
  "janeshwar-mishra-park": { windows: daily(5, 21), from: trawell("janeshwar-mishra-park") },
  "lohia-park": { windows: daily(6, 22), from: trawell("dr-ram-manohar-lohia-park") },
  "ambedkar-memorial-park": { windows: daily(11, 21), from: ["reported", "Housing.com guide", "https://housing.com/news/ambedkar-memorial-park-lucknow"], note: "Three guides say 9 PM and one says 6 PM. Reach before 6 PM to be safe." },
  "kukrail-forest": { windows: daily(9, 17), from: trawell("kukrail-reserve-forest") },
  // Markets and malls
  "chowk-chikankari-market": { reportedClosedDays: [4], from: closingList, note: OLD_LIST },
  "aminabad-market": { reportedClosedDays: [4], from: closingList, note: OLD_LIST },
  "hazratganj-market": { reportedClosedDays: [0], from: closingList, note: OLD_LIST },
  "sahara-ganj-mall": { windows: daily(11, 22), from: ["reported", "Veena World", "https://www.veenaworld.com/blog/malls-in-lucknow"] },
  "phoenix-united-mall": { windows: daily(11, 22), from: ["reported", "Veena World", "https://www.veenaworld.com/blog/malls-in-lucknow"] },
  "wave-mall-lucknow": { windows: daily(10, 23), from: ["reported", "Veena World", "https://www.veenaworld.com/blog/malls-in-lucknow"] },
  "phoenix-palassio": { windows: daily(11, 22), from: ["reported", "Timezone, a shop in the mall", "https://www.timezonegames.com/en-in/locations/timezone-phoenix-palassio"], note: "These are the hours of two shops inside. Restaurants and the cinema can stay open later." },
  // Food
  "tunday-kababi": { windows: daily(13, 23.5), from: eazydiner("tunday-kababi-aminabad-lucknow-659443"), note: "The Chowk shop opens at 1 PM and the Aminabad one at 12:30 PM. The closing time is Aminabad's." },
  "idrees-biryani": { windows: [[12, 15], [18, 20]], from: wanderlog("1521994/idrees-biryani") },
  "lalla-biryani": { windows: daily(16, 22), reportedClosedDays: [2], from: wanderlog("3060570/lalla-biryani") },
  "sharma-ji-ki-chai": { windows: daily(7.5, 19), from: wanderlog("831855/sharma-ji-ki-chai"), note: "Until 8 PM from Monday to Saturday." },
  "royal-cafe-hazratganj": { windows: daily(11, 23), from: wanderlog("831853/royal-cafe") },
  "prakash-kulfi": { windows: daily(9, 21), from: eazydiner("prakash-kulfi-aminabad-lucknow-659445") },
  "tanatan-hazratganj": { windows: daily(12, 23.75), from: eazydiner("tanatan-hazratganj-lucknow-689284") },
  "indian-coffee-house-hazratganj": { windows: daily(9.5, 22.5), from: eazydiner("indian-coffee-house-hazratganj-lucknow-660700") },
  "shukla-chaat-hazratganj": { windows: daily(15, 23), from: wanderlog("1528947/shukla-chaat-house") },
  "moti-mahal-hazratganj": { windows: daily(11, 23), from: eazydiner("moti-mahal-hazratganj-lucknow-660253") },
  "naushijaan": { windows: daily(13, 22.5), from: eazydiner("naushijaan-lalbagh-lucknow-661074") },
  "baati-chokha": { windows: daily(9, 23), from: ["official", "Baati Chokha", "https://baatichokha.com/detail/gomti-nagar-lucknow"] },
  "sheroes-hangout": { windows: daily(10, 23), from: eazydiner("sheroes-hangout-gomti-nagar-lucknow-659658") },
  // Day trips
  "ram-mandir-ayodhya": { windows: [[7, 12.5], [13.6, 21.25]], text: "7 AM to 12:30 PM, then 1:35 PM to 9:15 PM", from: ["reported", "Curly Tales, on the temple's winter timings", "https://curlytales.com/india/trending/ayodhya-ram-mandir-revises-darshan-timings-from-november-check-complete-schedule/"], note: "Winter timings from 1 November 2026, with short breaks for offerings through the day. They change with the season and on festivals, so check the temple trust's notice that week." },
  "hanuman-garhi-ayodhya": { windows: daily(4, 22), from: india("ayodhya/hanuman-garhi") },
  "bahu-begum-maqbara": { windows: daily(7, 16), from: india("ayodhya/tomb-of-bahu-begum") },
  "kanpur-memorial-church": { windows: daily(9, 18), from: india("kanpur/kanpur-memorial-church") },
  "nawabganj-bird-sanctuary": { windows: daily(7, 17), from: india("lucknow/nawabganj-bird-sanctuary") },
  "chandrika-devi-temple": { windows: [[5, 13], [14, 23]], from: trawell("mata-chandrika-devi-temple") },
  "naimisharanya": { text: "Main temple: 5 AM to 12 PM, then 4 PM to 9 PM", from: ["reported", "YatraDham", "https://blog.yatradham.org/naimisharanya-temple-timings/"], note: "The town has many temples and each keeps its own hours. Most rest at midday, so arrive early." },
};

export const OPENING_HOURS: Record<string, OpeningHours> = Object.fromEntries(
  Object.entries(ROWS).map(([id, { text, from: [status, source, sourceUrl], ...row }]) => [
    id,
    { ...row, weekdayText: [text ?? hoursText(row)], status, source, sourceUrl, checkedOn: CHECKED_ON },
  ]),
);
