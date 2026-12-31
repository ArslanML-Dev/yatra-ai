// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { kindOf, photoOf, seasonWords, type Pick } from "../lib/pick";

/** Likes and stars in one line; a new place says so instead of showing zeros. */
export function Support({ pick }: { pick: Pick }) {
  if (pick.likes === 0 && pick.reviews === 0) return <span className="text-ink-soft">New. No likes yet.</span>;
  return (
    <span className="flex flex-wrap items-center gap-x-4 gap-y-1 font-semibold text-navy-900">
      <span className="flex items-center gap-1.5"><Icon name="heart" filled className="h-4 w-4 text-gulabi-500" /> {pick.likes} {pick.likes === 1 ? "like" : "likes"}</span>
      {pick.stars !== null && <span className="flex items-center gap-1.5"><Icon name="star" filled className="h-4 w-4 text-saffron-600" /> {pick.stars} from {pick.reviews} {pick.reviews === 1 ? "review" : "reviews"}</span>}
    </span>
  );
}

/** One pick in a list. */
export function PickTile({ pick }: { pick: Pick }) {
  const kind = kindOf(pick.kind);
  return (
    <li>
      <Link href={`/picks/${pick.id}`} className="group block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photoOf(pick)} alt="" loading="lazy" decoding="async" className="aspect-[4/3] w-full rounded-xl bg-sandstone-200 object-cover" />
        <h3 className="mt-3 break-words text-2xl leading-tight text-navy-900 underline-offset-4 group-hover:underline">{pick.name}</h3>
        <p className="mt-1 flex items-center gap-1.5 text-ink-soft"><Icon name={kind.icon} className="h-4 w-4" /> {[kind.one, pick.area, pick.city].filter(Boolean).join(" · ")}</p>
        <p className="mt-2 line-clamp-2 break-words text-base leading-snug text-ink">{pick.why}</p>
        {(pick.price || pick.seasons?.length > 0) && <p className="mt-1 text-ink-soft">{[pick.price, ...seasonWords(pick)].filter(Boolean).join(" · ")}</p>}
        <p className="mt-2"><Support pick={pick} /></p>
      </Link>
    </li>
  );
}

export const PICK_GRID = "grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3";
