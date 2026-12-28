// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { SCALLOPED_ARCH } from "@/features/home/lucknow-shapes";

/** The arch as a picture to cut with. A clip-path that points at an <svg> loses its shape while pages change. */
const ARCH = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1" preserveAspectRatio="none"><path d="${SCALLOPED_ARCH}"/></svg>`)}")`;

/** One picture, or one for each arch. */
export interface View {
  src: string;
  /** Where to look in the picture, as in CSS object-position. */
  at?: string;
}

/**
 * A baradari is the open pavilion of the Nawabs' gardens: a wall of arches with
 * the view behind it. With one view, all the arches look out on the same scene;
 * with several, each arch holds its own. Every arch is edged in gold thread.
 * Decoration only: screen readers skip it.
 */
export function Baradari({ views, arches = 3 }: { views: View[]; arches?: number }) {
  const shared = views.length === 1;
  const count = shared ? arches : views.length;
  return (
    <div className="baradari" data-shared={shared || undefined} style={{ "--arches": count, "--arch": ARCH } as React.CSSProperties} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const view = views[shared ? 0 : i];
        return (
          <div key={i} className="bay" style={{ "--i": i } as React.CSSProperties}>
            <div className="bay-view">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={view.src} alt="" decoding="async" style={{ objectPosition: view.at }} />
            </div>
            <svg viewBox="0 0 1 1" preserveAspectRatio="none">
              <path d={SCALLOPED_ARCH} vectorEffect="non-scaling-stroke" />
            </svg>
          </div>
        );
      })}
    </div>
  );
}
