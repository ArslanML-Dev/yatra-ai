// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { World } from "@/lib/theme/worlds";

export type Motif = "fish" | "pot" | "ladle" | "stitch" | "mango" | "dusk" | "anklet" | "chess" | "kite";

/** A piece of the city's culture, shown on the page where it belongs. */
export interface CultureNote {
  motif: Motif;
  title: string;
  text: string;
  /** Where the facts were checked. */
  source: { name: string; url: string };
}

export const CULTURE_NOTES: Partial<Record<World, CultureNote[]>> = {
  heritage: [
    {
      motif: "fish",
      title: "Look up: the fish are watching",
      text: "Pairs of fish swim above the arches of Rumi Darwaza and Bara Imambara. They come from the Mahi Maratib, the Fish of Dignity, a badge of honour the Nawabs took as their own. Today they are part of Uttar Pradesh's state emblem.",
      source: { name: "The Week", url: "https://www.theweek.in/voices/columns/brijeshwari-gohil/2026/02/15/lucknows-fish-are-everywhere-and-they-tell-a-story-older-than-the-city-itself.html" },
    },
  ],
  food: [
    {
      motif: "pot",
      title: "The world has pulled up a chair",
      text: "On 31 October 2025 UNESCO named Lucknow a Creative City of Gastronomy. The city's kitchens had known for a while.",
      source: { name: "United Nations in India", url: "https://india.un.org/en/304416-unesco-enshrines-lucknow-world%E2%80%99s-culinary-map" },
    },
    {
      motif: "ladle",
      title: "On Bada Mangal, the street is the host",
      text: "Every Tuesday of the Hindu month of Jyeshtha, usually in May and June, food stalls across the city feed whoever comes, free. It began around the Hanuman temples of Aliganj, and people of many faiths help to serve.",
      source: { name: "Wikipedia", url: "https://en.wikipedia.org/wiki/Bada_Mangal" },
    },
  ],
  shopping: [
    {
      motif: "stitch",
      title: "Learn two stitches before you buy",
      text: "Murri is a tiny knot shaped like a grain of rice, at the heart of a flower. In jali work the thread is never pulled through the cloth, so the back is as neat as the front. Turn the kurta over and look.",
      source: { name: "Wikipedia", url: "https://en.wikipedia.org/wiki/Chikankari" },
    },
  ],
  parks: [
    {
      motif: "mango",
      title: "Every Dasheri has one mother",
      text: "The first Dasheri mango tree grew in Dasheri village, in Kakori block just outside the city. She is thought to be about 185 years old, and she still bears fruit.",
      source: { name: "Wikipedia", url: "https://en.wikipedia.org/wiki/Dasheri" },
    },
  ],
  river: [
    {
      motif: "dusk",
      title: "Shaam-e-Awadh",
      text: "It means the evening of Awadh, known for its gaiety. Poets like to set it beside Subah-e-Banaras, the morning of Banaras: one city wakes beautifully, the other knows how to end a day.",
      source: { name: "Rekhta Dictionary", url: "https://rekhtadictionary.com/meaning-of-shaam-e-avadh" },
    },
  ],
  culture: [
    {
      motif: "anklet",
      title: "A house that still keeps time",
      text: "Kathak great Birju Maharaj's family home, the Kalka-Bindadin ki Dyodhi, is now a Kathak museum on Gwynne Road. Entry is free. Listed hours are 10:30 am to 4:30 pm, closed on Mondays and public holidays; check before you go.",
      source: { name: "Museums of India", url: "https://museumsofindia.org/museum/12341/kalka-bindadin-ki-dyodhi-and-kathak-museum" },
    },
  ],
  travel: [
    {
      motif: "chess",
      title: "Charbagh plays chess with the sky",
      text: "Seen from above, the station looks like a chessboard, its domes and turrets the pieces. Its foundation stone was laid in March 1914.",
      source: { name: "Incredible India", url: "https://www.incredibleindia.org/content/incredible-india-v2/en/destinations/lucknow/charbagh.html" },
    },
  ],
  kids: [
    {
      motif: "kite",
      title: "Jamghat: the day the sky is full",
      text: "The day after Diwali belongs to kites. Hindu and Muslim neighbours fly them together, trade sweets, and challenge the next lane to a duel of strings.",
      source: { name: "TwoCircles", url: "https://twocircles.net/?p=267767" },
    },
  ],
};
