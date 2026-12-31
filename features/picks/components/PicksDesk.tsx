"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { useCallback, useEffect, useState } from "react";
import { decideOnPick, readPickQueue, type PickQueue } from "@/features/account/lib/supabase-auth";
import { HoldButton } from "@/components/ui/HoldButton";
import { toast } from "@/components/ui/Toasts";
import { REASONS, byLine, kindOf } from "../lib/pick";

const reasonText = (ids: string[]) => [...new Set(ids)].map((id) => REASONS.find((r) => r.id === id)?.label ?? id).join(". ");
const KEEP = "min-h-11 rounded-lg bg-navy-900 px-5 font-semibold text-ivory";
const REMOVE = "min-h-11 rounded-lg border border-red-700 px-5 font-semibold text-red-700";

/** For the owner, on /dashboard: check new places, answer reports, remove what shouldn't be there. */
export function PicksDesk() {
  const [queue, setQueue] = useState<PickQueue | null | "loading">("loading");
  const load = useCallback(() => readPickQueue().then(setQueue), []);
  useEffect(() => {
    void load();
  }, [load]);

  async function decide(id: string, keep: boolean, done: string, review?: string) {
    if (await decideOnPick(id, keep, review)) toast(done);
    else toast("That wasn't saved. Try again.", { bad: true });
    await load();
  }

  if (queue === "loading") return null;
  return (
    <section aria-labelledby="picks-desk" className="mt-4 rounded-xl border border-sandstone-200 bg-white p-4 sm:p-5">
      <h2 id="picks-desk" className="font-display text-h4 text-navy-900">Traveller picks</h2>
      {!queue ? (
        <p className="mt-2 text-ink-soft">These couldn&rsquo;t be loaded. Reload the page to try again.</p>
      ) : (
        <>
          <p className="mt-1 text-ink-soft">
            {queue.waiting === 0 ? "Nothing is waiting for you." : `${queue.waiting} waiting for you.`} Approve one if the place is real, the photo is decent and nobody&rsquo;s private details show. Likes and reviews do the rest.
          </p>
          <ul className="divide-y divide-sandstone-200">
            {queue.picks.map((p) => (
              <li key={p.id} className="grid gap-4 py-5 sm:grid-cols-[16rem_1fr]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {p.photo && <img src={`data:image/jpeg;base64,${p.photo}`} alt={`Photo sent for ${p.name}`} className="w-full rounded-lg" />}
                <div className="min-w-0">
                  <h3 className="break-words text-xl text-navy-900">{p.name}</h3>
                  <p className="text-ink-soft">{[kindOf(p.kind).one, p.area, `${p.city}, ${p.region}`, byLine(p)].filter(Boolean).join(". ")}.</p>
                  <p className="mt-2 break-words text-ink">{p.why}</p>
                  <a href={`https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lng}#map=18/${p.lat}/${p.lng}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-saffron-600 underline">See the spot on a map</a>
                  {p.reports.length > 0 && <p className="font-semibold text-red-700">Reported by {p.reports.length}: {reasonText(p.reports)}</p>}
                  <div className="mt-2 flex flex-wrap gap-3">
                    <button type="button" onClick={() => void decide(p.id, true, `${p.name} is on Yatranama`)} className={KEEP}>{p.reports.length ? "Keep it" : "Approve"}</button>
                    <HoldButton label={`Remove ${p.name}`} onHeld={() => void decide(p.id, false, `${p.name} is removed`)} className={REMOVE}>Remove</HoldButton>
                  </div>
                </div>
              </li>
            ))}
            {queue.reviews.map((r) => (
              <li key={r.id} className="py-5">
                <p className="text-ink-soft">Reported review of {r.name}, {r.stars} of 5{r.hidden ? ", hidden for now" : ""}</p>
                <p className="mt-1 break-words text-ink">{r.words}</p>
                <p className="font-semibold text-red-700">{reasonText(r.reports)}</p>
                <div className="mt-2 flex flex-wrap gap-3">
                  <button type="button" onClick={() => void decide(r.pick, true, "The review stays", r.id)} className={KEEP}>Keep it</button>
                  <button type="button" onClick={() => void decide(r.pick, false, "The review is hidden", r.id)} className={REMOVE}>Hide it</button>
                </div>
              </li>
            ))}
          </ul>
          {queue.live.length > 0 && (
            <details className="mt-3 border-t border-sandstone-200 pt-2">
              <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-navy-900">On Yatranama now ({queue.live.length})</summary>
              <ul className="divide-y divide-sandstone-200">
                {queue.live.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
                    <a href={`/picks/${p.id}`} className="min-w-0 break-words text-ink underline">{p.name}</a>
                    <span className="flex items-center gap-3 text-ink-soft">
                      {p.likes} likes{p.listed ? ", in the listings" : ""}
                      <HoldButton label={`Remove ${p.name}`} onHeld={() => void decide(p.id, false, `${p.name} is removed`)} className={REMOVE}>Remove</HoldButton>
                    </span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}
    </section>
  );
}
