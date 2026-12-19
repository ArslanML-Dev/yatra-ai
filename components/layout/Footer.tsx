"use client";

import Link from "next/link";
import { useProfileUI } from "@/features/profile/components/ProfilePanel";

const exploreLinks = [
  { href: "/explore", label: "Explore Lucknow" },
  { href: "/hotels", label: "Hotels" },
  { href: "/map", label: "Map" },
  { href: "/metro", label: "Metro tours" },
  { href: "/transport", label: "Getting Around" },
  { href: "/sos", label: "Emergency SOS" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

/**
 * A real multi-column footer mirroring NavBar's actual entry points —
 * not a placeholder link set. Every link/button here maps to a genuinely
 * working feature.
 */
export function Footer() {
  const { togglePanel: toggleProfilePanel } = useProfileUI();

  return (
    <footer className="border-t border-sandstone-200/70 bg-navy-950 text-ivory/85">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-6 py-14 sm:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <p className="text-h4 font-display text-ivory">
            Yatra <span className="text-saffron-400">AI</span>
          </p>
          <p className="mt-3 max-w-sm text-body-sm">
            Everything you need to explore India, in one place. Discover the city, find a hotel,
            plan days that fit your time, ride at fair prices, and get help fast if something goes wrong.
          </p>
        </div>

        <nav aria-label="Explore">
          <p className="text-caption font-semibold uppercase text-ivory/75">Explore</p>
          <ul className="mt-4 flex flex-col gap-2.5">
            {exploreLinks.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="text-body-sm transition-colors hover:text-ivory">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Plan">
          <p className="text-caption font-semibold uppercase text-ivory/75">Plan</p>
          <ul className="mt-4 flex flex-col gap-2.5">
            <li>
              <Link href="/plan" className="text-body-sm transition-colors hover:text-ivory">
                Plan My Trip
              </Link>
            </li>
            <li>
              <button
                type="button"
                onClick={toggleProfilePanel}
                className="text-body-sm transition-colors hover:text-ivory"
              >
                My account
              </button>
            </li>
            <li>
              <Link href="/saved" className="text-body-sm transition-colors hover:text-ivory">
                Saved Places
              </Link>
            </li>
            <li>
              <Link href="/app" className="text-body-sm font-semibold text-saffron-400 transition-colors hover:text-ivory">
                Get the app
              </Link>
            </li>
          </ul>
        </nav>
      </div>

      <div className="border-t border-ivory/10">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-6 py-6 text-caption text-ivory/60 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Yatra AI · Travel India like a local.</p>
          <p className="text-ivory/50">
            Designed and built in Lucknow by ArslanML-Dev · Maps ©{" "}
            <a href="https://www.openstreetmap.org/copyright" className="underline-offset-2 hover:underline" target="_blank" rel="noopener noreferrer">
              OpenStreetMap
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
