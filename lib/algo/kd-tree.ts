// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { haversineDistanceKm } from "@/lib/geo/distance";
import type { Coordinates } from "@/types/place";

interface Node<T> {
  item: T;
  at: Coordinates;
  left: Node<T> | null;
  right: Node<T> | null;
}

/** A little under the true length of a degree of latitude, so no branch is cut too early. */
const KM_PER_DEGREE = 110;

/**
 * Points on the map, split by longitude and latitude in turn. "What is within
 * 5 km of here?" skips every half of the city that lies too far away, instead
 * of measuring the distance to every point.
 */
export class KdTree<T> {
  private readonly root: Node<T> | null;

  constructor(items: T[], at: (item: T) => Coordinates) {
    this.root = build(items.map((item) => ({ item, at: at(item) })), 0);
  }

  /** Everything within `km` of `center`, in no particular order. */
  within(center: Coordinates, km: number): { item: T; distanceKm: number }[] {
    const found: { item: T; distanceKm: number }[] = [];
    // A degree of longitude shrinks away from the equator; use its size at the far edge of the circle.
    const edge = Math.min(89, Math.abs(center.lat) + km / KM_PER_DEGREE);
    const kmPerLng = KM_PER_DEGREE * Math.cos((edge * Math.PI) / 180);

    const visit = (node: Node<T> | null, depth: number): void => {
      if (!node) return;
      const distanceKm = haversineDistanceKm(center, node.at);
      if (distanceKm <= km) found.push({ item: node.item, distanceKm });
      const gapKm = depth % 2 === 0 ? (center.lng - node.at.lng) * kmPerLng : (center.lat - node.at.lat) * KM_PER_DEGREE;
      if (gapKm <= km) visit(node.left, depth + 1);
      if (gapKm >= -km) visit(node.right, depth + 1);
    };
    visit(this.root, 0);
    return found;
  }
}

function build<T>(points: { item: T; at: Coordinates }[], depth: number): Node<T> | null {
  if (points.length === 0) return null;
  const axis = depth % 2 === 0 ? "lng" : "lat";
  points.sort((a, b) => a.at[axis] - b.at[axis]);
  const mid = points.length >> 1;
  return { ...points[mid], left: build(points.slice(0, mid), depth + 1), right: build(points.slice(mid + 1), depth + 1) };
}
