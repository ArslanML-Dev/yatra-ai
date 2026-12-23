// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { ICON_PATHS, type IconName } from "./icon-paths";

/** One line icon in the current text colour. Decorative: the words beside it carry the meaning. */
export function Icon({ name, className = "h-5 w-5", filled = false, rotate = 0 }: { name: IconName; className?: string; filled?: boolean; rotate?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`inline-block shrink-0 ${className}`}
      style={rotate ? { transform: `rotate(${rotate}deg)` } : undefined}
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}
