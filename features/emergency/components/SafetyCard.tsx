// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

"use client";

import { useState } from "react";
import { HELPLINES, HELPLINE_SOURCE_URL, HELPLINES_CHECKED_ON, locationMessage } from "@/features/emergency/lib/helplines";

type ShareState = "idle" | "locating" | "denied";

/**
 * Tap-to-call helplines plus "send my location": works offline (the
 * numbers are bundled and the service worker caches the page), and the
 * location never leaves the phone except in the message you send.
 */
export function SafetyCard({ compact = false }: { compact?: boolean }) {
  const [state, setState] = useState<ShareState>("idle");
  const primary = HELPLINES.filter((h) => h.primary);
  const others = HELPLINES.filter((h) => !h.primary);

  function shareLocation() {
    if (!("geolocation" in navigator)) return setState("denied");
    setState("locating");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setState("idle");
        const text = locationMessage(pos.coords.latitude, pos.coords.longitude);
        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
      },
      () => setState("denied"),
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
  }

  return (
    <section aria-labelledby="safety-title" className="rounded-2xl border border-red-200 bg-red-50/60 p-6">
      <h2 id="safety-title" className="font-display text-lg text-navy-900">
        In case of trouble <span className="text-sm font-normal text-ink-soft">· मदद चाहिए?</span>
      </h2>
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        {primary.map((h) => (
          <a
            key={h.number}
            href={`tel:${h.number}`}
            className="flex flex-col rounded-xl bg-white px-4 py-3 text-navy-900 shadow-sm ring-1 ring-red-200 transition-colors hover:bg-red-50"
          >
            <span className="font-display text-2xl">{h.number}</span>
            <span className="text-xs text-ink-soft">
              {h.label} · {h.labelHi}
            </span>
          </a>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={shareLocation}
          disabled={state === "locating"}
          className="rounded-full bg-navy-900 px-4 py-2 text-sm font-medium text-ivory hover:bg-navy-800 disabled:cursor-wait disabled:opacity-60"
        >
          {state === "locating" ? "Finding you..." : "Send my location on WhatsApp"}
        </button>
        {state === "denied" && <span className="text-xs text-red-700">Location is off. Turn it on, or call 112.</span>}
      </div>
      {!compact && (
        <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-3">
          {others.map((h) => (
            <li key={h.number}>
              <a href={`tel:${h.number}`} className="text-navy-900 hover:underline">
                <b>{h.number}</b> <span className="text-ink-soft">{h.label}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-ink-soft/80">
        Numbers from the{" "}
        <a href={HELPLINE_SOURCE_URL} target="_blank" rel="noopener noreferrer" className="underline">
          Ministry of Tourism
        </a>
        , checked {HELPLINES_CHECKED_ON}.
      </p>
    </section>
  );
}
