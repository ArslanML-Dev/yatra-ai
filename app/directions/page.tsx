// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Metadata } from "next";
import { parseLatLng } from "@/lib/geo/directions-url";
import { LUCKNOW_METRO_RED_LINE } from "@/lib/data/metro-stations.lucknow";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { DirectionsView } from "@/features/transport/directions/DirectionsView";
import type { Spot } from "@/features/transport/directions/SpotField";

export const metadata: Metadata = {
  title: "Route map — Yatra AI",
  description: "Find the way between any two places in India and navigate live. In Lucknow, compare road, metro and walking with fair fares.",
  robots: { index: false },
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

function spotFrom(at: string | undefined, name: string | undefined, fallback: string): Spot | null {
  const coordinates = parseLatLng(at);
  return coordinates && { name: (name || fallback).slice(0, 80), coordinates };
}

export default async function DirectionsPage({ searchParams }: Props) {
  const params = await searchParams;
  const to = spotFrom(one(params.to), one(params.name), "Your destination");
  const from = spotFrom(one(params.from), one(params.fromName), "Your previous stop");
  const mode = one(params.mode) === "walk" ? "walk" : "drive";
  const places = await getPlaceProvider("lucknow").getAllPlaces("lucknow");
  const spots: Spot[] = [
    ...places.map((p) => ({ name: p.name, coordinates: p.coordinates })),
    ...LUCKNOW_METRO_RED_LINE.map((s) => ({ name: `${s.name} metro station`, coordinates: { lat: s.lat, lng: s.lng } })),
  ];
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 md:py-10">
      <span hidden data-world="travel" />
      <DirectionsView key={JSON.stringify([to, from, mode])} to={to} from={from} mode={mode} spots={spots} />
    </div>
  );
}
