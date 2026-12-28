"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useEffectEvent, useRef } from "react";
import type { Map as MlMap } from "maplibre-gl";
import type { Coordinates } from "@/types/place";
import { Icon } from "@/components/ui/Icon";

const HAZRATGANJ: Coordinates = { lat: 26.8505, lng: 80.9465 };

/** A map that moves under a fixed pin, as in a cab app. `spot` moves it from outside. */
export default function PinMap({ spot, onMove }: { spot: Coordinates | null; onMove: (at: Coordinates) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MlMap | null>(null);
  const start = useRef(spot);
  const moved = useEffectEvent(onMove);

  useEffect(() => {
    let gone = false;
    void import("maplibre-gl").then(({ Map }) => {
      if (gone || !box.current) return;
      const from = start.current ?? HAZRATGANJ;
      const dark = document.documentElement.dataset.theme === "dark";
      const m = new Map({
        container: box.current,
        style: `https://tiles.openfreemap.org/styles/${dark ? "dark" : "liberty"}`,
        center: [from.lng, from.lat],
        zoom: start.current ? 17 : 13,
        cooperativeGestures: false,
        dragRotate: false,
        attributionControl: { compact: true },
      });
      // Only the traveller's own moves choose a spot, not the ones made here.
      m.on("moveend", (e) => {
        if (!e.originalEvent) return;
        const c = m.getCenter();
        moved({ lat: c.lat, lng: c.lng });
      });
      map.current = m;
    }).catch(() => {});
    return () => {
      gone = true;
      map.current?.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    if (!spot) return;
    start.current = spot;
    const m = map.current;
    const c = m?.getCenter();
    if (m && c && Math.abs(c.lat - spot.lat) + Math.abs(c.lng - spot.lng) > 1e-6) m.jumpTo({ center: [spot.lng, spot.lat], zoom: 17 });
  }, [spot]);

  return (
    <div className="relative h-64 overflow-hidden rounded-xl border border-sandstone-300 bg-sandstone-100">
      <div ref={box} role="application" aria-label="Map. Move it until the pin is on the place." className="h-full w-full" />
      <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full text-[#b3141f]">
        <Icon name="pin" className="h-10 w-10 [filter:drop-shadow(0_1px_1px_#fff)]" />
      </span>
    </div>
  );
}
