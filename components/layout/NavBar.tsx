"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Wordmark } from "@/components/brand/Wordmark";
import { ProfileTrigger } from "@/features/profile/components/ProfileTrigger";
import { SiteSearch } from "@/features/search/components/SiteSearch";
import { InstallButton } from "@/components/pwa/InstallButton";
import { SECTIONS, sectionFor } from "@/lib/nav/sections";
import { BackButton } from "./BackButton";
import { LanguagePicker } from "./LanguagePicker";
import { ThemeToggle } from "./ThemeToggle";

/** Back, home, the five sections (on wide screens) and the site-wide tools. */
export function NavBar() {
  const path = usePathname() ?? "/";
  const current = sectionFor(path)?.id;
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const check = () => setScrolled(window.scrollY > 40);
    check();
    window.addEventListener("scroll", check, { passive: true });
    return () => window.removeEventListener("scroll", check);
  }, []);
  /** At the top of the homepage the header lies on the dusk sky, so it is always light on dark there. */
  const onSky = path === "/" && !scrolled;

  return (
    <header data-theme={onSky ? "dark" : undefined} className={`sticky top-0 z-50 text-ink transition-colors duration-200 ${onSky ? "bg-transparent" : "bg-ivory shadow-[0_1px_0_var(--color-sandstone-200)]"}`}>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2 sm:gap-3 sm:px-6">
        <div className="flex shrink-0 items-center gap-1">
          <BackButton />
          <Link href="/" className="flex min-h-11 shrink-0 items-center text-navy-900" aria-label="Yatranama home">
            <Wordmark compact={path !== "/"} />
          </Link>
        </div>

        <nav aria-label="Main" className="hidden items-center gap-1 whitespace-nowrap text-base font-semibold lg:flex">
          {SECTIONS.map((s) => {
            const on = s.id === current;
            const tone = s.id === "sos" ? "text-gulabi-500 hover:bg-sandstone-100" : on ? "text-saffron-600 shadow-[inset_0_-3px_0_var(--color-saffron-600)]" : onSky ? "text-ink" : "text-ink-soft hover:text-ink";
            return (
              <Link key={s.id} href={s.pages[0].href} aria-current={on ? "true" : undefined} className={`flex min-h-11 items-center rounded-lg px-3 xl:px-4 ${tone}`}>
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
          <Link href="/plan" className="hidden min-h-11 items-center whitespace-nowrap rounded-lg bg-board px-5 text-base font-bold text-board-ink hover:bg-saffron-400 xl:inline-flex">
            Plan my trip
          </Link>
        </div>
      </div>
    </header>
  );
}
