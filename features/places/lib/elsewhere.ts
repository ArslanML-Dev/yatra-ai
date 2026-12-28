// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Place } from "@/types/place";

/** Live reviews of this place, on the sites that hold them. */
export function reviewLinks(place: Pick<Place, "name" | "dayTripKm" | "address">): { label: string; href: string }[] {
  const query = place.dayTripKm ? `${place.name}, Uttar Pradesh` : `${place.name}, Lucknow`;
  return [
    { label: "Reviews on Google Maps", href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}` },
    { label: "Reviews on Tripadvisor", href: `https://www.tripadvisor.in/Search?q=${encodeURIComponent(query)}` },
  ];
}

/** Swiggy's search with the restaurant typed in (checked 29 Dec 2026). Zomato's link ignores the name, so it isn't offered. */
export function swiggyLink(name: string): string {
  return `https://www.swiggy.com/search?query=${encodeURIComponent(name)}`;
}
