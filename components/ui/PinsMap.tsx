"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef } from "react";
import type { Coordinates } from "@/types/place";

export interface MapPin extends Coordinates {
  name: string;
  href?: string;
  photo?: string;
  /** Shown inside the pin, such as the stop's number. */
  label?: string;
}

/** Pins on a street map. A tap on one shows its name and a link. `line` joins them in order, along the given road when it is one. */
export default function PinsMap({ pins, line = false, me, className = "h-[28rem]" }: { pins: MapPin[]; line?: boolean | [number, number][]; me?: Coordinates | null; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const dot = useRef<{ move: (at: Coordinates) => void } | null>(null);
  const key = JSON.stringify([pins, line]);
  useEffect(() => {
    let gone = false;
    let close = () => {};
    const [list, way] = JSON.parse(key) as [MapPin[], boolean | [number, number][]];
    void import("maplibre-gl").then(({ Map, Marker, Popup, LngLatBounds }) => {
      if (gone || !box.current || !list.length) return;
      const bounds = list.reduce((b, p) => b.extend([p.lng, p.lat]), new LngLatBounds());
      const m = new Map({
        container: box.current, style: `https://tiles.openfreemap.org/styles/${document.documentElement.dataset.theme === "dark" ? "dark" : "liberty"}`,
        bounds, fitBoundsOptions: { padding: 56, maxZoom: 16 }, dragRotate: false, attributionControl: { compact: true },
      });
      close = () => m.remove();
      for (const p of list) {
        const card = document.createElement("div");
        card.className = "text-base text-[#0f1730]";
        if (p.photo) {
          const img = document.createElement("img");
          img.src = p.photo;
          img.alt = "";
          img.className = "mb-2 h-24 w-40 rounded object-cover";
          card.append(img);
        }
        const name = document.createElement(p.href ? "a" : "p");
        name.textContent = p.name;
        name.className = "font-semibold";
        if (name instanceof HTMLAnchorElement) {
          name.href = p.href!;
          name.classList.add("underline");
        }
        card.append(name);
        let element: HTMLElement | undefined;
        if (p.label) {
          element = document.createElement("div");
          element.textContent = p.label;
          element.className = "grid h-9 w-9 place-items-center rounded-full border-2 border-white bg-[#b3141f] font-bold text-white";
        }
        const pin = new Marker(element ? { element } : { color: "#b3141f" }).setLngLat([p.lng, p.lat]).setPopup(new Popup({ offset: 28 }).setDOMContent(card)).addTo(m);
        pin.getElement().setAttribute("aria-label", p.name);
      }
      if (way && list.length > 1) {
        m.on("load", () => {
          m.addSource("way", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: Array.isArray(way) ? way : list.map((p) => [p.lng, p.lat]) } } });
          m.addLayer({ id: "way", type: "line", source: "way", paint: { "line-color": "#b3141f", "line-width": 4, ...(Array.isArray(way) ? {} : { "line-dasharray": [2, 2] }) } });
        });
      }
      let here: InstanceType<typeof Marker> | null = null;
      dot.current = { move: (at) => (here ??= new Marker({ color: "#0b4fa8" }).setLngLat([at.lng, at.lat]).addTo(m)).setLngLat([at.lng, at.lat]) };
    }).catch(() => {});
    return () => {
      gone = true;
      dot.current = null;
      close();
    };
  }, [key]);
  useEffect(() => {
    if (me) dot.current?.move(me);
  }, [me]);
  return <div ref={box} role="application" aria-label={`Map of ${pins.length} places`} className={`w-full overflow-hidden rounded-xl border border-sandstone-300 bg-sandstone-100 ${className}`} />;
}
