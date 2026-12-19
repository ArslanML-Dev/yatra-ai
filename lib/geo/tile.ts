// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Coordinates } from "@/types/place";

const TILE = 256;

/** Which OSM tile holds a point at `zoom`, and the point's pixel inside it. */
export function tileFor(c: Coordinates, zoom = 17): { x: number; y: number; px: number; py: number } {
  const n = 2 ** zoom;
  const fx = ((c.lng + 180) / 360) * n;
  const lat = (c.lat * Math.PI) / 180;
  const fy = ((1 - Math.log(Math.tan(lat) + 1 / Math.cos(lat)) / Math.PI) / 2) * n;
  const x = Math.floor(fx);
  const y = Math.floor(fy);
  return { x, y, px: Math.round((fx - x) * TILE), py: Math.round((fy - y) * TILE) };
}

