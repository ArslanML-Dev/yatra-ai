// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useId } from "react";
import type { Couplet } from "@/lib/data/lucknow-verses";

/** The same rise and fall, drawn for a wide screen and for a phone. */
const SHAPES = [
  { className: "verse-wide", viewBox: "0 0 1200 330", size: 60, lines: ["M20 120C210 40 380 40 600 96S980 150 1180 70", "M20 250C240 190 420 200 620 244S1000 280 1180 212"], thread: "M330 300C520 268 660 300 820 306S1060 296 1180 254" },
  { className: "verse-narrow", viewBox: "0 0 360 140", size: 20, lines: ["M4 48C64 24 120 24 184 42S300 56 356 34", "M4 96C70 74 130 80 188 94S304 104 356 84"], thread: "M120 118C170 106 210 118 256 121S330 116 356 102" },
];

/**
 * A couplet whose words rise and fall along a curve, like a phrase in a slow
 * song: the first half calls from the left, the second answers from the right.
 * SiteMotion draws it in once, from the first word to the last.
 * The plain paragraph is what screen readers and the translator use.
 */
export function Verse({ verse }: { verse: Couplet }) {
  const id = useId();
  return (
    <div className="verse" data-verse>
      <p className="verse-plain">{verse.join(" ")}</p>
      {SHAPES.map((s) => (
        <svg key={s.className} viewBox={s.viewBox} className={s.className} fontSize={s.size} aria-hidden="true">
          {s.lines.map((d, i) => (
            <g key={d}>
              <path id={`${id}${s.className}${i}`} d={d} fill="none" />
              <mask id={`${id}${s.className}m${i}`} maskUnits="userSpaceOnUse" x="-20" y="-20" width="1240" height="370">
                {/* Twice the letter height, and lifted, so tails and capitals are inside it. */}
                <path data-verse-pull pathLength={1} d={d} transform={`translate(0 ${-s.size * 0.25})`} stroke="#fff" strokeWidth={s.size * 1.9} strokeDasharray="1" strokeLinecap="square" fill="none" />
              </mask>
              <g mask={`url(#${id}${s.className}m${i})`}>
                <text textAnchor={i ? "end" : "start"}>
                  <textPath href={`#${id}${s.className}${i}`} startOffset={i ? "100%" : "0"}>{verse[i]}</textPath>
                </text>
              </g>
            </g>
          ))}
          <path className="verse-thread" data-verse-thread d={s.thread} />
        </svg>
      ))}
    </div>
  );
}
