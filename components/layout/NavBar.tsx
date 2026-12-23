"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { TricolourBand } from "@/components/brand/TricolourBand";
import { ProfileTrigger } from "@/features/profile/components/ProfileTrigger";
import { SiteSearch } from "@/features/search/components/SiteSearch";
import { InstallButton } from "@/components/pwa/InstallButton";
import { SECTIONS, sectionFor } from "@/lib/nav/sections";
import { BackButton } from "./BackButton";
import { LanguagePicker } from "./LanguagePicker";
import { ThemeToggle } from "./ThemeToggle";

/** Back, home, the five sections (on wide screens) and the site-wide tools. */
export function NavBar() {
  const current = sectionFor(usePathname() ?? "/")?.id;

  return (
    <header className="sticky top-0 z-50 border-b border-sandstone-200 bg-ivory/95 backdrop-blur">
      <TricolourBand />
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2 sm:gap-3 sm:px-6">
        <div className="flex shrink-0 items-center gap-1">
          <BackButton />
          <Link href="/" translate="no" className="flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap text-navy-900" aria-label="Yatra AI home">
            <span lang="hi" aria-hidden="true" className="font-display text-2xl leading-none text-saffron-600">यात्रा</span>
            <span className="hidden font-display text-xl leading-none min-[400px]:inline">Yatra AI</span>
          </Link>
        </div>

        <nav aria-label="Main" className="hidden items-center gap-1 whitespace-nowrap text-sm font-semibold lg:flex">
          {SECTIONS.map((s) => {
            const on = s.id === current;
            const tone = s.id === "sos" ? "text-red-700 hover:bg-red-600/10" : on ? "bg-sandstone-100 text-navy-900" : "text-ink-soft hover:bg-sandstone-100 hover:text-navy-900";
            return (
              <Link key={s.id} href={s.pages[0].href} aria-current={on ? "true" : undefined} className={`flex min-h-11 items-center rounded-full px-4 ${tone}`}>
                {s.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-0.5 sm:gap-2">
          <SiteSearch />
          <InstallButton />
          <LanguagePicker />
          <ThemeToggle />
          <ProfileTrigger />
          <Link href="/plan" className="hidden min-h-11 items-center whitespace-nowrap rounded-full bg-navy-900 px-5 text-sm font-semibold text-ivory hover:bg-navy-800 xl:inline-flex">
            Plan my trip
          </Link>
        </div>
      </div>
    </header>
  );
}
