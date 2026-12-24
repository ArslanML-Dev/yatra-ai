"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import Link from "next/link";
import { useState, ViewTransition } from "react";
import type { Place, TimeOfDaySuitability } from "@/types/place";
import { useLucknowHour } from "@/lib/hooks/use-lucknow-hour";
import { PlaceImage } from "./PlaceImage";

const TIMES: { id: TimeOfDaySuitability; label: string; title: string }[] = [
  { id: "morning", label: "Morning", title: "Lucknow is having breakfast" },
  { id: "afternoon", label: "Afternoon", title: "Lucknow is sitting down to lunch" },
  { id: "evening", label: "Evening", title: "Lucknow is out for a bite" },
  { id: "night", label: "Night", title: "Lucknow is still at the table" },
];
/** What each kind of kitchen serves, for someone who has never been to India. */
const SERVES: Record<string, string> = {
  "kebab-house": "Soft minced-meat kebabs",
  "nihari-kulcha": "Slow-cooked meat stew with bread",
  chaat: "Crisp, tangy street snacks",
  "food-street": "A whole street of food stalls",
  biryani: "Spiced rice cooked with meat",
  "tea-stall": "Milky spiced tea and buttered buns",
  dessert: "Something cold and sweet",
  "awadhi-restaurant": "Lucknow's own royal cooking",
  "home-style": "Everyday home-style meals",
  "coffee-house": "Coffee and light meals",
  kachori: "Crisp fried bread with spicy potato",
  "south-indian": "Rice pancakes and steamed rice cakes",
  sweets: "Indian sweets",
  "veg-restaurant": "A sit-down vegetarian meal",
  "mughlai-restaurant": "Rich meat curries and bread",
  "north-indian": "Bread, curries and platters",
};
const MEAL: Record<TimeOfDaySuitability, Place["mealSlot"]> = { morning: "breakfast", afternoon: "lunch", evening: undefined, night: "dinner" };

function timeAt(hour: number): TimeOfDaySuitability {
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 16) return "afternoon";
  return hour >= 16 && hour < 21 ? "evening" : "night";
}

/** Places that suit the time, those whose own meal it is first. */
export function placesAt(places: Place[], time: TimeOfDaySuitability): Place[] {
  const own = (p: Place) => (p.mealSlot === MEAL[time] ? 0 : 1);
  return places.filter((p) => p.suitableTimesOfDay.includes(time)).sort((a, b) => own(a) - own(b)).slice(0, 5);
}

/** The food page opens on the meal the city is having now. Any other time is one tap away. */
export function TableAtThisHour({ places, title, hi }: { places: Place[]; title: string; hi: string }) {
  const now = timeAt(useLucknowHour());
  const [picked, setPicked] = useState<TimeOfDaySuitability | null>(null);
  const [shown, setShown] = useState<string | null>(null);
  const time = picked ?? now;
  const list = placesAt(places, time);
  const lead = list.find((p) => p.id === shown) ?? list[0];
  const heading = time === now ? TIMES.find((t) => t.id === time)!.title : `Good for the ${time}`;

  return (
    <section className="hour-table">
      <div className="mx-auto grid max-w-[90rem] grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_minmax(0,42%)]">
        <div className="px-4 pb-10 pt-8 sm:px-6 lg:pb-14 lg:pr-14 lg:pt-12">
          <p lang="hi" className="text-xl sm:text-2xl">{hi}</p>
          <h1 className="mt-1 text-[clamp(2.6rem,7vw,5rem)] leading-none">{title}</h1>
          <div className="hour-tabs mt-6" role="group" aria-label="Time of day">
            {TIMES.map((t) => (
              <button key={t.id} type="button" className="hour-tab" aria-pressed={t.id === time} onClick={() => { setPicked(t.id); setShown(null); }}>
                {t.label}{t.id === now ? ", now" : ""}
              </button>
            ))}
          </div>
          <h2 className="mt-6 text-[clamp(1.5rem,3vw,2.1rem)] leading-tight">{heading}</h2>
          <ul className="mt-2">
            {list.map((p) => (
              <li key={p.id}>
                <Link href={`/place/${p.id}`} className="hour-row" data-on={p.id === lead.id} onMouseEnter={() => setShown(p.id)} onFocus={() => setShown(p.id)}>
                  <span className="hour-name font-display text-[1.6rem] leading-tight">{p.name}</span>
                  {p.subcategory && SERVES[p.subcategory] && <span className="text-base sm:shrink-0 sm:text-right">{SERVES[p.subcategory]}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <ViewTransition name="world-food" share="world-morph" default="none">
          <div className="hour-photo order-first lg:order-none">
            <PlaceImage key={lead.id} place={lead} sizes="(min-width: 1024px) 42vw, 100vw" priority />
          </div>
        </ViewTransition>
      </div>
    </section>
  );
}
