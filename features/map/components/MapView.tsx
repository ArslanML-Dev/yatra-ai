"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import type { Map as MlMap, Marker, Popup } from "maplibre-gl";
import type { Coordinates, Place, PlaceCategory } from "@/types/place";
import type { EssentialCategory, EssentialPOI } from "@/types/essentials";
import { formatCategoryLabel, formatEssentialCategoryLabel } from "@/lib/utils/format";
import { buildDirectionsHref } from "@/lib/geo/directions-url";
import type { IconName } from "@/components/ui/icon-paths";
import { ICON_PATHS } from "@/components/ui/icon-paths";

/**
 * The app's 2D map: MapLibre with OpenFreeMap's free vector styles (crisp
 * at any zoom, a light and a dark look that follow the site theme), colour
 * badges per category, and a compact attribution button instead of a
 * credits line.
 */

const STYLE = {
  light: "https://tiles.openfreemap.org/styles/liberty",
  dark: "https://tiles.openfreemap.org/styles/dark",
};

const PLACE_BADGE: Record<PlaceCategory, { color: string; icon: IconName }> = {
  heritage: { color: "#b5651d", icon: "monument" },
  food: { color: "#c2410c", icon: "food" },
  shopping: { color: "#9d3b8a", icon: "bag" },
  parks: { color: "#2f7a4f", icon: "tree" },
  riverfront_evening: { color: "#24407a", icon: "sunset" },
  culture: { color: "#3b4f8f", icon: "masks" },
  transport: { color: "#3e4c59", icon: "metro" },
};

const ESSENTIAL_BADGE: Record<EssentialCategory, { color: string; icon: IconName }> = {
  hospital: { color: "#dc2626", icon: "hospital" },
  pharmacy: { color: "#059669", icon: "pill" },
  grocery: { color: "#ca8a04", icon: "cart" },
  food: { color: "#c2410c", icon: "food" },
  atm: { color: "#2563eb", icon: "card" },
  toilet: { color: "#64748b", icon: "toilet" },
  police: { color: "#1e3a8a", icon: "shield" },
  mall: { color: "#9d3b8a", icon: "mall" },
  shop: { color: "#db2777", icon: "shop" },
  gym: { color: "#7c3aed", icon: "gym" },
  hotel: { color: "#0f766e", icon: "bed" },
  kids: { color: "#0891b2", icon: "wheel" },
};

export interface MapPin {
  coordinates: Coordinates;
  label: string;
}

interface MapViewProps {
  places: Place[];
  center: Coordinates;
  highlightPlaceId?: string;
  essentials?: EssentialPOI[];
  /** A single live point (you, or a traveller's SOS position). */
  pin?: MapPin;
  /** Draws a search circle of this many km around `center`. */
  radiusKm?: number;
  /** A road route to draw, as [lng, lat] points; the map fits to it. */
  route?: [number, number][];
  /**
   * Live navigation: an arrow at this point, and the map follows it. The map
   * turns to `heading` (the way you travel); the arrow to `facing` (the way
   * the phone points) when that is known.
   */
  follow?: { coordinates: Coordinates; heading: number | null; facing?: number | null };
}

/** The moving "you are here" arrow used during live navigation. */
function navArrow(): HTMLDivElement {
  const el = document.createElement("div");
  el.className = "yatra-nav-arrow";
  el.setAttribute("aria-label", "You");
  el.innerHTML =
    '<svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="#ffffff" fill-opacity="0.9"/><path d="M24 7 37 38 24 31 11 38Z" fill="#1d4ed8" stroke="#ffffff" stroke-width="2.5" stroke-linejoin="round"/></svg>';
  return el;
}

type Theme = "light" | "dark";
const subscribeTheme = (cb: () => void) => {
  const observer = new MutationObserver(cb);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
};
const getTheme = (): Theme => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

function badge(color: string, icon: IconName, size: number, title: string): HTMLButtonElement {
  const el = document.createElement("button");
  el.type = "button";
  el.className = "yatra-badge";
  el.title = title;
  el.setAttribute("aria-label", title);
  el.style.cssText = `width:${size}px;height:${size}px;background:${color}`;
  const px = Math.round(size * 0.55);
  el.innerHTML = `<svg viewBox="0 0 24 24" width="${px}" height="${px}" fill="none" stroke="#fffaf0" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON_PATHS[icon]}"/></svg>`;
  return el;
}

function popupBody(kicker: string, title: string, links: { label: string; href: string; internal?: boolean }[], go: (href: string) => void): HTMLElement {
  const root = document.createElement("div");
  root.className = "yatra-popup";
  const k = document.createElement("p");
  k.className = "yatra-popup-kicker";
  k.textContent = kicker;
  const t = document.createElement("p");
  t.className = "yatra-popup-title";
  t.textContent = title;
  root.append(k, t);
  for (const link of links) {
    const a = document.createElement("a");
    a.href = link.href;
    a.textContent = link.label;
    if (link.internal) {
      a.addEventListener("click", (e) => {
        e.preventDefault();
        go(link.href);
      });
    } else {
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    }
    root.append(a);
  }
  return root;
}

const directionsUrl = (c: Coordinates, name?: string) => buildDirectionsHref(c, undefined, "driving", name);

function circle(center: Coordinates, km: number): GeoJSON.Feature<GeoJSON.Polygon> {
  const points: [number, number][] = [];
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * 2 * Math.PI;
    points.push([center.lng + (km / (111.32 * Math.cos((center.lat * Math.PI) / 180))) * Math.cos(a), center.lat + (km / 110.57) * Math.sin(a)]);
  }
  return { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [points] } };
}

export function MapView({ places, center, highlightPlaceId, essentials, pin, radiusKm, route, follow }: MapViewProps) {
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const libRef = useRef<typeof import("maplibre-gl") | null>(null);
  const markers = useRef<Marker[]>([]);
  const byId = useRef(new Map<string, Marker>());
  const [ready, setReady] = useState(false);
  const arrow = useRef<Marker | null>(null);
  const following = useRef(false);
  const isFollowing = Boolean(follow);
  // Kept in a ref so the marker effect can leave the camera alone without re-running.
  useEffect(() => {
    following.current = isFollowing;
  }, [isFollowing]);
  // Touching the map while navigating lets go of the camera until "Re-centre".
  const [loose, setLoose] = useState(false);
  const held = useRef(false);
  const [failed, setFailed] = useState(false);
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => "light" as Theme);
  const router = useRouter();

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    let map: MlMap | null = null;
    import("maplibre-gl")
      .then((lib) => {
        if (cancelled || !box.current) return;
        libRef.current = lib;
        map = new lib.Map({
          container: box.current,
          style: STYLE[getTheme()],
          center: [center.lng, center.lat],
          zoom: 12,
          attributionControl: { compact: true },
          cooperativeGestures: false,
        });
        map.addControl(new lib.NavigationControl({ showCompass: true }), "top-right");
        map.addControl(new lib.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, trackUserLocation: true }), "top-right");
        map.addControl(new lib.FullscreenControl(), "top-right");
        map.on("load", () => {
          if (cancelled) return;
          mapRef.current = map;
          setReady(true);
        });
        map.on("error", () => {
          if (!mapRef.current) setFailed(true);
        });
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      map?.remove();
      mapRef.current = null;
    };
    // The map is created once; later prop changes are applied below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Follow the site's light/dark theme.
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    map.setStyle(STYLE[theme]);
  }, [theme, ready]);

  // Markers and the view.
  useEffect(() => {
    const map = mapRef.current;
    const lib = libRef.current;
    if (!ready || !map || !lib) return;
    markers.current.forEach((m) => m.remove());
    markers.current = [];
    byId.current.clear();
    const go = (href: string) => router.push(href);
    const bounds = new lib.LngLatBounds();
    const add = (el: HTMLElement, c: Coordinates, popup: Popup) => {
      const marker = new lib.Marker({ element: el }).setLngLat([c.lng, c.lat]).setPopup(popup).addTo(map);
      markers.current.push(marker);
      bounds.extend([c.lng, c.lat]);
      return marker;
    };
    const popup = () => new lib.Popup({ offset: 18, closeButton: true, maxWidth: "260px" });

    for (const p of places) {
      const b = PLACE_BADGE[p.category];
      const big = p.id === highlightPlaceId;
      const m = add(
        badge(b.color, b.icon, big ? 44 : 34, p.name),
        p.coordinates,
        popup().setDOMContent(
          popupBody(formatCategoryLabel(p.category), p.name, [
            { label: "View details", href: `/place/${p.id}`, internal: true },
            { label: "Directions", href: directionsUrl(p.coordinates, p.name), internal: true },
          ], go),
        ),
      );
      byId.current.set(p.id, m);
    }
    for (const e of essentials ?? []) {
      const b = ESSENTIAL_BADGE[e.category];
      add(
        badge(b.color, b.icon, 30, e.name),
        e.coordinates,
        popup().setDOMContent(popupBody(formatEssentialCategoryLabel(e.category), e.name, [{ label: "Directions", href: directionsUrl(e.coordinates, e.name), internal: true }], go)),
      );
    }
    if (pin) {
      const el = document.createElement("div");
      el.className = "yatra-pulse";
      el.setAttribute("aria-label", pin.label);
      add(el, pin.coordinates, popup().setText(pin.label));
    }

    if (following.current) return;
    const highlighted = highlightPlaceId ? byId.current.get(highlightPlaceId) : undefined;
    if (highlighted) {
      map.flyTo({ center: highlighted.getLngLat(), zoom: 15, duration: 900 });
      highlighted.togglePopup();
    } else if (pin && !places.length && !essentials?.length) {
      map.easeTo({ center: [pin.coordinates.lng, pin.coordinates.lat], zoom: 15, duration: 700 });
    } else if (!bounds.isEmpty()) {
      if (radiusKm) bounds.extend([center.lng, center.lat]);
      map.fitBounds(bounds, { padding: 60, maxZoom: 15, duration: 700 });
    } else {
      map.easeTo({ center: [center.lng, center.lat], zoom: radiusKm ? 13 : 12, duration: 500 });
    }
  }, [ready, places, essentials, pin, highlightPlaceId, center, radiusKm, router]);

  // The search radius, redrawn after style changes.
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !radiusKm) return;
    const draw = () => {
      const data = circle(center, radiusKm);
      const source = map.getSource("radius") as import("maplibre-gl").GeoJSONSource | undefined;
      if (source) return source.setData(data);
      map.addSource("radius", { type: "geojson", data });
      map.addLayer({ id: "radius-fill", type: "fill", source: "radius", paint: { "fill-color": "#e8803a", "fill-opacity": 0.07 } });
      map.addLayer({ id: "radius-line", type: "line", source: "radius", paint: { "line-color": "#e8803a", "line-width": 2, "line-dasharray": [2, 2] } });
    };
    if (map.isStyleLoaded()) draw();
    map.on("style.load", draw);
    return () => {
      map.off("style.load", draw);
    };
  }, [ready, center, radiusKm]);

  // The road route, redrawn after style changes.
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !route || route.length < 2) return;
    const data: GeoJSON.Feature<GeoJSON.LineString> = { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: route } };
    const draw = () => {
      const source = map.getSource("route") as import("maplibre-gl").GeoJSONSource | undefined;
      if (source) return source.setData(data);
      map.addSource("route", { type: "geojson", data });
      map.addLayer({ id: "route-casing", type: "line", source: "route", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#ffffff", "line-width": 9 } });
      map.addLayer({ id: "route-line", type: "line", source: "route", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#e8803a", "line-width": 5 } });
    };
    if (map.isStyleLoaded()) draw();
    map.on("style.load", draw);
    let west = route[0][0], east = west, south = route[0][1], north = south;
    for (const [lng, lat] of route) {
      west = Math.min(west, lng); east = Math.max(east, lng); south = Math.min(south, lat); north = Math.max(north, lat);
    }
    // While navigating, the camera follows the traveller instead.
    if (!isFollowing) map.fitBounds([[west, south], [east, north]], { padding: 48, duration: 600, maxZoom: 16, bearing: 0, pitch: 0 });
    return () => {
      map.off("style.load", draw);
    };
  }, [ready, route, isFollowing]);

  // Live navigation: glide the arrow between GPS fixes and keep the map pointed the way you go.
  // GPS gives a fix about once a second; each frame interpolates from where the arrow is drawn
  // to the new fix over roughly the gap between fixes, so it moves smoothly instead of jumping.
  const followLat = follow?.coordinates.lat;
  const followLng = follow?.coordinates.lng;
  const heading = follow?.heading ?? null;
  const facing = follow?.facing ?? null;
  const facingRef = useRef<number | null>(null);
  const glide = useRef<{ lng: number; lat: number; bearing: number; lastFix: number; frame: number; settled: boolean } | null>(null);
  useEffect(() => {
    facingRef.current = facing;
    if (facing !== null) arrow.current?.setRotation(facing);
  }, [facing]);

  // A drag or a pinch means "let me look around"; a plain tap doesn't.
  useEffect(() => {
    const el = mapRef.current?.getCanvasContainer();
    if (!ready || !el || !isFollowing) return;
    let start: { x: number; y: number } | null = null;
    const down = (e: PointerEvent) => {
      held.current = true;
      start = { x: e.clientX, y: e.clientY };
    };
    const move = (e: PointerEvent) => {
      if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) setLoose(true);
    };
    const up = () => {
      held.current = false;
      start = null;
    };
    const wheel = () => setLoose(true);
    el.addEventListener("pointerdown", down);
    el.addEventListener("wheel", wheel, { passive: true });
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      up();
      setLoose(false);
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("wheel", wheel);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [ready, isFollowing]);
  useEffect(() => {
    const map = mapRef.current;
    const lib = libRef.current;
    if (!ready || !map || !lib) return;
    if (followLat === undefined || followLng === undefined) {
      if (glide.current) cancelAnimationFrame(glide.current.frame);
      glide.current = null;
      arrow.current?.remove();
      arrow.current = null;
      return;
    }
    const now = performance.now();
    const g = (glide.current ??= { lng: followLng, lat: followLat, bearing: heading ?? map.getBearing(), lastFix: now - 900, frame: 0, settled: false });
    arrow.current ??= new lib.Marker({ element: navArrow(), rotationAlignment: "map", pitchAlignment: "map" }).setLngLat([g.lng, g.lat]).addTo(map);
    cancelAnimationFrame(g.frame);
    const from = { lng: g.lng, lat: g.lat, bearing: g.bearing, zoom: map.getZoom(), pitch: map.getPitch() };
    // Zoom in once; after that, the zoom the traveller picks is kept.
    const toZoom = g.settled ? from.zoom : 17;
    const toBearing = heading ?? g.bearing;
    // Shortest way round: 350° -> 10° turns 20°, not 340°.
    const turn = ((toBearing - from.bearing + 540) % 360) - 180;
    const duration = Math.min(1500, Math.max(300, now - g.lastFix));
    g.lastFix = now;
    const ease = (t: number) => t * t * (3 - 2 * t);
    const step = (time: number) => {
      const t = Math.min(1, (time - now) / duration);
      g.lng = from.lng + (followLng - from.lng) * t;
      g.lat = from.lat + (followLat - from.lat) * t;
      g.bearing = (from.bearing + turn * ease(t) + 360) % 360;
      arrow.current?.setLngLat([g.lng, g.lat]).setRotation(facingRef.current ?? g.bearing);
      if (!loose && !held.current) {
        map.jumpTo({ center: [g.lng, g.lat], bearing: g.bearing, zoom: from.zoom + (toZoom - from.zoom) * ease(t), pitch: from.pitch + (50 - from.pitch) * ease(t) });
        if (t === 1) g.settled = true;
      }
      if (t < 1) g.frame = requestAnimationFrame(step);
    };
    g.frame = requestAnimationFrame(step);
  }, [ready, followLat, followLng, heading, loose]);

  useEffect(
    () => () => {
      if (glide.current) cancelAnimationFrame(glide.current.frame);
      arrow.current?.remove();
      arrow.current = null;
    },
    [],
  );

  return (
    <div className="relative h-full w-full">
      <div ref={box} className="yatra-map h-full w-full" />
      {isFollowing && loose && (
        <button
          type="button"
          onClick={() => {
            if (glide.current) glide.current.settled = false;
            setLoose(false);
          }}
          className="absolute bottom-4 left-1/2 min-h-11 -translate-x-1/2 rounded-full bg-navy-900 px-5 font-semibold text-white shadow-lift"
        >
          Re-centre
        </button>
      )}
      {failed && (
        <div className="absolute inset-0 flex items-center justify-center bg-sandstone-100 p-6 text-center text-sm text-ink-soft">
          The map couldn&rsquo;t load. Check your connection and refresh.
        </div>
      )}
    </div>
  );
}
