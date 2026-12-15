// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Coordinates } from "@/types/place";

/** Google Earth web, tilted 3D view: @lat,lng,altitude a,range d,fov y,heading h,tilt t,roll r.
 * 3D buildings appear only where Google has 3D imagery. */
export function buildEarthUrl({ lat, lng }: Coordinates): string {
  return `https://earth.google.com/web/@${lat},${lng},0a,800d,35y,0h,60t,0r`;
}
