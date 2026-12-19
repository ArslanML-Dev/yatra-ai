"use client";

import { useState } from "react";
import Link from "next/link";
import { TricolourBand } from "@/components/brand/TricolourBand";
import { ProfileTrigger } from "@/features/profile/components/ProfileTrigger";
import { SiteSearch } from "@/features/search/components/SiteSearch";
import { ThemeToggle } from "./ThemeToggle";
import { LanguagePicker } from "./LanguagePicker";
import { InstallButton } from "@/components/pwa/InstallButton";

const links = [
  { href: "/explore", label: "Explore" },
  { href: "/map", label: "Map" },
  { href: "/hotels", label: "Hotels" },
  { href: "/kids", label: "Kids" },
  { href: "/metro", label: "Metro" },
  { href: "/transport", label: "Transport" },
  { href: "/essentials", label: "Nearby" },
  { href: "/sos", label: "SOS" },
];

export function NavBar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b-2 border-saffron-500/30 bg-ivory/90 backdrop-blur">
      <TricolourBand />
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-3 sm:gap-3 sm:px-6">
        <Link href="/" translate="no" className="flex shrink-0 items-baseline gap-2 whitespace-nowrap text-navy-900" onClick={() => setOpen(false)} aria-label="Yatra AI home">
          <span lang="hi" aria-hidden="true" className="font-display text-2xl leading-none text-saffron-600">यात्रा</span>
          <span className="hidden font-display text-xl leading-none min-[400px]:inline">Yatra AI</span>
        </Link>

        <nav aria-label="Sections" className="hidden items-center gap-4 whitespace-nowrap text-sm font-semibold text-ink-soft xl:flex 2xl:gap-6">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="transition-colors hover:text-navy-900">
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-0.5 sm:gap-2">
          <SiteSearch />
          <InstallButton />
          <LanguagePicker />
          <ThemeToggle />
          <ProfileTrigger />
          <Link
            href="/plan"
            className="hidden min-h-11 items-center whitespace-nowrap rounded-full bg-navy-900 px-5 text-sm font-semibold text-ivory transition-colors hover:bg-navy-800 sm:inline-flex"
          >
            Plan My Trip
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            className="flex h-11 w-11 items-center justify-center rounded-full text-navy-900 xl:hidden"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              {open ? (
                <path d="M4 4L16 16M16 4L4 16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              ) : (
                <path d="M2 5H18M2 10H18M2 15H18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <nav id="mobile-nav" aria-label="Sections" className="flex flex-col gap-1 border-t border-sandstone-200/70 px-4 py-3 xl:hidden">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-3 text-base font-medium text-ink-soft transition-colors hover:bg-sandstone-100 hover:text-navy-900"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
