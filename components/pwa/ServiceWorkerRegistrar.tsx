"use client";

import { useEffect } from "react";

/** Registers public/sw.js (offline support). Production only: in dev a
 * caching worker would serve stale pages over hot reload. */
export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {
      // Offline support is an extra; the app works without it.
    });
  }, []);
  return null;
}
