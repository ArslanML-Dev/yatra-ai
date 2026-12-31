"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import Link from "next/link";
import { HoldButton } from "@/components/ui/HoldButton";
import { toast } from "@/components/ui/Toasts";
import { levelOf } from "../lib/pick";
import { reloadMine, send, useMyPicks } from "../lib/use-picks";

const STATE = { waiting: "Being checked", live: "On Yatranama", removed: "Not accepted, so it isn't shown" } as const;

/** What this traveller added, and where each one stands. Nothing when they have added none. */
export function MyPicks() {
  const mine = useMyPicks();
  if (!mine?.added.length) return null;
  const level = levelOf(mine.points ?? 0);

  async function takeBack(id: string, name: string) {
    const res = await send({ action: "take-back", id });
    if (!res.ok) return toast(res.error, { bad: true });
    await reloadMine();
    toast(`${name} and its photo are deleted`);
  }

  return (
    <section aria-labelledby="my-picks" className="mt-14">
      <h2 id="my-picks" className="text-3xl text-navy-900">Places you added</h2>
      <p className="mt-1 text-lg text-ink-soft">You are a {level.name}, with {mine.points ?? 0} points.{level.next ? ` The next level is at ${level.next}.` : ""}</p>
      <ul className="mt-4 divide-y divide-sandstone-300 border-y border-sandstone-300">
        {mine.added.map((p) => (
          <li key={p.id} className="flex items-center gap-4 py-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {p.state !== "removed" && <img src={`/api/picks/photo?id=${p.id}&mine=1`} alt="" className="h-16 w-16 shrink-0 rounded-lg bg-sandstone-200 object-cover" />}
            <div className="min-w-0 flex-1">
              <p className="break-words text-lg font-semibold text-navy-900">{p.state === "live" ? <Link href={`/picks/${p.id}`} className="underline underline-offset-4">{p.name}</Link> : p.name}</p>
              <p className="text-ink-soft">{p.state === "live" && p.listed ? "Verified by travellers" : STATE[p.state]}</p>
            </div>
            {p.state !== "removed" && (
              <HoldButton label={`Delete ${p.name}`} onHeld={() => void takeBack(p.id, p.name)} className="min-h-11 shrink-0 rounded-lg border border-sandstone-300 px-4 font-semibold text-ink-soft">Delete</HoldButton>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
