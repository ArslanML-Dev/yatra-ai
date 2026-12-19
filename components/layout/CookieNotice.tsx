"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

// v2: everyone sees the banner once more after the July 2026 policy update.
const STORAGE_KEY = "yatra-consent-v2";

let listeners: (() => void)[] = [];
const subscribe = (listener: () => void) => {
  listeners.push(listener);
  return () => {
    listeners = listeners.filter((l) => l !== listener);
  };
};
/** Shows the banner again, e.g. from the footer "Privacy choices" link. */
export function reopenConsent() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage blocked: the banner is already showing.
  }
  listeners.forEach((l) => l());
}

export type ConsentChoice = "all" | "necessary";

function readConsent(): "seen" | "unset" {
  try {
    return localStorage.getItem(STORAGE_KEY) ? "seen" : "unset";
  } catch {
    return "unset";
  }
}

/**
 * Standard cookie consent banner. Yatra AI sets no advertising cookies;
 * essential storage keeps the trip, saved places, preferences and SOS
 * contacts. The choice is stored with its date, as the DPDP Act expects.
 */
export function CookieNotice() {
  // The server snapshot "seen" keeps the banner out of the server HTML.
  const consent = useSyncExternalStore(subscribe, readConsent, () => "seen" as const);
  if (consent !== "unset") return null;

  function choose(choice: ConsentChoice) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ choice, at: new Date().toISOString() }));
    } catch {
      // Storage blocked: the banner simply returns next visit.
    }
    listeners.forEach((l) => l());
  }

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="yatra-privacy-choice"
      className="animate-rise fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-50 rounded-2xl border border-sandstone-200 bg-white p-5 shadow-2xl sm:inset-x-auto sm:bottom-6 sm:left-6 sm:max-w-md"
    >
      <p id="yatra-privacy-choice" className="font-display text-lg text-navy-900">
        🍪 We value your privacy
      </p>
      <p className="mt-2 text-base leading-relaxed text-ink">
        We use cookies and similar storage to remember your trips and preferences and to keep the site working well. No
        advertising cookies.{" "}
        <Link href="/privacy" className="font-semibold text-saffron-700 underline underline-offset-2">
          Cookie policy
        </Link>
      </p>
      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={() => choose("all")}
          className="min-h-12 flex-1 rounded-full bg-navy-900 px-3 text-base font-semibold text-ivory transition hover:bg-navy-800 active:scale-[0.98]"
        >
          Accept all
        </button>
        <button
          type="button"
          onClick={() => choose("necessary")}
          className="min-h-12 flex-1 rounded-full border border-navy-900/25 px-3 text-base font-semibold text-navy-900 transition hover:bg-sandstone-100 active:scale-[0.98]"
        >
          Necessary only
        </button>
      </div>
    </div>
  );
}
