// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { WIDE_PHOTOS, type WidePhotoName } from "@/lib/data/wide-photos";

interface WidePhotoProps {
  name: WidePhotoName;
  sizes?: string;
  /** For the picture at the top of a page: loaded first, not lazily. */
  priority?: boolean;
  className?: string;
}

/** One large photo that fills its frame. Phones get the small file. */
export function WidePhoto({ name, sizes = "100vw", priority, className = "" }: WidePhotoProps) {
  const src = (width: number) => `/lucknow/wide/${name}-${width}.webp`;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src(1800)} srcSet={`${src(900)} 900w, ${src(1800)} 1800w`} sizes={sizes} alt={WIDE_PHOTOS[name].alt} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} className={`absolute inset-0 h-full w-full object-cover ${className}`} />
  );
}
