// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

export type TripMode = "india" | "inbound";
/** How much of the city travellers and Yatranama have checked: 20 places or more, 5 to 19, fewer than 5. */
export type TripLevel = "full" | "mixed" | "new";

export interface TripStop {
  time: string;
  name: string;
  why: string;
  /** Rupees for one person, an estimate. Null when nobody has told us. */
  cost: number | null;
  /** Minutes from the stop before. */
  travelMin: number;
  tip: string;
  /** Set only for a place Yatranama has: links to its page. */
  href?: string;
  hours?: string;
  lat?: number;
  lng?: number;
}
export interface TripDay {
  day: number;
  city: string;
  theme: string;
  stops: TripStop[];
}
export interface BotTrip {
  title: string;
  mode: TripMode;
  level: TripLevel;
  cities: string[];
  days: TripDay[];
  total: number;
  tips: string[];
  season: string;
}
export type BotReply =
  | { kind: "trip"; trip: BotTrip; id?: string; key?: string }
  | { kind: "clarify" | "again" | "limit" | "pay" | "down"; text: string };

export const MAX_WORDS = 300;
export const DAILY_LIMIT = 5;
export const SAY = {
  clarify: "Give me: days, city, budget, one preference.",
  again: "I still can't make a trip out of that. Try again, like this: 2 days in Varanasi, ₹4,000, weaving and street food.",
  limit: "Limit hit. Come back tomorrow or upgrade.",
  pay: "That was this month's free trip. The next one is ₹49.",
  down: "Maintenance. Try again in 10 minutes.",
} as const;
export const LEVEL_NOTE: Record<TripLevel, string> = {
  full: "",
  mixed: "Some places are checked by travellers and some are suggested by AI. Check locally.",
  new: "This city is new here, so this is a basic AI plan. Travellers are still adding its places.",
};
export const rupees = (n: number | null) => (n === null ? "Ask the price" : n > 0 ? `₹${n.toLocaleString("en-IN")}` : "Free");

/** The trip as WhatsApp text. */
export function tripText(trip: BotTrip, link = ""): string {
  const days = trip.days.map((d) =>
    [`*Day ${d.day}, ${d.city}: ${d.theme}*`, ...d.stops.map((s) => `${s.time}  ${s.name} (${rupees(s.cost)})${s.travelMin ? `, ${s.travelMin} min away` : ""}\n${s.why}`)].join("\n"),
  );
  return [`*${trip.title}*`, `About ${rupees(trip.total)} for one person, without stay and long travel.`, LEVEL_NOTE[trip.level], ...days, trip.season, ...trip.tips.map((t) => `• ${t}`), link].filter(Boolean).join("\n\n");
}
