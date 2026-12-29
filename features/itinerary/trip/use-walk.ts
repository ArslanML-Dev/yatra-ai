"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { useEffect, useEffectEvent, useState } from "react";
import type { Coordinates } from "@/types/place";

export interface WalkFix {
  at: Coordinates;
  accuracyM: number;
}

/** Follows the phone and keeps the screen on while `on`. The position is used on the phone only. */
export function useWalk(on: boolean, onFix: (fix: WalkFix) => void): string | null {
  const [error, setError] = useState<string | null>(null);
  const handle = useEffectEvent((pos: GeolocationPosition) => {
    setError(null);
    onFix({ at: { lat: pos.coords.latitude, lng: pos.coords.longitude }, accuracyM: pos.coords.accuracy });
  });

  useEffect(() => {
    if (!on) return;
    if (!("geolocation" in navigator)) {
      queueMicrotask(() => setError("This device can't share its location. Tap “I'm here” at each stop instead."));
      return;
    }
    const id = navigator.geolocation.watchPosition(
      handle,
      (err) =>
        setError(
          err.code === err.PERMISSION_DENIED
            ? "Location is blocked for this site. Allow it in your browser settings, or tap “I'm here” at each stop."
            : "Waiting for GPS. You can tap “I'm here” when you reach the stop.",
        ),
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
    };
  }, [on]);

  return on ? error : null;
}
