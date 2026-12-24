// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/**
 * A "passage" is how you arrive at a page (app/passages.css). The page you are
 * going to decides it, never the one you are leaving.
 */
export type Passage =
  | "gate" // through the arch of Rumi Darwaza
  | "light" // morning light crosses a jali wall
  | "steam" // steam lifts off the dish
  | "thread" // a seam is drawn across and the next page is sewn on
  | "leaves" // neem branches part
  | "river" // the horizon opens over dark water
  | "lamp" // a lamp is lit in a dark room
  | "train" // the page pulls in and comes to rest
  | "shutters" // a jharokha's shutters swing open
  | "awning" // a shop's awning is let down
  | "kite" // the page climbs like a kite
  | "none"; // SOS: the page is simply there

const PASSAGES: [path: string, passage: Passage][] = [
  ["/sos", "none"],
  ["/explore/heritage", "light"],
  ["/explore/food", "steam"],
  ["/explore/shopping", "thread"],
  ["/explore/parks", "leaves"],
  ["/explore/riverfront_evening", "river"],
  ["/explore/culture", "lamp"],
  ["/explore/transport", "train"],
  ["/explore", "gate"],
  ["/plan", "shutters"],
  ["/trips", "shutters"],
  ["/hotels", "lamp"],
  ["/trains", "train"],
  ["/flights", "train"],
  ["/transport", "train"],
  ["/metro", "train"],
  ["/directions", "train"],
  ["/essentials", "awning"],
  ["/kids", "kite"],
];

/** Two photos of that side of the city (public/reel), cut in before the first passage into it. */
export const CUTS: Record<Exclude<Passage, "none">, [string, string]> = {
  gate: ["chikan", "martiniere"],
  light: ["clock", "chhota"],
  steam: ["jalebi", "chaat"],
  thread: ["aminabad", "chikan"],
  leaves: ["janeshwar", "lohia"],
  river: ["janeshwar", "gomti"],
  lamp: ["museum", "martiniere"],
  train: ["hazratganj", "charbagh"],
  shutters: ["clock", "najaf"],
  awning: ["hazratganj", "aminabad"],
  kite: ["lohia", "ekana"],
};

/** The passage into a page, or undefined for the site's usual short fade. */
export function passageTo(path: string): Passage | undefined {
  return PASSAGES.find(([base]) => path === base || path.startsWith(`${base}/`))?.[1];
}
