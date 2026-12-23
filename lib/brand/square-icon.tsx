// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { ImageResponse } from "next/og";

/** The gateway mark in yellow on black, square and unrounded (iOS and Android apply
 * their own mask). The glyph fills 2/3 of the tile, inside the maskable
 * safe zone. Used by apple-icon.tsx and the PWA install icons. */
export function squareBrandIcon(px: number): ImageResponse {
  const glyph = Math.round((px * 2) / 3);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#14171a",
        }}
      >
        <svg width={glyph} height={glyph} viewBox="0 0 24 24" fill="none" stroke="#ffc800" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 21V10.5L12 4l8 6.5V21" />
          <path d="M9 21v-6a3 3 0 0 1 6 0v6" />
          <path d="M4 21h16" />
        </svg>
      </div>
    ),
    { width: px, height: px },
  );
}
