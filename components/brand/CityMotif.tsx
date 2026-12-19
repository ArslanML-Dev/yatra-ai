// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { activeCityTheme } from "@/lib/theme/city-themes";

/**
 * A repeating row of the active city's architecture, drawn in CSS from
 * the [data-city] variables, so a new city only swaps the shape.
 */
export function CityMotif({ className = "" }: { className?: string }) {
  const theme = activeCityTheme();
  return <div role="img" aria-label={theme.motifLabel} className={`city-motif ${className}`} />;
}
