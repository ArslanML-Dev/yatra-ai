// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import Link from "next/link";
import { dishHref } from "@/lib/data/dishes";
import { LUCKNOW_DISHES } from "@/lib/data/lucknow-dishes";

const NAMES = ["Awadhi biryani", "Makhan malai (nimish)", "Galouti kebab", "Sheermal", "Basket (tokri) chaat", "Nihari kulcha"];

/** Lucknow's food, close enough to smell: two real dishes, then the names to ask for. */
export function FoodSpread() {
  const dishes = NAMES.map((name) => LUCKNOW_DISHES.find((d) => d.name === name)).filter((d) => d !== undefined);
  return (
    <section aria-labelledby="food-title" className="mt-20 bg-[#0c0d10] text-white md:mt-28">
      <div className="mx-auto grid max-w-7xl gap-x-16 gap-y-10 px-4 py-14 sm:px-6 md:py-24 lg:grid-cols-[1.15fr_1fr] lg:items-center">
        <div className="relative pb-[18%] lg:pb-[14%]">
          <div className="relative aspect-[4/3] w-[88%] overflow-hidden rounded-2xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img data-parallax src="/lucknow/biryani.webp" loading="lazy" alt="Lucknow mutton biryani with saffron rice, just opened in its clay pot" className="h-full w-full object-cover" />
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/lucknow/malai-gilori.webp" loading="lazy" alt="Malai gilori: folded cream sweets under silver leaf" className="absolute bottom-0 right-0 aspect-square w-[46%] rounded-full border-[6px] border-[#0c0d10] object-cover object-[78%_60%] md:border-[10px]" />
        </div>
        <div>
          <h2 id="food-title" className="home-title text-white">Come hungry</h2>
          <p className="mt-3 text-lg text-white/80">The fire is low, the lid is sealed, and the spices are telling each other secrets.</p>
          <ul className="mt-6">
            {dishes.map((d) => (
              <li key={d.name} className="border-b border-white/15 py-2">
                <p className="flex items-center gap-2 font-display text-2xl leading-tight">
                  <Link href={dishHref(d)} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">{d.name}</Link>
                  {/* The square mark on every Indian food packet: green is veg, brown is not. */}
                  <span role="img" aria-label={d.veg ? "Vegetarian" : "Not vegetarian"} className={`grid h-4 w-4 shrink-0 place-items-center border-[1.5px] ${d.veg ? "border-[#5fbf7f] text-[#5fbf7f]" : "border-[#e0836a] text-[#e0836a]"}`}>
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  </span>
                </p>
                <p className="mt-1 text-base text-white/75">{d.note}</p>
              </li>
            ))}
          </ul>
          <Link href="/explore/food" className="mt-8 inline-flex min-h-14 items-center rounded-xl bg-board px-8 text-lg font-bold text-board-ink hover:bg-saffron-400">Where to eat</Link>
        </div>
      </div>
    </section>
  );
}
