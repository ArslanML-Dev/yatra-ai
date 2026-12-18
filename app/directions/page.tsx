// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { parseLatLng } from "@/lib/geo/directions-url";
import { DirectionsView } from "@/features/transport/directions/DirectionsView";

export const metadata: Metadata = {
  title: "Directions — Yatra AI",
  description: "Road route, travel time and fair fares on Yatra's own map.",
  robots: { index: false },
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function DirectionsPage({ searchParams }: Props) {
  const params = await searchParams;
  const to = parseLatLng(one(params.to));
  if (!to) notFound();
  const name = (one(params.name) ?? "Your destination").slice(0, 80);
  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <DirectionsView to={to} from={parseLatLng(one(params.from))} name={name} mode={one(params.mode) === "walk" ? "walk" : "drive"} />
    </div>
  );
}
