"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

const STORAGE_KEY = "yatra-storage-consent";

let listeners: (() => void)[] = [];
const subscribe = (listener: () => void) => {
  listeners.push(listener);
  return () => {
    listeners = listeners.filter((l) => l !== listener);
  };
};
function readConsent(): "seen" | "unset" {
  try {
    return localStorage.getItem(STORAGE_KEY) ? "seen" : "unset";
  } catch {
    return "unset";
  }
}

/**
 * Yatra AI sets no tracking or advertising cookies. It keeps your trip,
 * saved places, preferences and emergency contacts in this browser's
 * storage, and this notice says so once, as the DPDP Act expects.
 */
export function CookieNotice() {
  // The server snapshot "seen" keeps the banner out of the server HTML.
  const consent = useSyncExternalStore(subscribe, readConsent, () => "seen" as const);
  if (consent !== "unset") return null;

  function acknowledge() {
    try {
      localStorage.setItem(STORAGE_KEY, new Date().toISOString());
    } catch {
      // Storage blocked: the banner simply returns next visit.
    }
    listeners.forEach((l) => l());
  }

  return (
    <div
      role="region"
      aria-label="Privacy notice"
      className="fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-50 rounded-2xl border border-sandstone-200 bg-white p-4 shadow-xl sm:inset-x-auto sm:bottom-6 sm:right-6 sm:max-w-sm"
    >
      <p className="text-sm text-ink">
        No tracking cookies here. Yatra AI saves your trip, saved places and emergency contacts on this device only.{" "}
        <Link href="/privacy" className="font-semibold text-saffron-600 underline underline-offset-2">
          Privacy
        </Link>
      </p>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={acknowledge} className="min-h-11 flex-1 rounded-full bg-navy-900 px-4 text-sm font-semibold text-ivory">
          Got it
        </button>
      </div>
    </div>
  );
}
