// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import Link from "next/link";
import type { Dish } from "@/types/dish";
import { dishHref } from "@/lib/data/dishes";
import { Niche } from "@/components/world/Niche";
import { VegMark } from "./VegMark";

/** Dishes in a wall of arches. Each opens its own page on Yatranama: what it is, how to order it, where to eat it. */
export function DishWall({ dishes }: { dishes: Dish[] }) {
  return (
    <ul className="niche-wall" data-five>
      {dishes.map((d) => (
        <li key={d.slug}>
          <Link href={dishHref(d)} className="group block">
            <Niche>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={d.photo} alt="" loading="lazy" decoding="async" />
            </Niche>
            <span className="mt-4 block font-display text-[1.3rem] leading-tight text-navy-900 underline-offset-4 group-hover:underline sm:text-[1.45rem]">{d.name}</span>
            <span className="mt-1.5 flex items-center justify-center gap-2 text-ink-soft">
              <VegMark veg={d.veg} /> <span lang="hi">{d.hi}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
