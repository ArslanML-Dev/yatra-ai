// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import Link from "next/link";
import { LUCKNOW_DISHES } from "@/lib/data/lucknow-dishes";

const NAMES = ["Awadhi biryani", "Galouti kebab", "Nihari kulcha", "Sheermal", "Basket (tokri) chaat", "Malai gilori"];

/** Lucknow's food: one pot, just opened, and the names to ask for. */
export function FoodSpread() {
  const dishes = NAMES.map((name) => LUCKNOW_DISHES.find((d) => d.name === name)).filter((d) => d !== undefined);
  return (
    <section aria-labelledby="food-title" className="bg-[#0b0b0d] text-white lg:grid lg:grid-cols-2">
      <div className="relative h-[22rem] overflow-hidden sm:h-[30rem] lg:h-auto">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img data-parallax src="/lucknow/biryani.webp" loading="lazy" alt="Lucknow mutton biryani with saffron rice, just opened in its clay pot" className="absolute inset-0 h-full w-full object-cover" />
      </div>
      <div className="px-4 py-16 sm:px-6 lg:px-20 lg:py-28">
        <h2 id="food-title" className="home-title text-white">A kitchen that never hurries</h2>
        <p className="mt-4 max-w-md text-lg text-white/80">The pot is sealed and left on a low fire until the rice has taken in everything. These are the names to ask for.</p>
        <ul className="mt-8">
          {dishes.map((d) => (
            <li key={d.name} className="border-t border-white/20 py-4">
              <p className="flex items-center justify-between gap-4 font-display text-2xl leading-tight">
                {d.name}
                <span className={`shrink-0 font-body text-base ${d.veg ? "text-[#9fd6ae]" : "text-[#efb09d]"}`}>{d.veg ? "Vegetarian" : "Meat"}</span>
              </p>
              <p className="mt-1 text-base text-white/75">{d.note}</p>
            </li>
          ))}
        </ul>
        <Link href="/explore/food" className="line-link mt-8">Where to eat</Link>
      </div>
    </section>
  );
}
