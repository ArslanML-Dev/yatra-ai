// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { RhythmPhase } from "./day-rhythm";

export interface ThemeStop {
  id: string;
  phase: Extract<RhythmPhase, "morning" | "afternoon" | "leisure" | "evening">;
}

/**
 * One kind of day in Lucknow. A place belongs to one theme only, so no two
 * days can feel the same and nothing repeats, up to the 15-day limit.
 * Stops are listed in order of importance: a relaxed pace keeps the first two.
 */
export interface DayTheme {
  id: string;
  title: string;
  about: string;
  stops: ThemeStop[];
  /** How much a first-time visitor would miss by skipping it. */
  weight: number;
  /** Road distance in km for a day out of the city. */
  tripKm?: number;
  /** The shortest trip that should spend a day on this. */
  minDays?: number;
  /** Good, or hard work, with small children. */
  kids?: "good" | "hard";
}

/** In the order a long trip would live them: city days with a day out every third or fourth. */
export const DAY_THEMES: DayTheme[] = [
  {
    id: "nawabs",
    title: "The Nawabs' old city",
    about: "Get lost in the Bhulbhulaiya before the crowds, then stay in the same quarter until the old gate lights up.",
    stops: [
      { id: "bara-imambara", phase: "morning" },
      { id: "chhota-imambara", phase: "afternoon" },
      { id: "rumi-darwaza", phase: "evening" },
      { id: "husainabad-clock-tower", phase: "leisure" },
    ],
    weight: 10,
  },
  {
    id: "ganjing",
    title: "Ganjing, as Lucknow calls it",
    about: "Lucknow has its own word for an aimless evening in Hazratganj. Two quiet monuments first, then do it properly.",
    stops: [
      { id: "hazratganj-market", phase: "evening" },
      { id: "shah-najaf-imambara", phase: "morning" },
      { id: "sikandar-bagh", phase: "afternoon" },
    ],
    weight: 9,
  },
  {
    id: "ayodhya",
    title: "Ayodhya, there and back",
    about: "About 135 km each way, so leave by 7 AM. The tomb that began the Nawabs' story is on the way in and shuts at 4 PM, so it comes first. Then the new temple, and 76 steps to Hanuman Garhi.",
    stops: [
      { id: "ram-mandir-ayodhya", phase: "afternoon" },
      { id: "hanuman-garhi-ayodhya", phase: "leisure" },
      { id: "bahu-begum-maqbara", phase: "morning" },
    ],
    weight: 7.2,
    tripKm: 135,
    minDays: 4,
    kids: "hard",
  },
  {
    id: "chikan",
    title: "Needle and thread",
    about: "A day for chikankari. See the embroidery in Chowk, ask who stitched it, then compare prices in Aminabad.",
    stops: [
      { id: "chowk-chikankari-market", phase: "morning" },
      { id: "aminabad-market", phase: "leisure" },
      { id: "jama-masjid-lucknow", phase: "afternoon" },
    ],
    weight: 8.5,
  },
  {
    id: "new-city",
    title: "Lakes and stone elephants",
    about: "The new side of the river: a lake at breakfast time, and rows of sandstone elephants under the evening lights.",
    stops: [
      { id: "janeshwar-mishra-park", phase: "morning" },
      { id: "ambedkar-memorial-park", phase: "evening" },
      { id: "phoenix-palassio", phase: "afternoon" },
    ],
    weight: 8,
    kids: "good",
  },
  {
    id: "birds",
    title: "Up before the birds",
    about: "A wetland 43 km down the Kanpur road, best from November to March. Take binoculars, walk the lake, and be back in the city by afternoon.",
    stops: [
      { id: "nawabganj-bird-sanctuary", phase: "morning" },
      { id: "phoenix-united-mall", phase: "leisure" },
    ],
    weight: 5.6,
    tripKm: 43,
    minDays: 5,
  },
  {
    id: "uprising",
    title: "The summer of 1857",
    about: "Follow one story across the city: the Residency that was held under siege for months, a general's palace that became a school, and a hunting lodge the fighting left in ruins.",
    stops: [
      { id: "british-residency", phase: "morning" },
      { id: "la-martiniere", phase: "afternoon" },
      { id: "dilkusha-kothi", phase: "leisure" },
    ],
    weight: 7.6,
  },
  {
    id: "river",
    title: "A day by the Gomti",
    about: "A palace on the water, a long empty afternoon, then the riverfront in the evening, when people come out to walk.",
    stops: [
      { id: "chattar-manzil", phase: "morning" },
      { id: "gomti-riverfront-park", phase: "evening" },
      { id: "lohia-park", phase: "leisure" },
    ],
    weight: 7,
  },
  {
    id: "ganga",
    title: "Down to the Ganga",
    about: "About 90 km to Kanpur for its red-brick church, then the old steps of Bithoor. Sit by the river before the drive back.",
    stops: [
      { id: "bithoor-brahmavart-ghat", phase: "afternoon" },
      { id: "kanpur-memorial-church", phase: "morning" },
    ],
    weight: 5,
    tripKm: 90,
    minDays: 6,
    kids: "hard",
  },
  {
    id: "zoo",
    title: "Deer, then a mummy",
    about: "The zoo in the morning while the animals are awake. The State Museum, with its Egyptian mummy, is in the same grounds.",
    stops: [
      { id: "lucknow-zoo", phase: "morning" },
      { id: "state-museum-lucknow", phase: "afternoon" },
    ],
    weight: 6,
    kids: "good",
  },
  {
    id: "last-nawab",
    title: "The last Nawab's garden",
    about: "Wajid Ali Shah wanted Qaiserbagh to feel like paradise. Walk what is left of it, then take the slow road along the river.",
    stops: [
      { id: "qaiserbagh", phase: "morning" },
      { id: "marine-drive-lucknow", phase: "evening" },
      { id: "begum-hazrat-mahal-park", phase: "leisure" },
    ],
    weight: 5.8,
  },
  {
    id: "dewa",
    title: "A quiet morning at Dewa Sharif",
    about: "26 km out to the shrine of a Sufi saint, in a small town named after it. Be back in Gomti Nagar by late afternoon.",
    stops: [
      { id: "dewa-sharif", phase: "morning" },
      { id: "wave-mall-lucknow", phase: "leisure" },
    ],
    weight: 5.2,
    tripKm: 26,
    minDays: 5,
  },
  {
    id: "slow",
    title: "Nothing before noon",
    about: "Sleep in. A long breakfast, one big air-conditioned wander, and the cricket stadium lit up from outside. You have earned it.",
    stops: [
      { id: "lulu-mall-lucknow", phase: "afternoon" },
      { id: "ekana-stadium", phase: "evening" },
    ],
    weight: 3,
    minDays: 4,
    kids: "good",
  },
  {
    id: "forest",
    title: "The forest of stories",
    about: "95 km to Naimisharanya, where the Puranas are said to have been told for the first time. The Gomti is a village river here.",
    stops: [{ id: "naimisharanya", phase: "morning" }],
    weight: 4,
    tripKm: 95,
    minDays: 7,
    kids: "hard",
  },
  {
    id: "village-fair",
    title: "The goddess in the neem tree",
    about: "A river-bank temple at the edge of the district in the morning, and shopping in the city after lunch.",
    stops: [
      { id: "chandrika-devi-temple", phase: "morning" },
      { id: "sahara-ganj-mall", phase: "leisure" },
    ],
    weight: 3.6,
    tripKm: 28,
    minDays: 6,
  },
];
