// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Coordinates } from "@/types/place";
import { tileFor } from "@/lib/geo/tile";
import { Icon } from "@/components/ui/Icon";

const TILE = 256;
const ZOOM = 17;

/**
 * A street-level map crop of a spot with a pin on it: the roads and
 * buildings a visitor will actually see around them, so they can check
 * they are heading to the right place. One OpenStreetMap tile, lazy.
 */
export function MapThumb({ at, size = 88, label }: { at: Coordinates; size?: number; label: string }) {
  const { x, y, px, py } = tileFor(at);
  const clamp = (v: number) => Math.min(0, Math.max(size - TILE, v));
  const bx = clamp(size / 2 - px);
  const by = clamp(size / 2 - py);
  return (
    <div
      role="img"
      aria-label={`Street map around ${label}`}
      className="relative shrink-0 overflow-hidden rounded-lg border border-sandstone-200 bg-sandstone-100"
      style={{ width: size, height: size }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`https://tile.openstreetmap.org/${ZOOM}/${x}/${y}.png`}
        alt=""
        loading="lazy"
        decoding="async"
        width={TILE}
        height={TILE}
        className="absolute max-w-none"
        style={{ left: bx, top: by }}
      />
      <span aria-hidden="true" className="absolute -translate-x-1/2 -translate-y-full text-xl drop-shadow" style={{ left: px + bx, top: py + by }}>
        <Icon name="pin" />
      </span>
    </div>
  );
}
