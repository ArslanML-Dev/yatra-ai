"use client";

import { useEffect } from "react";
import { rememberApp } from "@/features/emergency/lib/one-tap";

/** Registers public/sw.js (offline support). Production only: in dev a
 * caching worker would serve stale pages over hot reload. */
export function ServiceWorkerRegistrar() {
  useEffect(() => {
    rememberApp(window.location.search);
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {
      // Offline support is an extra; the app works without it.
    });
  }, []);
  return null;
}
