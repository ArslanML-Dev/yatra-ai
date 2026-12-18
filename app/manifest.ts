import type { MetadataRoute } from "next";

/** Install as an app (home screen). Offline support: public/sw.js. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Yatra AI — Lucknow trip planner",
    short_name: "Yatra AI",
    description: "Plan, edit and carry your Lucknow trip — heritage, food and day-wise itineraries.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#0b1626",
    theme_color: "#0b1626",
    shortcuts: [{ name: "SOS: get help now", short_name: "SOS", url: "/sos", icons: [{ src: "/pwa-icon/192", sizes: "192x192" }] }],
    icons: [
      { src: "/pwa-icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa-icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/pwa-icon/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
