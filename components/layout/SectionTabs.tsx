"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef } from "react";
import { activePage, sectionFor } from "@/lib/nav/sections";

/** The pages of the current section, as tabs under the header. */
export function SectionTabs() {
  const path = usePathname() ?? "/";
  const section = sectionFor(path);
  const active = section && activePage(section, path);
  const list = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);

  // One bar slides to the open page's tab instead of each tab having its own.
  useLayoutEffect(() => {
    const row = list.current;
    if (!row) return;
    const place = () => {
      const tab = row.querySelector<HTMLElement>("[aria-current=page]");
      if (!tab || !bar.current) return;
      const x = tab.getBoundingClientRect().left - row.getBoundingClientRect().left + row.scrollLeft;
      bar.current.style.transform = `translateX(${x}px) scaleX(${tab.offsetWidth / 100})`;
    };
    // Which sides have more tabs, so that side can fade (controls.css).
    const edges = () => {
      const left = row.scrollLeft > 4;
      const right = row.scrollLeft + row.clientWidth < row.scrollWidth - 4;
      row.dataset.more = [left && "left", right && "right"].filter(Boolean).join(" ");
    };
    // The open page's tab is always in sight, even when it is the last one.
    const tab = row.querySelector<HTMLElement>("[aria-current=page]");
    if (tab) row.scrollLeft += tab.getBoundingClientRect().left - (row.clientWidth - tab.offsetWidth) / 2;
    const update = () => {
      place();
      edges();
    };
    update();
    row.addEventListener("scroll", edges, { passive: true });
    const watch = new ResizeObserver(update);
    watch.observe(row);
    return () => {
      row.removeEventListener("scroll", edges);
      watch.disconnect();
    };
  }, [active?.href, section?.id]);

  if (!section || !active || section.pages.length < 2) return null;

  return (
    <nav aria-label={`${section.label} pages`} className="border-b border-sandstone-200 bg-white">
      <div ref={list} key={section.id} className="tab-row relative mx-auto max-w-7xl overflow-x-auto">
        <ul className="flex w-max px-2 sm:gap-1 sm:px-6">
        {section.pages.map((page) => {
          const on = page.href === active.href;
          return (
            <li key={page.href} className="shrink-0">
              <Link
                href={page.href}
                aria-current={on ? "page" : undefined}
                className={`flex min-h-12 items-center px-3 text-base font-semibold ${on ? "text-navy-900" : "text-ink-soft hover:text-navy-900"}`}
              >
                {page.label}
              </Link>
            </li>
          );
        })}
        </ul>
        <span ref={bar} aria-hidden="true" className="tab-bar absolute bottom-0 left-0 h-[5px] w-[100px] origin-left bg-board" />
      </div>
    </nav>
  );
}
