import type { MetadataRoute } from "next";

/**
 * Installs Yatra AI as an app on phones, tablets and laptops (Chrome, Edge,
 * Safari "Add to Home Screen"). The same manifest feeds the Android
 * Play Store build in android/ (a Trusted Web Activity). Offline: public/sw.js.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Yatra AI — Your personalised AI travelling agent",
    short_name: "Yatra AI",
    description: "Explore cities, pick hotels, get a plan made for you, ride at fair prices and get help fast. Starting with Lucknow.",
    start_url: "/?source=app",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#0b1626",
    theme_color: "#0b1626",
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
