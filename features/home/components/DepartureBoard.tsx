// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import Link from "next/link";
import { SECTIONS } from "@/lib/nav/sections";
import { FlapText } from "./FlapText";

const ROWS = SECTIONS.flatMap((s) => s.pages.map((p) => ({ ...p, sos: s.id === "sos" })));

/** The whole app as a departure board: every page is a row you can board. */
export function DepartureBoard() {
  return (
    <section aria-labelledby="hub-title" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-20">
      <h2 id="hub-title" className="text-[clamp(1.9rem,5vw,2.9rem)] leading-none text-navy-900">Where do you want to go?</h2>
      <div className="mt-6 rounded-2xl border-[6px] border-[#3a4046] bg-board-ink px-3 py-2 sm:px-6">
        <ul className="gap-x-12 lg:columns-2">
          {ROWS.map((row) => (
            <li key={row.href} className="break-inside-avoid border-b border-white/12">
              <Link href={row.href} className="group flex min-h-[4.5rem] flex-col justify-center gap-0.5 py-2 text-white sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <span className="font-display text-[1.45rem] leading-tight sm:text-[1.6rem]">
                  <FlapText text={row.label} />
                </span>
                <span className={`text-base leading-snug underline-offset-4 group-hover:underline sm:text-right ${row.sos ? "text-[#ff9d94]" : "text-white/75"}`}>{row.hint}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
