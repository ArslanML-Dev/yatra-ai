"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useEffect, useState } from "react";
import type { Coordinates } from "@/types/place";
import { fetchDayLegs, straightLineLegs, type Leg } from "./osrm";

export interface DayLegs {
  walk: Leg[];
  drive: Leg[];
}

/** Walking + driving legs between a day's consecutive stops. Starts with
 * straight-line estimates, then swaps in OSRM road routes when they load. */
export function useDayLegs(points: Coordinates[]): DayLegs {
  const key = points.map((p) => `${p.lat},${p.lng}`).join(";");
  const [routed, setRouted] = useState<{ key: string; legs: DayLegs } | null>(null);

  useEffect(() => {
    if (!key) return;
    const pts = key.split(";").map((s) => {
      const [lat, lng] = s.split(",").map(Number);
      return { lat, lng };
    });
    let cancelled = false;
    Promise.all([fetchDayLegs(pts, "walk"), fetchDayLegs(pts, "drive")]).then(([walk, drive]) => {
      if (!cancelled) setRouted({ key, legs: { walk, drive } });
    });
    return () => {
      cancelled = true;
    };
  }, [key]);

  if (routed?.key === key) return routed.legs;
  return { walk: straightLineLegs(points, "walk"), drive: straightLineLegs(points, "drive") };
}
