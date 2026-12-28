// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { DOME, LETTERS, LETTERS_WIDTH, PILLAR } from "@/lib/brand/pillar";

/**
 * The logo: the pillar, then the name in the same letters whatever language is chosen. The dome is
 * always gold. `compact` keeps only the pillar on phones, where a back button takes the room. */
export function Wordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span translate="no" className="inline-flex items-center gap-1.5 sm:gap-2">
      <svg viewBox="0 0 100 100" className="h-7 w-7 sm:h-8 sm:w-8 shrink-0" aria-hidden="true">
        <path d={PILLAR} fill="currentColor" />
        <path d={DOME} className="logo-dome" />
      </svg>
      <svg viewBox={`0 -62 ${LETTERS_WIDTH} 66`} className={`h-3.5 w-auto shrink-0 sm:h-[1.35rem] ${compact ? "max-sm:hidden" : ""}`} role="img" aria-label="Yatranama">
        <path d={LETTERS} fill="currentColor" />
      </svg>
    </span>
  );
}
