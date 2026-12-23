"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { activePage, sectionFor } from "@/lib/nav/sections";

/** The pages of the current section, as tabs under the header. */
export function SectionTabs() {
  const path = usePathname() ?? "/";
  const section = sectionFor(path);
  const active = section && activePage(section, path);
  if (!section || !active || section.pages.length < 2) return null;

  return (
    <nav aria-label={`${section.label} pages`} className="border-b border-sandstone-200 bg-ivory">
      <ul className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-3 sm:px-6">
        {section.pages.map((page) => {
          const on = page.href === active.href;
          return (
            <li key={page.href} className="shrink-0">
              <Link
                href={page.href}
                aria-current={on ? "page" : undefined}
                className={`flex min-h-12 items-center border-b-[3px] px-3 text-sm font-semibold ${on ? "border-saffron-600 text-navy-900" : "border-transparent text-ink-soft hover:text-navy-900"}`}
              >
                {page.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
