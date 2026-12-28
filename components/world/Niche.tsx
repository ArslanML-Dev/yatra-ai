// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { SCALLOPED_ARCH } from "@/features/home/lucknow-shapes";

/** The arch's shoulders swell a little past 0 to 1, so the picture and the thread share a slightly wider frame. */
const FRAME = "-0.04 0 1.08 1";
const ARCH = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${FRAME}" preserveAspectRatio="none"><path d="${SCALLOPED_ARCH}"/></svg>`)}")`;

/** One picture in one of Lucknow's scalloped arches, edged in gold thread. The words go under it, centred. */
export function Niche({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={`niche ${className}`} style={{ "--arch": ARCH } as React.CSSProperties}>
      <span className="niche-view">{children}</span>
      <svg viewBox={FRAME} preserveAspectRatio="none" aria-hidden="true">
        <path d={SCALLOPED_ARCH} vectorEffect="non-scaling-stroke" />
      </svg>
    </span>
  );
}
