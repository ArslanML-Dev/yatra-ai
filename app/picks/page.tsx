// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Metadata } from "next";
import Link from "next/link";
import { WorldHead } from "@/components/world/WorldHead";
import { listPicks } from "@/lib/db/picks-db";
import { MyPicks } from "@/features/picks/components/MyPicks";
import { PICK_GRID, PickTile } from "@/features/picks/components/PickTile";

export const metadata: Metadata = {
  title: "Traveller picks — Yatranama",
  description: "Small shops, food stalls, stays and corners that travellers liked and added themselves. Add yours with a photo.",
};

const STEPS = [
  { title: "Add it", text: "A photo, its name, what you liked and where it is. It takes about a minute." },
  { title: "We look at it", text: "A person looks at every new place first, to keep out anything rude, private or fake." },
  { title: "Travellers decide", text: "With 5 likes and 3 good reviews it moves into Yatranama's main listings. If people stop liking it, it moves back." },
];

export default async function PicksPage() {
  const picks = await listPicks();
  const loved = picks?.filter((p) => p.listed) ?? [];
  const fresh = picks?.filter((p) => !p.listed) ?? [];

  return (
    <>
      <WorldHead world="nearby" title="Traveller picks" hi="मुसाफ़िरों की पसंद">
        The chai stall, the tiny shop, the quiet room upstairs. Travellers add what they liked, and other travellers back it.
      </WorldHead>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 md:py-12">
        <Link href="/picks/add" className="flex min-h-14 w-full items-center justify-center rounded-xl bg-navy-900 px-8 text-xl font-semibold text-ivory sm:inline-flex sm:w-auto">Add a place you liked</Link>
        <MyPicks />

        {loved.length > 0 && (
          <section aria-labelledby="loved" className="mt-14">
            <h2 id="loved" className="text-[clamp(1.9rem,5vw,2.8rem)] leading-[1.05] text-navy-900">Loved by travellers</h2>
            <p className="mt-2 text-lg text-ink-soft">These earned enough likes and reviews to join the main listings.</p>
            <ul className={`mt-6 ${PICK_GRID}`}>{loved.map((p) => <PickTile key={p.id} pick={p} />)}</ul>
          </section>
        )}

        <section aria-labelledby="fresh" className="mt-14">
          <h2 id="fresh" className="text-[clamp(1.9rem,5vw,2.8rem)] leading-[1.05] text-navy-900">New from travellers</h2>
          {fresh.length > 0 ? (
            <>
              <p className="mt-2 text-lg text-ink-soft">Yatranama has not checked the details of these. Been to one? Like it or write a review.</p>
              <ul className={`mt-6 ${PICK_GRID}`}>{fresh.map((p) => <PickTile key={p.id} pick={p} />)}</ul>
            </>
          ) : (
            <p className="mt-2 max-w-xl text-lg text-ink-soft">
              {picks === null ? "These can't be loaded right now. Try again in a minute." : loved.length ? "Nothing new at the moment. Yours could be next." : "Nobody has added a place yet. Yours could be the first."}
            </p>
          )}
        </section>

        <section aria-labelledby="how" className="mt-16">
          <h2 id="how" className="text-[clamp(1.9rem,5vw,2.8rem)] leading-[1.05] text-navy-900">How a place gets in</h2>
          <ol className="mt-6 grid gap-8 md:grid-cols-3">
            {STEPS.map((s) => (
              <li key={s.title} className="border-t-2 border-navy-900 pt-4">
                <h3 className="text-2xl text-navy-900">{s.title}</h3>
                <p className="mt-2 text-lg leading-snug text-ink-soft">{s.text}</p>
              </li>
            ))}
          </ol>
          <p className="mt-6 max-w-2xl text-ink-soft">
            To keep it fair, only likes and reviews from accounts with Google or a confirmed email, at least a day old, count towards the listings.
          </p>
        </section>

        <section aria-labelledby="owners" className="mt-16 max-w-2xl">
          <h2 id="owners" className="text-[clamp(1.9rem,5vw,2.8rem)] leading-[1.05] text-navy-900">Do you run a small place?</h2>
          <p className="mt-3 text-lg leading-relaxed text-ink">
            A bazaar brings people past every shop in it. Yatranama can do that for a stall with no website. Add your place, tick that it is yours, and let your customers speak for it. It is free, and likes can&rsquo;t be bought.
          </p>
        </section>
      </div>
    </>
  );
}
