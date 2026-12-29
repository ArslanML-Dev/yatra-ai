"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { accountStore } from "@/features/account/lib/account";
import { openSignIn } from "@/features/account/components/SignInModal";
import { Icon } from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-paths";

type Step = { href: string; icon: IconName; title: string; text: string };

const PLAN: Step = { href: "/plan", icon: "calendar", title: "Plan my trip", text: "Turn what you like into a day-by-day plan" };
const HOTELS: Step = { href: "/hotels", icon: "bed", title: "Find a hotel", text: "Stays near the places you want to see" };
const NEARBY: Step = { href: "/essentials", icon: "cart", title: "Nearby essentials", text: "ATMs, pharmacies, food and shops within 5 km" };
const MOVE: Step = { href: "/transport", icon: "auto", title: "Getting around", text: "Fair auto, cab and metro fares, so no one overcharges you" };
const SOS: Step = { href: "/sos", icon: "siren", title: "Set up SOS", text: "Add contacts once, get help in one tap" };
const EXPLORE: Step = { href: "/explore", icon: "monument", title: "Explore Lucknow", text: "Monuments, food streets, markets and more" };
const HOSPITALS: Step = { href: "/essentials?category=hospital", icon: "hospital", title: "Nearest hospitals", text: "Open on the map with walking directions" };

/** The two pages people need next, from the other sections (this section's are in its tabs). */
function stepsFor(path: string): Step[] {
  if (path.startsWith("/place/")) return [PLAN, NEARBY];
  if (path.startsWith("/explore") || path.startsWith("/map") || path.startsWith("/kids")) return [PLAN, MOVE];
  if (path.startsWith("/hotels") || path.startsWith("/saved")) return [PLAN, MOVE];
  if (path.startsWith("/plan/itinerary")) return [MOVE, NEARBY];
  if (path.startsWith("/plan") || path.startsWith("/trips")) return [EXPLORE, HOTELS];
  if (path.startsWith("/essentials")) return [SOS, PLAN];
  if (path.startsWith("/trains") || path.startsWith("/flights") || path.startsWith("/transport") || path.startsWith("/metro")) return [PLAN, EXPLORE];
  if (path.startsWith("/sos")) return [HOSPITALS, NEARBY];
  if (path.startsWith("/directions")) return [NEARBY, SOS];
  if (path.startsWith("/search")) return [PLAN, EXPLORE];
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
    <section aria-labelledby="next-steps-title" className="border-t border-sandstone-200 bg-ivory-dim">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <h2 id="next-steps-title" className="font-display text-h3 text-navy-900">
          Where to next
        </h2>
        {offerSave ? (
          <button
            type="button"
            onClick={() => openSignIn("Save this trip so it is waiting on your phone and laptop.")}
            className="mt-4 flex w-full items-center gap-3 rounded-2xl border-2 border-saffron-500 bg-white p-4 text-left shadow-soft transition active:scale-[0.99]"
          >
            <Icon name="download" className="h-6 w-6" />
            <span>
              <span className="block text-lg font-semibold text-navy-900">Save this trip in one tap</span>
              <span className="block text-base text-ink-soft">Sign in with Google or email, keep it on every device</span>
            </span>
          </button>
        ) : null}
        <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {steps.map((s) => (
            <li key={s.href} data-reveal>
              <Link
                href={s.href}
                className="group flex h-full items-center gap-4 rounded-2xl border border-sandstone-200 bg-white p-4 transition-colors hover:border-saffron-600 sm:p-5"
              >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-sandstone-100">
                  <Icon name={s.icon} className="h-6 w-6 text-saffron-600" />
                </span>
                <span>
                  <span className="block text-lg font-semibold text-navy-900 underline-offset-4 group-hover:underline">{s.title}</span>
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
