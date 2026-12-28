import { squareBrandIcon } from "@/lib/brand/square-icon";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

/** The browser tab icon: the logo, as large as the tile allows. */
export default function Icon() {
  return squareBrandIcon(size.width, 0.88, 6);
}
