"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SECTIONS, sectionFor, type Section } from "@/lib/nav/sections";

const ICON: Record<Exclude<Section["id"], "sos">, string> = {
  explore: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.5 8.5l-2 5-5 2 2-5z",
  trips: "M5 6h14v14H5zM5 10h14M9 4v4M15 4v4",
  around: "M5 16V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v8zM5 12h14M8 16v3M16 16v3",
  nearby: "M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
};

/** The five sections within thumb's reach on phones and tablets. */
export function BottomNav() {
  const current = sectionFor(usePathname() ?? "/")?.id;

  const at = SECTIONS.findIndex((s) => s.id === current);

  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-sandstone-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
      <ul className="relative mx-auto grid max-w-xl grid-cols-5">
        {SECTIONS.map((s) => (
          <li key={s.id}>
            <Link
              href={s.pages[0].href}
              aria-current={s.id === current ? "true" : undefined}
              className={`flex h-16 flex-col items-center justify-center gap-1 whitespace-nowrap text-xs font-semibold ${s.id === current ? "text-saffron-600" : "text-ink-soft"}`}
            >
              {s.id === "sos" ? (
                <>
                  <span className="flex h-6 min-w-10 items-center justify-center rounded-lg bg-red-600 px-2 text-[11px] font-extrabold tracking-wide text-[#fff]">SOS</span>
                  Help
                </>
              ) : (
                <>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" className="h-6 w-6" aria-hidden="true">
                    <path d={ICON[s.id]} />
                  </svg>
                  {s.label}
                </>
              )}
            </Link>
          </li>
        ))}
        <li aria-hidden="true" className="nav-bar" style={{ transform: `translateX(${Math.max(at, 0) * 100}%)`, opacity: at < 0 ? 0 : 1 }} />
      </ul>
    </nav>
  );
}
