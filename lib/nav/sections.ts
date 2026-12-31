// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

/**
 * The site's one navigation map: five sections, each with its few pages.
 * The header, the phone tab bar, the section tabs, the back button and the
 * home page all read from here, so they can't disagree.
 */
export interface SectionPage {
  href: string;
  label: string;
  hint: string;
}

export interface Section {
  id: "explore" | "trips" | "around" | "nearby" | "sos";
  label: string;
  hint: string;
  pages: SectionPage[];
  /** Pages that belong here without having a tab of their own. */
  also: string[];
}

export const SECTIONS: Section[] = [
  {
    id: "explore",
    label: "Explore",
    hint: "What to see and eat",
    pages: [
      { href: "/explore", label: "Places", hint: "Monuments, food, markets, parks" },
      { href: "/map", label: "Map", hint: "Everything on one map" },
      { href: "/picks", label: "Traveller picks", hint: "Places travellers liked and added" },
      { href: "/festivals", label: "Festivals", hint: "Twelve months of fairs and festivals" },
      { href: "/vendor", label: "Local businesses", hint: "Pay by UPI, or list your own" },
      { href: "/kids", label: "With kids", hint: "Water parks, zoo, play areas" },
    ],
    also: ["/place", "/blog"],
  },
  {
    id: "trips",
    label: "Trips",
    hint: "Your plan, start to finish",
    pages: [
      { href: "/plan", label: "Plan", hint: "Build a day-by-day plan" },
      { href: "/ask", label: "Any city", hint: "A trip from one sentence" },
      { href: "/trips", label: "My trips", hint: "Open the trips you've made" },
      { href: "/hotels", label: "Hotels", hint: "Stay close to your stops" },
      { href: "/saved", label: "Saved places", hint: "The places you've hearted" },
    ],
    also: ["/plan/itinerary", "/t", "/walk"],
  },
  {
    id: "around",
    label: "Travel",
    hint: "Trains, flights and fair fares",
    pages: [
      { href: "/trains", label: "Trains", hint: "Every stop, and where your train is" },
      { href: "/flights", label: "Flights", hint: "Direct flights, and where yours is" },
      { href: "/transport", label: "Rides and fares", hint: "What an auto or cab should cost" },
      { href: "/directions", label: "Route map", hint: "Compare the ways to get there" },
      { href: "/metro", label: "Metro", hint: "Stations and what's near them" },
    ],
    also: [],
  },
  {
    id: "nearby",
    label: "Nearby",
    hint: "ATMs, medicine, food, shops",
    pages: [{ href: "/essentials", label: "Nearby", hint: "What's within 5 km of you" }],
    also: [],
  },
  {
    id: "sos",
    label: "SOS",
    hint: "Help in one tap",
    pages: [{ href: "/sos", label: "SOS", hint: "Call 112, share your location" }],
    also: [],
  },
];

const under = (path: string, base: string) => path === base || path.startsWith(`${base}/`);

export function sectionFor(path: string): Section | undefined {
  return SECTIONS.find((s) => s.pages.some((p) => under(path, p.href)) || s.also.some((p) => under(path, p)));
}

/** The page's own tab: the longest match, so a trip's plan lights up "My trips". */
export function activePage(section: Section, path: string): SectionPage | undefined {
  if (path === "/plan/itinerary") return section.pages.find((p) => p.href === "/trips");
  return section.pages.find((p) => under(path, p.href));
}

/** Where "back" goes when the page was opened directly and there is no history. */
export function parentOf(path: string): string {
  if (path.startsWith("/place/")) return "/explore";
  if (path === "/plan/itinerary") return "/trips";
  const up = path.slice(0, path.lastIndexOf("/"));
  if (up === "/explore" || up.startsWith("/explore/") || up === "/picks") return up;
  const first = sectionFor(path)?.pages[0].href;
  return first && first !== path && path !== "/sos" ? first : "/";
}
