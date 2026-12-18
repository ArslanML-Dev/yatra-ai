// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

// Wikimedia serves these thumbnail widths straight from its global CDN.
const WIDTHS = [330, 500, 960, 1280];

/**
 * next/image loader: asks Wikimedia's CDN for the right-sized thumbnail
 * directly, instead of routing every photo through the server's image
 * optimiser (slow on first view and rate-limited on the free plan).
 * Local images are served as they are.
 */
export default function wikimediaLoader({ src, width }: { src: string; width: number }): string {
  if (!/^https:\/\/(?:thumb|upload)\.wikimedia\.org\/.+\/\d+px-[^/]+$/.test(src)) return src;
  const size = WIDTHS.find((w) => w >= width) ?? WIDTHS[WIDTHS.length - 1];
  return src.replace(/\/\d+px-([^/]+)$/, `/${size}px-$1`);
}
