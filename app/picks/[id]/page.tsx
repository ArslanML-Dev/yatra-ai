// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MapThumb } from "@/components/ui/MapThumb";
import { Icon } from "@/components/ui/Icon";
import { isDeviceId as isId } from "@/lib/db/preferences-db";
import { readPick } from "@/lib/db/picks-db";
import { buildDirectionsHref } from "@/lib/geo/directions-url";
import { PickActions } from "@/features/picks/components/PickActions";
import { byLine, kindOf, photoOf } from "@/features/picks/lib/pick";

type Props = { params: Promise<{ id: string }> };

const find = async (params: Props["params"]) => {
  const { id } = await params;
  return isId(id) ? readPick(id) : null;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const pick = await find(params).catch(() => null);
  if (!pick) return { title: "Traveller picks — Yatranama" };
  // Search engines get a pick once travellers have backed it.
  return { title: `${pick.name}, ${pick.city} — Yatranama`, description: pick.why, robots: pick.listed ? undefined : { index: false }, openGraph: { images: [photoOf(pick)] } };
}

export default async function PickPage({ params }: Props) {
  const pick = await find(params);
  if (!pick) notFound();
  const kind = kindOf(pick.kind);
  const at = { lat: pick.lat, lng: pick.lng };

  return (
    <article className="mx-auto max-w-6xl gap-10 px-4 py-6 sm:px-6 md:py-10 lg:grid lg:grid-cols-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photoOf(pick)} alt={`${pick.name}, photo by the traveller who added it`} className="aspect-[4/3] w-full self-start rounded-xl bg-sandstone-200 object-cover lg:sticky lg:top-28" />
      <div className="mt-6 min-w-0 lg:mt-0">
        <p className="flex items-center gap-2 text-lg text-ink-soft"><Icon name={kind.icon} /> {[kind.one, pick.area, pick.city].filter(Boolean).join(" · ")}</p>
        <h1 className="mt-1 break-words text-[clamp(2.1rem,7vw,3.2rem)] leading-[1.05] text-navy-900">{pick.name}</h1>
        <p className="mt-4 break-words text-xl leading-snug text-ink">{pick.why}</p>
        <p className="mt-2 text-ink-soft">{byLine(pick)}. Yatranama has not checked the details, so ask about hours and prices before you go.</p>
        <Link href={buildDirectionsHref(at, undefined, "driving", pick.name)} className="mt-6 flex items-center gap-4 rounded-xl border border-sandstone-300 bg-white p-3">
          <MapThumb at={at} label={pick.name} />
          <span className="text-lg font-semibold text-navy-900 underline underline-offset-4">Get directions</span>
        </Link>
        <PickActions pick={pick} />
      </div>
    </article>
  );
}
