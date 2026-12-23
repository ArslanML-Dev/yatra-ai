// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import Link from "next/link";
import { SECTIONS } from "@/lib/nav/sections";

/** The whole app on one screen: the same sections as the tab bar, with their pages. */
export function SectionHub() {
  const sos = SECTIONS.find((s) => s.id === "sos")!.pages[0];
  return (
    <section aria-labelledby="hub-title" className="mx-auto max-w-6xl px-6 py-14 md:py-20">
      <h2 id="hub-title" className="max-w-2xl font-display text-[clamp(1.9rem,6vw,2.75rem)] leading-[1.08] text-navy-900">Everything for your trip</h2>
      <div className="mt-8 grid grid-cols-1 gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-[1.1fr_1.1fr_1fr]">
        {SECTIONS.filter((s) => s.pages.length > 1).map((s) => (
          <div key={s.id}>
            <h3 className="border-b-2 border-saffron-500 pb-2 font-display text-xl text-navy-900">{s.label}</h3>
            <ul>
              {s.pages.map((p) => (
                <li key={p.href} className="border-b border-sandstone-200">
                  <Link href={p.href} className="group flex min-h-16 flex-col justify-center py-2">
                    <span className="font-semibold text-navy-900 underline-offset-4 group-hover:underline">{p.label}</span>
                    <span className="text-sm text-ink-soft">{p.hint}</span>
                  </Link>
                </li>
              ))}
              {s.id === "around" && (
                <li className="border-b border-sandstone-200">
                  <Link href="/essentials" className="group flex min-h-16 flex-col justify-center py-2">
                    <span className="font-semibold text-navy-900 underline-offset-4 group-hover:underline">Nearby</span>
                    <span className="text-sm text-ink-soft">ATMs, medicine, food and shops around you</span>
                  </Link>
                </li>
              )}
            </ul>
          </div>
        ))}
      </div>
      <Link href={sos.href} className="mt-8 flex min-h-14 flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl bg-red-700 px-5 py-3 text-[#fffaf0] hover:bg-red-800">
        <span className="text-lg font-bold">SOS</span>
        <span>{sos.hint}. Add your contacts before you travel.</span>
      </Link>
    </section>
  );
}
