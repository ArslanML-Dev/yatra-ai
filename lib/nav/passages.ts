// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { sectionFor } from "./sections";

/**
 * A "passage" is how you arrive at a page (app/passages.css). The page you are
 * going to decides it, except between two tabs of one section: those only turn,
 * quickly, towards the side the tab is on.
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
  | "turn-next" // the next tab of the same section, drawn across like a curtain
  | "turn-back" // the same, from the other side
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
  ["/picks", "awning"],
  ["/kids", "kite"],
];

/** The passage into a page, or undefined for the site's usual short fade. */
export function passageTo(path: string, from?: string): Passage | undefined {
  const passage = PASSAGES.find(([base]) => path === base || path.startsWith(`${base}/`))?.[1];
  if (!from || passage === "none") return passage;
  const pages = sectionFor(path)?.pages ?? [];
  const before = pages.findIndex((p) => p.href === from);
  const after = pages.findIndex((p) => p.href === path);
  if (before < 0 || after < 0 || before === after) return passage;
  return after > before ? "turn-next" : "turn-back";
}
