import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "You're offline — Yatra AI" };

/** Shown by the service worker (public/sw.js) when a page isn't cached. */
export default function OfflinePage() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="font-display text-[clamp(2.25rem,7vw,3rem)] leading-[1.05] text-navy-900">You&rsquo;re offline</h1>
      <p className="mt-4 text-ink-soft">This page hasn&rsquo;t been saved on this device yet.</p>
      <h2 className="mt-8 font-display text-xl text-navy-900">Still works offline</h2>
      <ul className="mt-2 list-disc pl-5 text-ink-soft">
        <li>Your trip, if you opened it before (it&rsquo;s stored on this device)</li>
        <li>Place pages you&rsquo;ve already visited</li>
        <li>The audio guide for a story already on screen, if your device has its own voice for that language</li>
      </ul>
      <h2 className="mt-8 font-display text-xl text-navy-900">Needs a connection</h2>
      <ul className="mt-2 list-disc pl-5 text-ink-soft">
        <li>Maps, road routes, weather and air quality</li>
        <li>AI planning, chat edits and new stories</li>
        <li>Nearby essentials</li>
      </ul>
      <Link href="/plan/itinerary" className="mt-8 inline-block text-sm font-medium text-saffron-600 underline">
        Open my trip
      </Link>
    </div>
  );
}
