// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/** Something worth buying in Lucknow, and what an honest price looks like. */
export interface Find {
  id: string;
  name: string;
  hi: string;
  what: string;
  /** How to tell the real thing. */
  lookFor: string;
  /** Markets that sell it, by place id. */
  markets: string[];
  /** Typical range in rupees, from published shopping guides. Absent when no source gives one. */
  price?: { low: number; high: number; unit: string; below: string; above: string };
  source: { name: string; url: string };
}

export const LUCKNOW_FINDS: Find[] = [
  {
    id: "chikankari",
    name: "Chikankari kurta",
    hi: "चिकनकारी कुर्ता",
    what: "Cotton, embroidered by hand with white thread.",
    lookFor: "Turn it inside out. Handwork shows small knots, loose threads and slightly uneven stitches. A perfect back means a machine.",
    markets: ["chowk-chikankari-market", "aminabad-market", "hazratganj-market"],
    price: {
      low: 1500,
      high: 4000,
      unit: "for a simple hand-embroidered cotton kurta",
      below: "This is usually the price of machine work. It can still be a nice kurta, but don't pay for it as handwork.",
      above: "Only dense, heavy handwork costs this much. Check the back, and ask a second shop before you pay.",
    },
    source: { name: "Lucknow chikankari guide, 2026", url: "https://travell-xyz.pages.dev/lucknow/chikankari-shopping-guide" },
  },
  {
    id: "attar",
    name: "Attar",
    hi: "इत्र",
    what: "Perfume oil without alcohol: rose, kewda, or mitti, the smell of first rain.",
    lookFor: "Put a drop on your wrist and walk around for 15 minutes. Buy the one you still like.",
    markets: ["chowk-chikankari-market", "aminabad-market", "hazratganj-market"],
    price: {
      low: 200,
      high: 2000,
      unit: "for one tola of rose attar, about 12 ml",
      below: "That is low for rose attar. Ask if it is a blend; mitti and kewda do cost less.",
      above: "That is high for rose attar. Ask exactly which oil it is, and smell the same one in another shop.",
    },
    source: { name: "Triveni Cabs shopping guide", url: "https://www.trivenicabs.in/lucknow-shopping-guide" },
  },
  {
    id: "zardozi",
    name: "Zardozi clutch",
    hi: "ज़रदोज़ी क्लच",
    what: "A small bag worked in gold or silver wire.",
    lookFor: "Run a finger over it. The wire should sit firmly, with no loose ends.",
    markets: ["hazratganj-market"],
    price: {
      low: 500,
      high: 3000,
      unit: "for a clutch bag",
      below: "That is low for zardozi. Check that the work is stitched on and not glued.",
      above: "That is above the usual range for a clutch. Ask what makes this one cost more.",
    },
    source: { name: "Triveni Cabs shopping guide", url: "https://www.trivenicabs.in/lucknow-shopping-guide" },
  },
  {
    id: "nagra",
    name: "Nagra shoes and the dupalli cap",
    hi: "नागरा जूते और दुपल्ली टोपी",
    what: "Leather shoes with a pointed toe, and the light white cap of old Lucknow. Both are in Chowk's narrow lanes.",
    lookFor: "Try both shoes on and walk a few steps. We have no reliable price for these, so ask in two shops.",
    markets: ["chowk-chikankari-market"],
    source: { name: "Outlook Traveller", url: "https://www.outlooktraveller.com/amp/story/experiences/shopping/what-to-buy-in-the-city-of-nawabs" },
  },
];

/** The embroiderers' own organisation, so more of the price reaches them. */
export const MAKERS = {
  findId: "chikankari",
  about: "SEWA Lucknow is an association of chikan workers, registered in 1984. It sells its members' work without middlemen.",
  where: "Its office is in Brahm Nagar, Sitapur Road.",
  phone: "+915222743259",
  phoneLabel: "0522 274 3259",
  caution: "Call before you go, because these details come from craft directories. Shops named “Seva” or “Sewa Chikan” may be a different business.",
  source: { name: "Grace's List, a directory of craft groups", url: "https://lucknow.graceslist.org/directory/listing/sewa-lucknow" },
};

/** What goes wrong for visitors in these markets, and what to do about it. */
export const MARKET_WARNINGS: string[] = [
  "A driver offers to take you to the “best chikan shop”. The shop often pays the driver, and that is added to your price. Choose the shop yourself.",
  "“Pure handwork” for under ₹1,000 is almost always a machine.",
  "If a shop won’t let you look at the back of the cloth, leave.",
];

export const WARNINGS_SOURCE = LUCKNOW_FINDS[0].source;

/** Show this line to a shopkeeper. */
export const ASK_HANDWORK = { hi: "क्या यह हाथ का काम है?", say: "Kya yeh haath ka kaam hai?", en: "Is this handwork?" };

/** Whether a first price is usually open to bargaining, by market. */
export const BARGAINING: Record<string, string> = {
  "chowk-chikankari-market": "Bargaining is normal here. Guides suggest offering about half of the first price, then meeting in between.",
  "aminabad-market": "Bargaining is normal here. Expect about 20 to 30% off the first price.",
  "hazratganj-market": "Many shops here have fixed prices, so there is less room to bargain.",
};

export const findsAt = (placeId: string): Find[] => LUCKNOW_FINDS.filter((f) => f.markets.includes(placeId));

export type PriceVerdict = "below" | "typical" | "above";

/** Where an asked price sits against the typical range. Null when we have no range. */
export function judgePrice(find: Find, asked: number): PriceVerdict | null {
  if (!find.price || !(asked > 0)) return null;
  if (asked < find.price.low) return "below";
  return asked > find.price.high ? "above" : "typical";
}
