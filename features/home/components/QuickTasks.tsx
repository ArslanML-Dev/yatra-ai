// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import Link from "next/link";

const TASKS = [
  { href: "/essentials?category=food", label: "Find food near me", hint: "Also ATMs, medicine, shops", icon: "M7 3v7a2.5 2.5 0 0 1-2.500 2.500M4.500 3v9.500V21M17 21v-7M17 14c-2 0-3-1.700-3-5s1.300-6 3-6z" },
  { href: "/directions", label: "Get directions", hint: "Walk, metro, auto or cab", icon: "M12 2.500 21.500 12 12 21.500 2.500 12zM9 15v-3.500h5.500M12.500 9l2.500 2.500-2.500 2.500" },
  { href: "/trains", label: "Track my train", hint: "Where it is and every stop", icon: "M6 4h12a1.500 1.500 0 0 1 1.500 1.500V16a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2V5.500A1.500 1.500 0 0 1 6 4zM4.500 11h15M8 18l-2 3M16 18l2 3M8.500 14.500h.01M15.500 14.500h.01" },
  { href: "/explore", label: "See the city", hint: "Monuments, markets, parks", icon: "M4 21V11l8-7 8 7v10M9 21v-6a3 3 0 0 1 6 0v6M3 21h18" },
  { href: "/sos", label: "Emergency help", hint: "Call 112, share location", icon: "M12 3l8 3v6c0 4.500-3.300 7.700-8 9-4.700-1.300-8-4.500-8-9V6zM12 8v5M12 16h.01", urgent: true },
];

/** The five things people come for, in one quiet row: a picture, a word, one tap. */
export function QuickTasks() {
  return (
    <section aria-label="What do you need?" className="border-b border-sandstone-200 bg-white">
      <ul className="mx-auto max-w-7xl px-4 sm:px-6 lg:grid lg:grid-cols-5">
        {TASKS.map((t) => (
          <li key={t.href} className="border-b border-sandstone-200 last:border-0 lg:border-b-0">
            <Link href={t.href} className="group flex min-h-[4.75rem] items-center gap-4 py-3 lg:h-full lg:items-start lg:py-8 lg:pr-6">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className={`h-7 w-7 shrink-0 ${t.urgent ? "text-red-700" : "text-saffron-600"}`} aria-hidden="true">
                <path d={t.icon} />
              </svg>
              <span className="min-w-0 flex-1">
                <span className={`block text-lg font-semibold leading-tight underline-offset-4 group-hover:underline ${t.urgent ? "text-red-700" : "text-navy-900"}`}>{t.label}</span>
                <span className="mt-1 block text-base leading-snug text-ink-soft">{t.hint}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
