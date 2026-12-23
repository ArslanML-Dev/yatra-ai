"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import type { Coordinates } from "@/types/place";
import { metres } from "@/features/transport/directions/navigation";
import { trainTrack, whereOnLine, type OnBoard, type RouteStop } from "./journey";

export interface BoardFix extends OnBoard {
  kmh: number | null;
  at: number;
}

/** Speed is measured over at least this long, so GPS jitter doesn't show as movement. */
const SPEED_GAP_MS = 15_000;

/** Follows the phone along the train's line while `on`. Nothing leaves the phone. */
export function useOnBoard(stops: RouteStop[] | null, on: boolean, onFix: (fix: BoardFix) => void) {
  const track = useMemo(() => (stops && stops.length > 1 ? trainTrack(stops) : null), [stops]);
  const [error, setError] = useState<string | null>(null);
  const from = useRef<{ p: Coordinates; at: number; kmh: number | null } | null>(null);

  const handle = useEffectEvent((pos: GeolocationPosition) => {
    if (!track || !stops) return;
    const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
    const at = pos.timestamp;
    const before = from.current;
    let kmh = pos.coords.speed === null || Number.isNaN(pos.coords.speed) ? (before?.kmh ?? null) : pos.coords.speed * 3.6;
    if (!before) from.current = { p, at, kmh };
    else if (at - before.at >= SPEED_GAP_MS) {
      if (pos.coords.speed === null) kmh = (metres(before.p, p) / (at - before.at)) * 3600;
      from.current = { p, at, kmh };
    }
    setError(null);
    onFix({ ...whereOnLine(track, stops, p), kmh, at });
  });

  useEffect(() => {
    if (!on) return;
    if (!("geolocation" in navigator)) {
      queueMicrotask(() => setError("This device can't share its location."));
      return;
    }
    const id = navigator.geolocation.watchPosition(
      handle,
      (err) => setError(err.code === err.PERMISSION_DENIED ? "Location is blocked. Allow it for this site in your browser settings, then try again." : "Waiting for GPS. Sit near a window: it can take a minute inside a coach."),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 30_000 },
    );
    // Browsers stop GPS when the screen turns off, so keep it on where allowed.
    let lock: { release: () => Promise<void> } | null = null;
    let done = false;
    const wl = (navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } }).wakeLock;
    const hold = () => {
      if (document.visibilityState !== "visible") return;
      wl?.request("screen").then((l) => (done ? void l.release() : (lock = l))).catch(() => {});
    };
    hold();
    document.addEventListener("visibilitychange", hold);
    return () => {
      done = true;
      navigator.geolocation.clearWatch(id);
      document.removeEventListener("visibilitychange", hold);
      void lock?.release().catch(() => {});
      from.current = null;
    };
  }, [on]);

  return error;
}
