// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Place } from "@/types/place";
import { reviewLinks, swiggyLink } from "../lib/elsewhere";

/** Reviews and food delivery on the sites that own them. We link; we don't copy their reviews. */
export function ElsewhereLinks({ place }: { place: Place }) {
  const link = "inline-flex min-h-11 items-center rounded-lg bg-sandstone-100 px-4 text-base font-semibold text-navy-900 hover:bg-sandstone-200";
  const food = place.category === "food" && !place.dayTripKm;
  return (
    <section aria-labelledby="elsewhere-title">
      <h2 id="elsewhere-title" className="font-display text-xl text-navy-900">What others say</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {reviewLinks(place).map((l) => (
          <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className={link}>{l.label}</a>
        ))}
        {food && <a href={swiggyLink(place.name)} target="_blank" rel="noopener noreferrer" className={link}>Find it on Swiggy</a>}
      </div>
      <p className="mt-2 text-sm text-ink-soft">
        These open the latest reviews on their own sites.{food && " Swiggy opens with the name searched. It may not deliver from here, and it asks for your address."}
      </p>
    </section>
  );
}
