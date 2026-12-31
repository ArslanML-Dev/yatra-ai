"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { Skeleton } from "@/components/ui/Skeleton";
import { KINDS, photoOf, type Pick, type PickKind } from "../lib/pick";
import { PICK_GRID, PickTile } from "./PickTile";

const PinsMap = dynamic(() => import("@/components/ui/PinsMap"), { ssr: false, loading: () => <Skeleton className="h-[28rem] w-full rounded-xl" /> });
const SELECT = "min-h-12 rounded-xl border border-sandstone-300 bg-white px-4 text-lg text-navy-900";

/** Every place travellers added: by city and kind, as a list or on a map. */
export function PicksBrowse({ picks }: { picks: Pick[] | null }) {
  const [city, setCity] = useState("");
  const [kind, setKind] = useState<PickKind | "">("");
  const [map, setMap] = useState(false);
  const cities = [...new Map((picks ?? []).map((p) => [p.cityId, p.city]))].sort((a, b) => a[1].localeCompare(b[1]));
  const shown = (picks ?? []).filter((p) => (!city || p.cityId === city) && (!kind || p.kind === kind));
  const verified = shown.filter((p) => p.listed);
  const fresh = shown.filter((p) => !p.listed);

  if (!picks?.length) {
    return <p className="mt-10 max-w-xl text-lg text-ink-soft">{picks === null ? "These can't be loaded right now. Try again in a minute." : "Nobody has added a place yet. Yours could be the first."}</p>;
  }
  return (
    <>
      <div className="mt-10 flex flex-wrap items-center gap-3">
        <select aria-label="City" value={city} onChange={(e) => setCity(e.target.value)} className={SELECT}>
          <option value="">Every city</option>
          {cities.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
        <select aria-label="Kind of place" value={kind} onChange={(e) => setKind(e.target.value as PickKind | "")} className={SELECT}>
          <option value="">Every kind</option>
          {KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
        </select>
        <button type="button" aria-pressed={map} onClick={() => setMap(!map)} className="min-h-12 rounded-xl border-2 border-navy-900 px-5 text-lg font-semibold text-navy-900">{map ? "Show as a list" : "Show on a map"}</button>
      </div>
      {shown.length === 0 && <p className="mt-6 text-lg text-ink-soft">Nothing like that here yet. <Link href="/picks/add" className="font-semibold text-navy-900 underline underline-offset-4">Add one you know</Link>.</p>}
      {map && shown.length > 0 ? (
        <div className="mt-6"><PinsMap pins={shown.map((p) => ({ lat: p.lat, lng: p.lng, name: p.name, href: `/picks/${p.id}`, photo: photoOf(p) }))} /></div>
      ) : (
        [{ id: "loved", title: "Verified by travellers", list: verified, note: "At least five travellers back each of these." }, { id: "fresh", title: "New from travellers", list: fresh, note: "Yatranama has not checked the details of these. Been to one? Like it or write a review." }].map((s) => s.list.length > 0 && (
          <section key={s.id} aria-labelledby={s.id} className="mt-12">
            <h2 id={s.id} className="text-[clamp(1.9rem,5vw,2.8rem)] leading-[1.05] text-navy-900">{s.title}</h2>
            <p className="mt-2 text-lg text-ink-soft">{s.note}</p>
            <ul className={`mt-6 ${PICK_GRID}`}>{s.list.map((p) => <PickTile key={p.id} pick={p} />)}</ul>
          </section>
        ))
      )}
    </>
  );
}
