"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils/cn";

const TABS = [
  { href: "/", label: "Home", match: (p: string) => p === "/", icon: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" },
  { href: "/search", label: "Search", match: (p: string) => p.startsWith("/search"), icon: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-3.5-3.5" },
  { href: "/map", label: "Map", match: (p: string) => p.startsWith("/map") || p.startsWith("/essentials"), icon: "M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14" },
  { href: "/plan/itinerary", label: "Trips", match: (p: string) => p.startsWith("/plan") || p.startsWith("/saved"), icon: "M4 7h16v12H4zM9 7V5h6v2M4 12h16" },
] as const;

/** Thumb-reachable navigation on phones; hidden from the small breakpoint up. */
export function BottomNav() {
  const pathname = usePathname() ?? "/";

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-sandstone-200 bg-ivory/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden"
    >
      <ul className="grid grid-cols-5">
        {TABS.map((tab) => {
          const active = tab.match(pathname);
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold",
                  active ? "text-saffron-600" : "text-ink-soft",
                )}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" className="h-6 w-6" aria-hidden="true">
                  <path d={tab.icon} />
                </svg>
                {tab.label}
              </Link>
            </li>
          );
        })}
        <li>
          <Link
            href="/sos"
            aria-current={pathname.startsWith("/sos") ? "page" : undefined}
            className="flex h-16 flex-col items-center justify-center gap-1 text-xs font-bold text-red-700"
          >
            <span className="flex h-7 min-w-10 items-center justify-center rounded-full bg-red-600 px-2 text-[11px] font-extrabold tracking-wide text-white">
              SOS
            </span>
            Help
          </Link>
        </li>
      </ul>
    </nav>
  );
}
