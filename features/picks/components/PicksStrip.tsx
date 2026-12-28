// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import Link from "next/link";
import { listPicks } from "@/lib/db/picks-db";
import type { PickKind } from "../lib/pick";
import { PICK_GRID, PickTile } from "./PickTile";

const TITLE: Record<PickKind, string> = {
  food: "Food travellers love",
  shop: "Shops travellers love",
  stay: "Stays travellers love",
  place: "Places travellers love",
};

/**
 * On Yatranama's own pages: picks of this kind that earned their place, kept apart
 * from the places we checked ourselves, and a way to add one.
 */
export async function PicksStrip({ kind, city = "lucknow" }: { kind: PickKind; city?: string }) {
  const picks = ((await listPicks()) ?? []).filter((p) => p.listed && p.cityId === city && p.kind === kind).slice(0, 6);
  return (
    <section aria-labelledby="picks-strip" className="mx-auto max-w-7xl px-4 py-12 text-center sm:px-6">
      <h2 id="picks-strip" className="section-title">{picks.length ? TITLE[kind] : "Liked somewhere we don't have?"}</h2>
      <p className="mx-auto mt-3 max-w-xl text-lg text-ink-soft">
        {picks.length ? "Added by travellers and backed by other travellers' likes and reviews. Yatranama has not checked their details itself." : "Add it with a photo. If other travellers like it too, it joins the listings here."}
      </p>
      {picks.length > 0 && <ul className={`mt-8 text-left ${PICK_GRID}`}>{picks.map((p) => <PickTile key={p.id} pick={p} />)}</ul>}
      <p className="mt-6 flex flex-wrap justify-center gap-x-8 gap-y-2 text-lg font-semibold">
        <Link href="/picks/add" className="inline-flex min-h-11 items-center text-saffron-600 underline underline-offset-4">Add a place you liked</Link>
        <Link href="/picks" className="inline-flex min-h-11 items-center text-saffron-600 underline underline-offset-4">See all traveller picks</Link>
      </p>
    </section>
  );
}
