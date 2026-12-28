// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

/** A dish a city is known for. It has a page of its own at /explore/food/<slug>. */
export interface Dish {
  slug: string;
  name: string;
  hi: string;
  /** Decides whether a vegetarian traveller is shown it. */
  veg: boolean;
  kind: "sweet" | "savoury" | "drink";
  note: string;
  /** How to order or eat it. */
  serve: string;
  /** The season or hour to look for it. */
  when: string;
  /** Curated places to have it, by place id, best first. */
  where: string[];
  /** A regular expression, as text, for kitchens in the city list (public/data/<city>-places.json) whose own name says they serve it. */
  find?: string;
  photo: string;
  /** Commons file and licence, when the photo is not already credited elsewhere on /credits. */
  credit?: { file: string; license: string };
}
