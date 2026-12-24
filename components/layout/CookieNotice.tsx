"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";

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
  // On the homepage it waits for the first scroll, so it never covers the trip box.
  const [scrolled, setScrolled] = useState(false);
  const waiting = usePathname() === "/" && !scrolled;
  useEffect(() => {
    if (!waiting) return;
    const check = () => window.scrollY > 200 && setScrolled(true);
    window.addEventListener("scroll", check, { passive: true });
    return () => window.removeEventListener("scroll", check);
  }, [waiting]);
  if (consent !== "unset" || waiting) return null;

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
      className="animate-rise fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-50 rounded-xl border border-sandstone-300 bg-white p-3 shadow-lift lg:inset-x-auto lg:bottom-4 lg:left-4 lg:flex lg:max-w-3xl lg:items-center lg:gap-5"
    >
      <p id="yatra-privacy-choice" className="text-sm leading-snug text-ink">
        Yatra saves your trips and choices on this device. No advertising cookies.{" "}
        <Link href="/privacy" className="font-semibold text-saffron-700 underline underline-offset-2">
          Cookie policy
        </Link>
      </p>
      <div className="mt-2 flex shrink-0 gap-2 lg:mt-0">
        <button
          type="button"
          onClick={() => choose("all")}
          className="min-h-11 flex-1 rounded-xl bg-navy-900 px-3 whitespace-nowrap text-sm font-semibold text-ivory transition hover:bg-navy-800 active:scale-[0.98]"
        >
          Accept all
        </button>
        <button
          type="button"
          onClick={() => choose("necessary")}
          className="min-h-11 flex-1 rounded-xl border border-navy-900/25 px-3 whitespace-nowrap text-sm font-semibold text-navy-900 transition hover:bg-sandstone-100 active:scale-[0.98]"
        >
          Necessary only
        </button>
      </div>
    </div>
  );
}
