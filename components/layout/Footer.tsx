"use client";

import Link from "next/link";
import { useProfileUI } from "@/features/profile/components/ProfilePanel";
import { reopenConsent } from "./CookieNotice";
import { LooseThread } from "./LooseThread";
import { Wordmark } from "@/components/brand/Wordmark";
import { openTour } from "@/features/tour/Tour";
import { SECTIONS } from "@/lib/nav/sections";
import { activeCityTheme } from "@/lib/theme/city-themes";

/**
 * A real multi-column footer mirroring NavBar's actual entry points —
 * not a placeholder link set. Every link/button here maps to a genuinely
 * working feature.
 */
export function Footer() {
  const { togglePanel: toggleProfilePanel } = useProfileUI();
  const city = activeCityTheme();

  return (
    <footer className="bg-navy-950 text-ivory/85">
      <div className="platform-edge" aria-hidden="true" />
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 sm:px-6 py-14 lg:grid-cols-[1fr_1.8fr]">
        <div>
          <span className="text-ivory"><Wordmark /></span>
          <p className="mt-5 font-semibold text-ivory">Your personalised AI travel companion</p>
          <p translate="no" className="mt-1 text-body-sm">Formerly Yatra AI</p>
          <p className="mt-3 max-w-sm text-body-sm">
            Everything you need to explore India, in one place. Discover the city, find a hotel,
            plan days that fit your time, ride at fair prices, and get help fast if something goes wrong.
          </p>
          <p className="mt-4 font-display text-lg text-ivory">
            <span lang="hi">{city.nameHi}</span> · {city.greeting}
          </p>
          <LooseThread />
        </div>

        <nav aria-label="All pages" className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          {[
            ...SECTIONS.filter((s) => s.pages.length > 1).map((s) => ({ title: s.label, links: s.pages })),
            {
              title: "Help",
              links: [
                { href: "/sos", label: "Emergency SOS" },
                { href: "/essentials", label: "Nearby" },
                { href: "/app", label: "Get the app" },
                { href: "/blog", label: "Stories" },
                { href: "/about", label: "About and complaints" },
              ],
            },
          ].map((group) => (
            <div key={group.title}>
              <p className="font-semibold text-ivory">{group.title}</p>
              <ul className="mt-2 flex flex-col">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="inline-flex min-h-10 items-center text-body-sm hover:text-ivory">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>

      <div className="border-t border-ivory/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-6 sm:px-6 text-caption text-ivory/60 sm:flex-row sm:items-center sm:justify-between">
          <ul className="flex flex-wrap gap-x-5">
            <li><button type="button" onClick={openTour} className="min-h-10 hover:text-ivory">Show me around</button></li>
            <li><button type="button" onClick={toggleProfilePanel} className="min-h-10 hover:text-ivory">My account</button></li>
            <li><button type="button" onClick={reopenConsent} className="min-h-10 hover:text-ivory">What we keep</button></li>
            {[["/privacy", "Privacy"], ["/terms", "Terms"], ["/credits", "Photo credits"]].map(([href, label]) => (
              <li key={href}><Link href={href} className="inline-flex min-h-10 items-center hover:text-ivory">{label}</Link></li>
            ))}
          </ul>
          <p>© 2026 Yatranama. All rights reserved. Made in India</p>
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
