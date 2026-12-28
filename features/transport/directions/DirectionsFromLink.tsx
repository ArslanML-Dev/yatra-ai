"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { useSearchParams } from "next/navigation";
import { parseLatLng } from "@/lib/geo/directions-url";
import { DirectionsView } from "./DirectionsView";
import type { Spot } from "./SpotField";

function spotFrom(at: string | null, name: string | null, fallback: string): Spot | null {
  const coordinates = parseLatLng(at ?? undefined);
  return coordinates && { name: (name || fallback).slice(0, 80), coordinates };
}

/** The route map, with the two ends the link carries: /directions?to=lat,lng&name=… */
export function DirectionsFromLink({ spots }: { spots: Spot[] }) {
  const link = useSearchParams();
  const to = spotFrom(link.get("to"), link.get("name"), "Your destination");
  const from = spotFrom(link.get("from"), link.get("fromName"), "Your previous stop");
  const mode = link.get("mode") === "walk" ? "walk" : "drive";
  return <DirectionsView key={JSON.stringify([to, from, mode])} to={to} from={from} mode={mode} spots={spots} />;
}
