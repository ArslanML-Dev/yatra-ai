// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { FESTIVALS, type Festival } from "@/lib/data/festivals";

export interface Topic { slug: string; title: string; intro: string; places: string[]; month?: number; end: string }

const T = (slug: string, title: string, intro: string, places: string, end: string): Topic => ({ slug, title, intro, places: places.split(" "), end });
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const month = (n: number, intro: string): Topic => ({
  slug: `festivals-in-${MONTHS[n - 1].toLowerCase()}-2027`, title: `Festivals in ${MONTHS[n - 1]} 2027: where to go`, intro, places: [], month: n,
  end: "Dates set by the moon can move by a day. Check again in the week you travel.",
});

/** Written once, by hand. The places' facts come from lib/data, so an article is never newer or older than the site. */
const TOPICS: Topic[] = [
  T("where-to-buy-chikankari-in-lucknow", "Where to buy chikankari in Lucknow", "Chikankari is hand embroidery, and the hand is what you pay for. Turn a piece inside out before you buy: small uneven stitches on the back mean a person made it.", "chowk-chikankari-market aminabad-market janpath-market avadh-shilpgram hazratganj-market nakhas-market", "Ask who stitched it. A seller who can name the village is usually the one to buy from."),
  T("kebabs-and-biryani-in-lucknow", "Kebabs and biryani in Lucknow, from old family kitchens", "Awadhi food is slow food. Meat is pounded, marinated and cooked on low heat for hours, and most of the famous names began as one man at one stove.", "tunday-kababi raheems-nihari mubeens idrees-biryani wahid-biryani lalla-biryani sakhawat naushijaan", "Go hungry and share plates. Many of these kitchens run out before they close."),
  T("lucknow-winter-sweets-makhan-malai", "Makhan malai and Lucknow's other sweets", "Makhan malai is milk foam that sets in the cold night air. It is sold from November to February, at dawn, and it collapses by mid-morning.", "gol-darwaza-makhan-malai radhey-lal-chowk prem-mishthan-chowk rattilal-khasta prakash-kulfi raja-thandai", "For makhan malai, be in Chowk before nine. For the rest, any time of year will do."),
  T("old-lucknow-in-one-day", "Old Lucknow in one day, on foot", "The great buildings of the Nawabs stand within a short walk of each other. Start early, while the light is low and the courtyards are quiet.", "rumi-darwaza bara-imambara husainabad-clock-tower husainabad-picture-gallery satkhanda chhota-imambara jama-masjid-lucknow", "The imambaras are places of prayer. Cover shoulders and knees, and leave shoes where you are asked to."),
  month(2, "The cold is leaving and the fairs begin. February is the kindest month to travel in north India."),
  T("lucknow-street-chaat-and-breakfast", "Breakfast and chaat on Lucknow's streets", "Lucknow eats its first meal standing up. Khasta, bun maska and strong tea come first, and the chaat stalls take over by evening.", "sharma-ji-ki-chai durga-khasta rattilal-khasta dixit-chaat-chowk shukla-chaat-hazratganj jain-chaat-hazratganj royal-cafe-hazratganj", "Carry small notes, and eat where the crowd is local and quick."),
  T("quiet-places-in-lucknow", "Quiet places in Lucknow", "When the bazaars get loud, the city still has gardens, ruins and a slow river.", "british-residency dilkusha-kothi sikandar-bagh kudiya-ghat nadan-mahal shah-najaf-imambara", "Take water and go near sunset. Some of these close at dusk."),
  month(3, "Holi, Shivratri and Eid all fall in March this year. Trains fill up, so book your seat before your room."),
  T("lucknow-1857-walk", "1857 in Lucknow: a walk through the siege", "In the summer of 1857 this city fought for months. The walls still carry the marks of cannon balls.", "british-residency sikandar-bagh dilkusha-kothi la-martiniere shah-najaf-imambara", "The Residency's small museum explains the siege. See it first, then walk the ruins."),
  T("lucknow-with-school-students", "Lucknow for a school trip", "These places teach something you can stand inside: a maze built without beams, a school in a palace, a room of painted kings.", "bara-imambara husainabad-picture-gallery state-museum-lucknow la-martiniere british-residency avadh-shilpgram", "Call ahead about group tickets and closing days, and keep one adult for every ten students."),
  month(4, "April is harvest time in Punjab and Rama's birthday in Ayodhya. Start your days early, because the afternoons are hot."),
  T("hazratganj-an-evening", "An evening in Hazratganj", "People here have a word for strolling in Hazratganj with nothing to buy: ganjing.", "hazratganj-market indian-coffee-house-hazratganj janpath-market royal-cafe-hazratganj shukla-chaat-hazratganj jain-chaat-hazratganj", "Come after five, when the lights come on and the pavement fills."),
  T("nawabs-lucknow-imambaras-explained", "Lucknow's imambaras, explained for a first visit", "An imambara is a hall for mourning Imam Husain, the Prophet's grandson. Lucknow has some of the largest in the world, and they are still in use.", "bara-imambara chhota-imambara shah-najaf-imambara husainabad-picture-gallery teele-wali-masjid", "During Muharram these are places of grief. Visitors are usually welcome, cameras often are not. Ask."),
  month(5, "In Lucknow, the Tuesdays from late May belong to Bada Mangal: free food and cold water at thousands of stalls."),
  T("lucknow-in-the-heat", "Lucknow in summer: what to do when it is 42 degrees", "Do what the city does. Go out at dawn, disappear at noon, and come back for the evening.", "shree-lassi-chowk prakash-kulfi raja-thandai state-museum-lucknow kudiya-ghat indian-coffee-house-hazratganj", "Drink before you are thirsty, and keep the hours from noon to four for somewhere with a roof."),
  month(6, "Mangoes, the last Bada Mangal Tuesdays and Ashura. June is hot, and it shows you a Lucknow most visitors miss."),
  T("women-run-and-family-run-lucknow", "Small, family and women-run places in Lucknow", "Money spent at a small place stays in the lane. These are run by families, or by people who built something of their own.", "sheroes-hangout sharma-ji-ki-chai radhey-lal-chowk wahid-biryani sakhawat chowk-chikankari-market", "Know another one? Add it on Traveller picks, and we will look at it."),
  month(7, "Three wooden chariots roll through Puri in July, and the rains arrive in the north."),
  T("lucknow-in-the-rain", "Lucknow in the rain", "The monsoon washes the dust off the old stone, and every tea stall gets busier.", "sharma-ji-ki-chai bara-imambara indian-coffee-house-hazratganj state-museum-lucknow dixit-chaat-chowk hazratganj-market", "Stone steps get slippery, above all in the maze at Bara Imambara. Wear shoes that grip."),
  month(8, "Kites, swings, rakhis and a midnight birthday: August has something almost every week."),
];

const FIRST = 3;
const START = Date.parse("2027-01-04"); // a Monday
/** Three are up from the start, and one more comes out every Monday. */
const onDay = (i: number) => (i < FIRST ? "2026-12-31" : new Date(START + (i - FIRST) * 7 * 86_400_000).toISOString().slice(0, 10));
export const ALL_TOPICS = TOPICS.map((t, i) => ({ ...t, on: onDay(i) }));
export const articles = (today: string) => ALL_TOPICS.filter((t) => t.on <= today).reverse();
export const festivalsOf = (n: number): Festival[] => FESTIVALS.filter((f) => Number(f.from.slice(5, 7)) === n);
export const longDay = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
