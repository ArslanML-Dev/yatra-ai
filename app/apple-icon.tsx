import { squareBrandIcon } from "@/lib/brand/square-icon";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Larger version of icon.tsx for iOS home-screen bookmarks — same mark,
 * no rounded corners here since iOS applies its own mask. */
export default function AppleIcon() {
  return squareBrandIcon(size.width);
}
