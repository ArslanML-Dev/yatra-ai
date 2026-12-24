"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";

// Asked once per browser. The footer link brings it back.
const STORAGE_KEY = "yatra-consent-v2";

let listeners: (() => void)[] = [];
const subscribe = (listener: () => void) => {
  listeners.push(listener);
  return () => {
    listeners = listeners.filter((l) => l !== listener);
  };
};
/** Shows the notice again, from the footer link. */
export function reopenConsent() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage blocked: the banner is already showing.
  }
  listeners.forEach((l) => l());
}

function readConsent(): "seen" | "unset" {
  try {
    return localStorage.getItem(STORAGE_KEY) ? "seen" : "unset";
  } catch {
    return "unset";
  }
}

/**
 * What Yatra keeps, said once, on the first visit. There is one button because
 * there is nothing optional to refuse: no advertising or tracking is stored,
 * and the daily totals (lib/usage) hold nothing about a person.
 * It stays off the SOS page, where nothing may be in the way.
 */
export function CookieNotice() {
  // The server snapshot "seen" keeps the banner out of the server HTML.
  const consent = useSyncExternalStore(subscribe, readConsent, () => "seen" as const);
  // On the homepage it waits for the first scroll, so it never covers the trip box.
  const [scrolled, setScrolled] = useState(false);
  const path = usePathname();
  const waiting = path === "/" && !scrolled;
  useEffect(() => {
    if (!waiting) return;
    const check = () => window.scrollY > 200 && setScrolled(true);
    window.addEventListener("scroll", check, { passive: true });
    return () => window.removeEventListener("scroll", check);
  }, [waiting]);
  if (consent !== "unset" || waiting || path === "/sos") return null;

  function accept() {
    try {
      localStorage.setItem(STORAGE_KEY, new Date().toISOString());
    } catch {
      // Storage blocked: the notice stays.
    }
    listeners.forEach((l) => l());
  }

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="yatra-privacy-choice"
      className="animate-rise fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-50 rounded-xl border border-sandstone-300 bg-white p-3 shadow-lift lg:inset-x-auto lg:bottom-4 lg:left-4 lg:flex lg:max-w-2xl lg:items-center lg:gap-5"
    >
      <p id="yatra-privacy-choice" className="text-sm leading-snug text-ink">
        Yatra remembers your trip, saved places and settings in this browser, and in your account if you sign in. No advertising, no tracking, only anonymous daily totals.{" "}
        <Link href="/privacy" className="font-semibold text-saffron-700 underline underline-offset-2">
          What we keep
        </Link>
      </p>
      <div className="mt-2 flex shrink-0 gap-2 lg:mt-0">
        <button
          type="button"
          onClick={accept}
          className="min-h-11 flex-1 rounded-xl bg-navy-900 px-8 whitespace-nowrap text-sm font-semibold text-ivory transition hover:bg-navy-800 active:scale-[0.98]"
        >
          Accept
        </button>
      </div>
    </div>
  );
}
