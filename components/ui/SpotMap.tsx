// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Coordinates } from "@/types/place";
import { tileFor } from "@/lib/geo/tile";
import { Icon } from "@/components/ui/Icon";

const ZOOM = 17;

/**
 * The street map around a place, filling its parent with the place in the
 * middle. Stands in for a photo we don't have, and says so. If the map
 * can't load, the parent's own background shows.
 */
export function SpotMap({ at, label, small = false }: { at: Coordinates; label: string; small?: boolean }) {
  const { x, y, px, py } = tileFor(at, ZOOM);
  const reach = small ? [0] : [-1, 0, 1];
  // Small thumbs are 6rem at most: one tile, kept inside its edges.
  const inside = (v: number) => (small ? Math.min(208, Math.max(48, v)) : v);
  return (
    <span role="img" aria-label={`Street map around ${label}`} className="absolute inset-0 overflow-hidden">
      <span className="absolute left-1/2 top-1/2 block" style={{ translate: `${-inside(px)}px ${-inside(py)}px` }}>
        {reach.flatMap((dy) =>
          reach.map((dx) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={`${dx}${dy}`}
              src={`https://tile.openstreetmap.org/${ZOOM}/${x + dx}/${y + dy}.png`}
              alt=""
              loading="lazy"
              decoding="async"
              width={256}
              height={256}
              className="absolute max-w-none"
              style={{ left: dx * 256, top: dy * 256 }}
              // A tile can fail before React wakes up, when onError is not listening yet.
              ref={(img) => {
                if (img?.complete && !img.naturalWidth) img.style.visibility = "hidden";
              }}
              onError={(e) => (e.currentTarget.style.visibility = "hidden")}
            />
          )),
        )}
      </span>
      {!small && (
        <>
          <Icon name="pin" className="absolute left-1/2 top-1/2 h-9 w-9 -translate-x-1/2 -translate-y-full text-red-700" />
          <span className="absolute inset-x-0 bottom-0 bg-black/75 px-3 py-1.5 text-center text-sm text-white">Map, no photo yet. © OpenStreetMap</span>
        </>
      )}
    </span>
  );
}
