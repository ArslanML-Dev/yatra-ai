"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Skeleton } from "@/components/ui/Skeleton";
import { contactsStore, senderNameStore, smsLink } from "@/features/emergency/lib/emergency-storage";
import { useWalk, type WalkFix } from "@/features/itinerary/trip/use-walk";
import { bearingDeg } from "@/lib/geo/flyover";
import { haversineDistanceKm } from "@/lib/geo/distance";
import { formatDistanceKm } from "@/lib/geo/format-distance";
import { onMap, saveForLater, walkPack, type WalkStop } from "./pack";

const PinsMap = dynamic(() => import("@/components/ui/PinsMap"), { ssr: false, loading: () => <Skeleton className="h-[24rem] w-full rounded-xl" /> });
const WINDS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
/** Close enough to count as there. */
const THERE_KM = 0.06;
const button = "inline-flex min-h-12 items-center justify-center rounded-xl bg-navy-900 px-6 text-lg font-semibold text-ivory";
const plain = "inline-flex min-h-12 items-center rounded-xl border-2 border-navy-900 px-5 text-lg font-semibold text-navy-900";

/** The saved day on a map, with the next stop and an SOS text. All of it works with no signal once saved. */
export function WalkDay() {
  const pack = useSyncExternalStore(walkPack.subscribe, walkPack.get, walkPack.getServer);
  const contacts = useSyncExternalStore(contactsStore.subscribe, contactsStore.get, contactsStore.getServer);
  const me = useSyncExternalStore(senderNameStore.subscribe, senderNameStore.get, senderNameStore.getServer);
  const [walking, setWalking] = useState(false);
  const [fix, setFix] = useState<WalkFix | null>(null);
  const [kept, setKept] = useState<"" | "saving" | "yes" | "no">("");
  const next = pack?.stops.findIndex((s) => !s.done) ?? -1;

  const set = (i: number, done: boolean) => pack && walkPack.set({ ...pack, stops: pack.stops.map((s, n) => (n === i ? { ...s, done } : s)) });
  const wrong = useWalk(walking, (f) => {
    setFix(f);
    const to = pack?.stops[next];
    if (to?.lat !== undefined && f.accuracyM < 100 && haversineDistanceKm(f.at, { lat: to.lat, lng: to.lng! }) < THERE_KM) set(next, true);
  });

  const title = pack?.title;
  useEffect(() => {
    const now = walkPack.get();
    if (!title || !now || !navigator.onLine) return;
    const save = async () => {
      setKept("saving");
      // The worker has to be running before the pieces are fetched, or nobody keeps them.
      await Promise.race([navigator.serviceWorker?.ready, new Promise((r) => setTimeout(r, 4000))]);
      setKept((await saveForLater(now)) ? "yes" : "no");
    };
    void save();
  }, [title]);

  if (!pack) return <p className="mt-8 text-lg text-ink">No day is saved yet. Make a trip on <Link href="/ask" className="font-semibold underline underline-offset-4">Any city</Link> and tap “Walk this day”.</p>;

  const to: WalkStop | undefined = pack.stops[next];
  const spots = onMap(pack.stops);
  const away = fix && to?.lat !== undefined ? { km: haversineDistanceKm(fix.at, { lat: to.lat, lng: to.lng! }), wind: WINDS[Math.round(bearingDeg([fix.at.lng, fix.at.lat], [to.lng!, to.lat]) / 45) % 8] } : null;
  const spot = fix?.at ?? (to?.lat !== undefined ? { lat: to.lat, lng: to.lng! } : null);
  const help = `SOS. ${me || "I"} ${me ? "needs" : "need"} help. ${spot ? `${fix ? "I am at" : "I was going to"} https://maps.google.com/?q=${spot.lat.toFixed(5)},${spot.lng.toFixed(5)}` : `I was on a walk: ${pack.title}`}. Call me, or call 112.`;

  return (
    <>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <p className="min-w-0 break-words text-xl text-navy-900">{pack.title}</p>
        {contacts.length ? <a href={smsLink(contacts.map((c) => c.phone), help)} className="inline-flex min-h-12 items-center rounded-xl bg-[#b3141f] px-6 text-lg font-bold text-[#fff]">SOS by SMS</a>
          : <Link href="/sos" className="inline-flex min-h-12 items-center rounded-xl bg-[#b3141f] px-6 text-lg font-bold text-[#fff]">Set up SOS by SMS</Link>}
      </div>
      <p role="status" className="mt-1 text-ink-soft">
        {{ "": "", saving: "Saving the map to your phone…", yes: "Saved. This page works with no signal.", no: "The list works with no signal. The map couldn't be saved, so open this page once more while you have signal." }[kept]}
      </p>
      {spots.length > 0 && <div className="mt-4"><PinsMap className="h-[24rem]" pins={spots.map((s) => ({ lat: s.lat, lng: s.lng, name: s.name, label: String(pack.stops.indexOf(s) + 1) }))} line={pack.road ?? true} me={fix?.at} /></div>}

      <section aria-label="Next stop" className="mt-6">
        {to ? (
          <>
            <p className="font-semibold text-saffron-600">Next stop{away && `, ${formatDistanceKm(away.km)} to the ${away.wind}`}</p>
            <h2 className="mt-1 break-words text-3xl leading-tight text-navy-900">{to.name}</h2>
            <p className="mt-1 text-lg text-ink">{to.note}</p>
            {to.lat === undefined && <p className="mt-1 text-ink-soft">We don&rsquo;t have its exact spot. Ask for it by name.</p>}
          </>
        ) : <h2 className="text-3xl text-navy-900">That was the last stop. Safe journey home.</h2>}
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" aria-pressed={walking} onClick={() => { setWalking(!walking); setFix(null); }} className={button}>{walking ? "Stop sharing my location" : "Walk with me"}</button>
          {to && <button type="button" onClick={() => set(next, true)} className={plain}>I&rsquo;m here</button>}
        </div>
        <p role={wrong ? "alert" : undefined} className="mt-3 text-ink-soft">{wrong ?? "Your location is used only while you walk, and stays on this phone."}</p>
      </section>

      <ol className="mt-8 divide-y divide-sandstone-200 border-y border-sandstone-200">
        {pack.stops.map((s, i) => (
          <li key={i}>
            <label className="flex min-h-14 cursor-pointer items-center gap-4 py-2 text-lg">
              <input type="checkbox" checked={Boolean(s.done)} onChange={(e) => set(i, e.target.checked)} className="h-6 w-6 shrink-0 accent-[var(--color-navy-900)]" />
              <span className="w-14 shrink-0 tabular-nums text-ink-soft">{s.time}</span>
              <span className={`min-w-0 break-words ${s.done ? "text-ink-soft line-through" : "text-navy-900"}`}>{i + 1}. {s.name}</span>
            </label>
          </li>
        ))}
      </ol>
    </>
  );
}
