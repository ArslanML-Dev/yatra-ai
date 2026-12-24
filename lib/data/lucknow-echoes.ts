// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { PlaceCategory } from "@/types/place";

/**
 * After a category's own places: three from elsewhere in our list that carry the
 * same feeling. Chosen by hand. `line` is a figure of speech, not a fact.
 */
export const ECHOES: Partial<Record<PlaceCategory, { id: string; line: string }[]>> = {
  heritage: [
    { id: "chowk-chikankari-market", line: "The same arches, small enough to wear." },
    { id: "charbagh-railway-station", line: "A palace that learned to wait for trains." },
    { id: "idrees-biryani", line: "History, but you can finish it." },
  ],
  shopping: [
    { id: "chowk-food-street", line: "Because bargaining makes everyone hungry." },
    { id: "qaiserbagh", line: "A garden to rest the bags in." },
    { id: "prakash-kulfi", line: "The one purchase you should not carry home." },
  ],
  parks: [
    { id: "british-residency", line: "Ruins that the lawns have forgiven." },
    { id: "gomti-riverfront-park", line: "A park that decided to keep moving." },
    { id: "dilkusha-kothi", line: "A house slowly turning back into a garden." },
  ],
  riverfront_evening: [
    { id: "chattar-manzil", line: "It has been watching this river longer than you have." },
    { id: "husainabad-clock-tower", line: "It keeps the time. The river keeps the evening." },
    { id: "sharma-ji-ki-chai", line: "A smaller river, in a clay cup." },
  ],
  culture: [
    { id: "la-martiniere", line: "A schoolhouse that dreams of being a palace." },
    { id: "sikandar-bagh", line: "A quiet gate with a loud memory." },
    { id: "royal-cafe-hazratganj", line: "The city's most crowded gallery is a plate of chaat." },
  ],
};
