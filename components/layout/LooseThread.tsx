"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useState } from "react";

const SECRETS = [
  "You noticed. That is how tehzeeb begins.",
  "Come back at another hour. The city never says the same thing twice in a day.",
  "Two fish live in the Gomti. They only come up after dark.",
  "After you.",
  "No, please. After you.",
];

/** The loose end of the stitching under our name. Nothing says it can be pulled. */
export function LooseThread() {
  const [pulls, setPulls] = useState(0);
  return (
    <div className="mt-3">
      <button type="button" onClick={() => setPulls((n) => n + 1)} aria-label="A loose thread" className="block min-h-11 text-lamp">
        <svg key={pulls} viewBox="0 0 240 40" className={`h-10 w-60 ${pulls ? "thread-pulled" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M2 14H150" strokeDasharray="8 5" />
          <path className="thread-end" d="M156 13c12-1 17 3 14 9s-12 1-8-4 22-3 30 6 20 10 34 2" />
        </svg>
      </button>
      <p aria-live="polite" className="min-h-7 max-w-sm font-display text-lg text-ivory">{pulls > 0 && SECRETS[(pulls - 1) % SECRETS.length]}</p>
    </div>
  );
}
