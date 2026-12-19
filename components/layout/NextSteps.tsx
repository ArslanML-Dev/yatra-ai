"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { accountStore } from "@/features/account/lib/account";
import { openSignIn } from "@/features/account/components/SignInModal";
import { CityMotif } from "@/components/brand/CityMotif";

type Step = { href: string; icon: string; title: string; text: string };

const PLAN: Step = { href: "/plan", icon: "🗓️", title: "Plan my trip", text: "Turn what you like into a day-by-day plan" };
const HOTELS: Step = { href: "/hotels", icon: "🏨", title: "Find a hotel", text: "Stays near the places you want to see" };
const NEARBY: Step = { href: "/essentials", icon: "🛒", title: "Nearby essentials", text: "ATMs, pharmacies, food and shops within 5 km" };
const MOVE: Step = { href: "/transport", icon: "🛺", title: "Getting around", text: "Fair auto, cab and metro fares, so no one overcharges you" };
const METRO: Step = { href: "/metro", icon: "🚇", title: "Metro tours", text: "What to see at every one of the 21 stations" };
const MAP: Step = { href: "/map", icon: "🗺️", title: "City map", text: "Every place, hotel and essential on one map" };
const SOS: Step = { href: "/sos", icon: "🆘", title: "Set up SOS", text: "Add contacts once, get help in one tap" };
const EXPLORE: Step = { href: "/explore", icon: "🕌", title: "Explore Lucknow", text: "Monuments, food streets, markets and more" };
const HOSPITALS: Step = { href: "/essentials?category=hospital", icon: "🏥", title: "Nearest hospitals", text: "Open on the map with walking directions" };

/** Which features to suggest next on each page, so users discover them without hunting. */
function stepsFor(path: string): Step[] {
  if (path.startsWith("/place/")) return [PLAN, HOTELS, NEARBY, MOVE];
  if (path.startsWith("/explore")) return [PLAN, HOTELS, MAP, METRO];
  if (path.startsWith("/hotels")) return [PLAN, NEARBY, MOVE, SOS];
  if (path.startsWith("/plan/itinerary")) return [HOTELS, MOVE, NEARBY, SOS];
  if (path.startsWith("/plan")) return [EXPLORE, HOTELS, METRO, MOVE];
  if (path.startsWith("/essentials")) return [SOS, PLAN, MOVE, MAP];
  if (path.startsWith("/transport")) return [PLAN, METRO, HOTELS, MAP];
  if (path.startsWith("/metro")) return [PLAN, MOVE, EXPLORE, NEARBY];
  if (path.startsWith("/map")) return [PLAN, HOTELS, NEARBY, MOVE];
  if (path.startsWith("/sos")) return [HOSPITALS, NEARBY, MOVE, PLAN];
  if (path.startsWith("/saved")) return [PLAN, HOTELS, MAP, MOVE];
  if (path.startsWith("/directions")) return [NEARBY, MOVE, SOS, PLAN];
  if (path.startsWith("/search")) return [PLAN, EXPLORE, HOTELS, MAP];
  return [];
}

/**
 * "Where to next" strip above the footer. It links each page to the
 * features that naturally follow it, and on a finished plan it offers
 * a quick sign-in to keep the trip.
 */
export function NextSteps() {
  const path = usePathname() ?? "/";
  const account = useSyncExternalStore(accountStore.subscribe, accountStore.get, accountStore.getServer);
  const steps = stepsFor(path);
  if (steps.length === 0) return null;
  const offerSave = !account && path.startsWith("/plan/itinerary");

  return (
    <section aria-labelledby="next-steps-title" className="jaali bg-sandstone-100/50">
      <CityMotif />
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <h2 id="next-steps-title" className="font-display text-2xl text-navy-900">
          Where to next
        </h2>
        {offerSave ? (
          <button
            type="button"
            onClick={() => openSignIn("Save this trip so it is waiting on your phone and laptop.")}
            className="mt-4 flex w-full items-center gap-3 rounded-2xl border-2 border-saffron-500 bg-white p-4 text-left shadow-soft transition hover:-translate-y-0.5 active:scale-[0.99]"
          >
            <span aria-hidden className="text-2xl">💾</span>
            <span>
              <span className="block text-lg font-semibold text-navy-900">Save this trip in one tap</span>
              <span className="block text-base text-ink-soft">Sign in with Google or email, keep it on every device</span>
            </span>
          </button>
        ) : null}
        <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s) => (
            <li key={s.href}>
              <Link
                href={s.href}
                className="city-card flex h-full items-start gap-3 rounded-2xl border-2 border-sandstone-200 bg-white p-4 transition hover:-translate-y-0.5 hover:border-saffron-500"
              >
                <span aria-hidden className="text-2xl">{s.icon}</span>
                <span>
                  <span className="block text-lg font-semibold text-navy-900">{s.title}</span>
                  <span className="block text-base leading-snug text-ink-soft">{s.text}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
