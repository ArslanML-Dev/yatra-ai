// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { ImageResponse } from "next/og";
import { DOME, IVORY, LAMP, PILLAR, TILE } from "./pillar";

/** The logo on its indigo tile. `share` is how much of the tile the pillar
 * fills: the default stays inside Android's maskable safe zone. iOS and Android
 * cut their own corners, so only the browser tab asks for a `radius`. */
export function squareBrandIcon(px: number, share = 0.58, radius = 0): ImageResponse {
  const glyph = Math.round(px * share);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: TILE, borderRadius: radius }}>
        <svg width={glyph} height={glyph} viewBox="0 0 100 100">
          <path d={PILLAR} fill={IVORY} />
          <path d={DOME} fill={LAMP} />
        </svg>
      </div>
    ),
    { width: px, height: px },
  );
}
