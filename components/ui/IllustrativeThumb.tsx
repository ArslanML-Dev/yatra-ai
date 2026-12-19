// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { illustrativePhoto } from "@/lib/images/illustrative";

/**
 * A square thumbnail for a place with no photo of its own: a free-licensed
 * photo of the same kind of place, marked "Illustrative" so it is never
 * mistaken for the spot itself.
 */
export function IllustrativeThumb({ kind, size = 88, label }: { kind: string; size?: number; label: string }) {
  const photo = illustrativePhoto(kind);
  return (
    <div className="relative shrink-0 overflow-hidden rounded-lg bg-sandstone-100" style={{ width: size, height: size }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photo.url} alt={`Illustrative photo for ${label}`} title={photo.credit} loading="lazy" className="h-full w-full object-cover" />
      <span className="absolute inset-x-0 bottom-0 bg-navy-950/70 py-0.5 text-center text-[0.6rem] font-semibold uppercase tracking-wide text-ivory">
        Illustrative
      </span>
    </div>
  );
}
