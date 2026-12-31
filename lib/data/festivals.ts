// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

export interface Festival {
  name: string;
  /** YYYY-MM-DD. For `about` dates, the start of the usual time. */
  from: string;
  to?: string;
  place: string;
  /** A city id from lib/bot/cities.ts, when it has one main city. */
  city?: string;
  text: string;
  /** Set by the moon or by the organisers, so it can move by a day or more. */
  moves?: boolean;
  /** Said instead of a date that nobody has announced yet. */
  when?: string;
}

/**
 * Twelve months of 2027. Dates are from the Uttar Pradesh list on officeholidays.com and hindu-blog.com's 2027
 * calendar, read on 31 December 2026. The Bada Mangal Tuesdays are counted from the Jyeshtha month between Buddha
 * Purnima (20 May) and the next full moon.
 */
export const FESTIVALS: Festival[] = [
  { name: "Lohri", from: "2027-01-13", place: "Punjab", city: "amritsar", text: "Bonfires, popcorn and sesame sweets on the coldest nights of the year." },
  { name: "Makar Sankranti", from: "2027-01-14", place: "All over north India", text: "Khichdi, til laddoos and kites. A holy bath day on the Ganga." },
  { name: "Magh Mela", from: "2027-01-14", to: "2027-03-06", place: "Prayagraj", city: "prayagraj", moves: true, text: "Pilgrims camp for weeks on the sand where the rivers meet." },
  { name: "Pongal", from: "2027-01-15", place: "Tamil Nadu", city: "madurai", text: "New rice boiled over in clay pots, and rice-flour kolams at every door." },
  { name: "Surajkund craft fair", from: "2027-02-01", when: "Usually the first half of February", place: "Faridabad, near Delhi", city: "delhi", moves: true, text: "Weavers, potters and toy makers from every state sell their own work." },
  { name: "Basant Panchami", from: "2027-02-11", place: "All over north India", text: "Yellow clothes, saffron rice and the first day of spring." },
  { name: "Taj Mahotsav", from: "2027-02-18", to: "2027-02-27", place: "Agra", city: "agra", moves: true, text: "Ten days of crafts, food and music near the Taj." },
  { name: "Maha Shivratri", from: "2027-03-06", place: "Varanasi", city: "varanasi", text: "Shiva's wedding procession walks through the old lanes at night." },
  { name: "Eid ul-Fitr", from: "2027-03-10", place: "Lucknow", city: "lucknow", moves: true, text: "Sheermal, sewai and new clothes. In the nights before, Nazirabad and Chowk stay open late." },
  { name: "Holi", from: "2027-03-22", to: "2027-03-23", place: "Mathura and Lucknow", city: "mathura", moves: true, text: "Colours everywhere. In Lucknow's Chowk a procession of all faiths has walked together for generations." },
  { name: "Baisakhi", from: "2027-04-14", place: "Amritsar", city: "amritsar", text: "Harvest fairs, bhangra and a crowded Golden Temple." },
  { name: "Ram Navami", from: "2027-04-15", place: "Ayodhya", city: "ayodhya", text: "Rama's birthday in his own town. Book a stay months ahead." },
  { name: "Eid ul-Adha", from: "2027-05-17", place: "Lucknow", city: "lucknow", moves: true, text: "Morning prayers at the Eidgah, then days of family meals." },
  { name: "Buddha Purnima", from: "2027-05-20", place: "Sarnath, near Varanasi", city: "varanasi", text: "Prayers and lamps where the Buddha first taught." },
  { name: "Bada Mangal", from: "2027-05-25", to: "2027-06-15", when: "25 May, 1, 8 and 15 June", place: "Lucknow", city: "lucknow", moves: true, text: "Every Tuesday of Jyeshtha, thousands of stalls give free puri, sharbat and water to anyone who passes." },
  { name: "Mango season", from: "2027-06-05", to: "2027-07-10", when: "June to early July", place: "Malihabad, near Lucknow", city: "lucknow", text: "Dasheri mangoes straight from the orchards they are named after." },
  { name: "Muharram, Ashura", from: "2027-06-16", place: "Lucknow", city: "lucknow", moves: true, text: "Days of mourning, not a celebration. Processions leave the imambaras; dress plainly and ask before taking photos." },
  { name: "Rath Yatra", from: "2027-07-05", place: "Puri", city: "puri", text: "Three wooden chariots, built new each year, are pulled by hand through the town." },
  { name: "Hariyali Teej", from: "2027-08-04", place: "Jaipur", city: "jaipur", text: "Swings, green bangles, ghewar and a royal procession in the rains." },
  { name: "Independence Day kites", from: "2027-08-15", place: "Lucknow and Delhi", city: "lucknow", text: "Flags in the morning, kite fights from the rooftops all afternoon." },
  { name: "Raksha Bandhan", from: "2027-08-17", place: "All over north India", text: "Sisters tie a thread on their brothers' wrists. Trains and buses fill up." },
  { name: "Janmashtami", from: "2027-08-25", place: "Mathura and Vrindavan", city: "mathura", moves: true, text: "Krishna's birthday at midnight, in the town where he was born." },
  { name: "Ganesh Chaturthi", from: "2027-09-04", to: "2027-09-14", place: "Mumbai and Pune", city: "mumbai", moves: true, text: "Clay Ganeshas in every lane, then the walk to the sea." },
  { name: "Onam", from: "2027-09-10", when: "Usually late August or September", place: "Kerala", city: "kochi", moves: true, text: "Flower carpets, snake boats and a feast of two dozen dishes on a banana leaf." },
  { name: "Navratri and Ramlila", from: "2027-10-01", to: "2027-10-08", place: "Lucknow, Ahmedabad and Varanasi", city: "lucknow", text: "Garba in Gujarat. In Lucknow, the old Aishbagh ground plays out the Ramayana night after night." },
  { name: "Durga Puja", from: "2027-10-05", to: "2027-10-09", place: "Kolkata", city: "kolkata", moves: true, text: "The whole city becomes an open-air art show of pandals." },
  { name: "Dussehra", from: "2027-10-09", place: "All over India", text: "Giant paper Ravanas burn at dusk." },
  { name: "Dewa Mela", from: "2027-10-18", when: "Usually October or November", place: "Dewa, near Lucknow", city: "lucknow", moves: true, text: "People of every faith come to Haji Waris Ali Shah's shrine, with a fair, poetry and wrestling." },
  { name: "Diwali", from: "2027-10-29", place: "Ayodhya and all of India", city: "ayodhya", text: "Lamps along the Saryu the evening before, then lights and sweets everywhere." },
  { name: "Chhath", from: "2027-11-04", place: "Patna and the Gomti in Lucknow", city: "patna", text: "Families stand in the river at sunset and again at dawn, with cane baskets of fruit." },
  { name: "Pushkar camel fair", from: "2027-11-06", to: "2027-11-14", place: "Pushkar", city: "pushkar", moves: true, text: "Herders, horse races and a lake full of pilgrims, ending on the full moon." },
  { name: "Dev Deepawali", from: "2027-11-14", place: "Varanasi", city: "varanasi", moves: true, text: "More than a lakh of clay lamps on the ghats, best seen from a boat." },
  { name: "Lucknow Mahotsav", from: "2027-11-25", when: "Usually late November", place: "Lucknow", city: "lucknow", moves: true, text: "Chikankari, kathak, ghazals and Awadhi food in one ground." },
  { name: "Makhan malai season", from: "2027-12-01", when: "November to February", place: "Chowk, Lucknow", city: "lucknow", text: "Milk foam that sets in the night dew, sold at dawn and gone by mid-morning." },
  { name: "Hornbill Festival", from: "2027-12-01", to: "2027-12-10", place: "Kohima, Nagaland", text: "Nagaland's tribes share songs, dances and food in one hillside village." },
  { name: "Christmas in Hazratganj", from: "2027-12-25", place: "Lucknow", city: "lucknow", text: "The whole city comes to see the cathedral, whatever its faith." },
];

const DAY = 86_400_000;
/** YYYY-MM-DD in India. */
export const todayInIndia = () => new Date(Date.now() + 5.5 * 3_600_000).toISOString().slice(0, 10);

/** Festivals still to come, or on now, within `days` of `today` (YYYY-MM-DD). */
export function festivalsSoon(today: string, days = 45, city?: string): Festival[] {
  const start = Date.parse(today);
  return FESTIVALS.filter((f) => Date.parse(f.to ?? f.from) >= start && Date.parse(f.from) <= start + days * DAY && (!city || f.city === city));
}

const say = (d: string, month = true) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", ...(month ? { month: "long" } : {}), timeZone: "UTC" });
export function festivalDates(f: Festival): string {
  if (f.when) return f.when;
  if (!f.to) return say(f.from);
  return f.from.slice(0, 7) === f.to.slice(0, 7) ? `${say(f.from, false)} to ${say(f.to)}` : `${say(f.from)} to ${say(f.to)}`;
}
