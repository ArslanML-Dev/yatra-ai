import type { NextConfig } from "next";
import path from "node:path";

/**
 * Curated Wikimedia photos never change once sourced — the default 60s
 * cache meant Next re-fetched them constantly, which was enough to trip
 * Wikimedia's own rate limiting and show a broken image mid-session
 * (confirmed via real browser testing: 429s on repeated requests to the
 * same file). A year-long cache is safe here specifically because these
 * URLs are hand-curated, not user-submitted or frequently rotated.
 */
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

// React's dev mode needs eval() for debugging features (stack
// reconstruction) — it never uses eval() in production, so this is
// scoped strictly to development, not loosened for real deployments.
const scriptSrc =
  process.env.NODE_ENV === "development"
    ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
    : "script-src 'self' 'unsafe-inline'";

const CSP = [
  "default-src 'self'",
  "img-src 'self' data: blob: https://upload.wikimedia.org https://thumb.wikimedia.org https://tile.openstreetmap.org https://*.tile.openstreetmap.org",
  // tiles.openfreemap.org: free, keyless vector tiles for the 3D god's-eye map.
  // MapLibre runs its tile parser in a blob: worker.
  "worker-src 'self' blob:",
  "child-src blob:",
  scriptSrc,
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  // blob:/data: audio for the studio narrator voice (/api/ai/tts).
  "media-src 'self' blob: data:",
  // overpass.kumi.systems: the live query endpoint for Nearby Essentials.
  // overpass-api.de and its DNS-aliased siblings are deliberately not
  // listed here — see overpass-essentials-provider.ts for the evidence
  // that they 406 every real browser request regardless of app code.
  // api.open-meteo.com / air-quality-api.open-meteo.com: trip weather and
  // AQI (no key). routing.openstreetmap.de: FOSSGIS OSRM walk/drive routes,
  // with router.project-osrm.org as the backup for driving.
  // wss://generativelanguage.googleapis.com: live words while speaking.
  "connect-src 'self' https://yhrkfzpwckzkiwybkmxf.supabase.co https://tiles.openfreemap.org https://*.tile.openstreetmap.org https://overpass.kumi.systems https://api.open-meteo.com https://air-quality-api.open-meteo.com https://routing.openstreetmap.de https://router.project-osrm.org wss://generativelanguage.googleapis.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  turbopack: {
    root: path.resolve(__dirname),
  },
  images: {
    loader: "custom",
    loaderFile: "./lib/images/wikimedia-loader.ts",
    remotePatterns: [
      {
        protocol: "https",
        hostname: "upload.wikimedia.org",
      },
      {
        protocol: "https",
        hostname: "thumb.wikimedia.org",
      },
    ],
    minimumCacheTTL: ONE_YEAR_SECONDS,
  },
  async rewrites() {
    // A short address for uptime monitors.
    return [{ source: "/health", destination: "/api/health" }];
  },
  async redirects() {
    // The "modern" category was renamed to "culture" in 0.3.0.
    return [
      { source: "/explore/modern", destination: "/explore/culture", permanent: true },
      { source: "/admin", destination: "/dashboard", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: CSP },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
          // geolocation: Nearby Essentials / "Use my location". microphone:
          // voice input. Both are real, used features —
          // everything else stays denied.
          { key: "Permissions-Policy", value: "geolocation=(self), microphone=(self), camera=()" },
        ],
      },
      // Place and dish photos: a month in the browser, so a second visit costs nothing.
      { source: "/:dir(places|dishes)/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }] },
      // Recorded voices: without this the browser asks again on every visit.
      { source: "/voice/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }] },
      // Service worker (Next PWA guide): never cached by the browser, so
      // updates reach users; strict CSP for the worker script itself.
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'; connect-src 'self' https://tiles.openfreemap.org" },
        ],
      },
    ];
  },
};

export default nextConfig;
