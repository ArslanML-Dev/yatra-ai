// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Coordinates } from "@/types/place";

/**
 * Where to stay in Lucknow. Centres are approximate neighbourhood points;
 * price bands are Yatranama's typical-night estimates for 2026 (not live), so
 * every card links to booking sites for the real price on your dates.
 */
export interface StayArea {
  id: string;
  name: string;
  center: Coordinates;
  vibe: string;
  goodFor: string;
  /** Typical nightly ₹ ranges by tier present in the area. */
  prices: { tier: "Budget" | "Mid-range" | "Luxury"; low: number; high: number }[];
}

export const STAY_AREAS: StayArea[] = [
  {
    id: "hazratganj",
    name: "Hazratganj",
    center: { lat: 26.8505, lng: 80.9467 },
    vibe: "Central, walkable, shops and cafés, metro on the doorstep.",
    goodFor: "First-time visitors who want everything close",
    prices: [
      { tier: "Budget", low: 1500, high: 2800 },
      { tier: "Mid-range", low: 3500, high: 7000 },
      { tier: "Luxury", low: 8000, high: 16000 },
    ],
  },
  {
    id: "old-lucknow",
    name: "Old Lucknow (Chowk & Aminabad)",
    center: { lat: 26.8588, lng: 80.9196 },
    vibe: "Imambaras, bazaars and the famous kebab lanes right outside.",
    goodFor: "Heritage and food lovers on a budget",
    prices: [
      { tier: "Budget", low: 900, high: 2200 },
      { tier: "Mid-range", low: 2500, high: 4500 },
    ],
  },
  {
    id: "gomti-nagar",
    name: "Gomti Nagar",
    center: { lat: 26.8530, lng: 81.0010 },
    vibe: "Modern and green: big hotels, malls, parks and the riverfront.",
    goodFor: "Families, business trips and comfort",
    prices: [
      { tier: "Mid-range", low: 3500, high: 7500 },
      { tier: "Luxury", low: 8000, high: 20000 },
    ],
  },
  {
    id: "charbagh",
    name: "Charbagh (railway station)",
    center: { lat: 26.8318, lng: 80.9230 },
    vibe: "Busy and practical, right by the station and metro.",
    goodFor: "Short stays and early trains",
    prices: [
      { tier: "Budget", low: 800, high: 2000 },
      { tier: "Mid-range", low: 2500, high: 4500 },
    ],
  },
  {
    id: "airport",
    name: "Near the airport (Amausi)",
    center: { lat: 26.7606, lng: 80.8893 },
    vibe: "Quiet, 25–45 minutes from the sights.",
    goodFor: "Late arrivals and early flights",
    prices: [
      { tier: "Budget", low: 1200, high: 2500 },
      { tier: "Mid-range", low: 3000, high: 6000 },
    ],
  },
];

export interface StayDates {
  checkin?: string;
  checkout?: string;
}

/** Live prices for your dates, on sites that show them. */
export function bookingLinks(query: string, dates: StayDates = {}): { label: string; href: string }[] {
  const q = encodeURIComponent(`${query}, Lucknow`);
  const d = dates.checkin && dates.checkout ? `&checkin=${dates.checkin}&checkout=${dates.checkout}` : "";
  return [
    { label: "Google Hotels", href: `https://www.google.com/travel/search?q=${encodeURIComponent(`hotels in ${query} Lucknow`)}` },
    { label: "Booking.com", href: `https://www.booking.com/searchresults.html?ss=${q}${d}` },
    { label: "MakeMyTrip", href: "https://www.makemytrip.com/hotels/lucknow-hotels.html" },
  ];
}

/** One hotel on Google: today's prices, photos and reviews. */
export const hotelOnGoogle = (name: string) => `https://www.google.com/travel/search?q=${encodeURIComponent(`${name} Lucknow`)}`;
