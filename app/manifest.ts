import type { MetadataRoute } from "next";

/**
 * Installs Yatranama as an app on phones, tablets and laptops (Chrome, Edge,
 * Safari "Add to Home Screen"). The same manifest feeds the Android
 * Play Store build in android/ (a Trusted Web Activity). Offline: public/sw.js.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Yatranama — Your personalised AI travel companion",
    short_name: "Yatranama",
    description: "Explore cities, pick hotels, get a plan made for you, ride at fair prices and get help fast. Starting with Lucknow.",
    start_url: "/?source=app",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#14171a",
    theme_color: "#14171a",
    categories: ["travel", "navigation", "lifestyle"],
    lang: "en-IN",
    dir: "ltr",
    prefer_related_applications: false,
    shortcuts: [
      { name: "Plan my trip", short_name: "Plan", url: "/plan", icons: [{ src: "/pwa-icon/192", sizes: "192x192" }] },
      { name: "Find a hotel", short_name: "Hotels", url: "/hotels", icons: [{ src: "/pwa-icon/192", sizes: "192x192" }] },
      { name: "Nearby", short_name: "Nearby", url: "/essentials", icons: [{ src: "/pwa-icon/192", sizes: "192x192" }] },
      { name: "SOS: get help now", short_name: "SOS", url: "/sos", icons: [{ src: "/pwa-icon/192", sizes: "192x192" }] },
    ],
    icons: [
      { src: "/pwa-icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa-icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/pwa-icon/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
