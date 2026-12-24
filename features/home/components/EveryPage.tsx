// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import Link from "next/link";
import { SECTIONS } from "@/lib/nav/sections";

/** Sections with one page would repeat their own name, so they share a heading. */
const GROUPS = [
  ...SECTIONS.filter((s) => s.pages.length > 1).map((s) => ({ title: s.label, pages: s.pages })),
  { title: "Right now", pages: SECTIONS.filter((s) => s.pages.length === 1).flatMap((s) => s.pages) },
];

/** Every page of the site, beside a corridor of the Bhool Bhulaiya, Lucknow's famous maze. */
export function EveryPage() {
  return (
    <section aria-labelledby="pages-title" className="mt-20 md:mt-28">
      <div className="grid lg:grid-cols-[1fr_1.35fr]">
        <div className="relative h-[20rem] overflow-hidden sm:h-[26rem] lg:h-auto">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/lucknow/bhool-bhulaiya.webp" loading="lazy" alt="A long white corridor of arches inside Bara Imambara" className="maze-photo absolute inset-0 h-full w-full object-cover object-[50%_45%]" />
        </div>
        <div className="px-4 py-12 sm:px-6 lg:px-16 lg:py-20">
          <h2 id="pages-title" className="home-title">Get lost in the Bhool Bhulaiya, not here</h2>
          <p className="mt-3 text-lg text-ink-soft">Everything Yatra can do, one tap away.</p>
          <div className="mt-8 columns-2 gap-x-6 sm:gap-x-12">
            {GROUPS.map((g) => (
              <div key={g.title} className="mb-8 break-inside-avoid">
                <h3 className="text-2xl leading-tight text-navy-900">{g.title}</h3>
                <ul className="mt-1">
                  {g.pages.map((p) => (
                    <li key={p.href} className="border-b border-sandstone-300">
                      <Link href={p.href} className="group flex min-h-14 flex-col justify-center py-2">
                        <span className={`font-semibold leading-tight underline-offset-4 group-hover:underline ${p.href === "/sos" ? "text-red-700" : "text-saffron-600"}`}>{p.label}</span>
                        <span className="hidden text-base leading-snug text-ink-soft sm:block">{p.hint}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
