// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/** [longitude, latitude], the order map libraries use. */
export type LngLat = [number, number];

/** South-west and north-east corners around the points (a tiny box for one point). */
export function boundsOf(points: LngLat[]): [LngLat, LngLat] {
  if (points.length === 0) return [[0, 0], [0, 0]];
  let [w, s] = points[0];
  let [e, n] = points[0];
  for (const [x, y] of points) {
    w = Math.min(w, x);
    e = Math.max(e, x);
    s = Math.min(s, y);
    n = Math.max(n, y);
  }
  const min = 0.004;
  if (e - w < min) [w, e] = [w - min / 2, e + min / 2];
  if (n - s < min) [s, n] = [s - min / 2, n + min / 2];
  return [[w, s], [e, n]];
}

/** Compass bearing from a to b in degrees (0 = north, 90 = east). */
export function bearingDeg(a: LngLat, b: LngLat): number {
  const toRad = Math.PI / 180;
  const [lng1, lat1] = [a[0] * toRad, a[1] * toRad];
  const [lng2, lat2] = [b[0] * toRad, b[1] * toRad];
  const y = Math.sin(lng2 - lng1) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(lng2 - lng1);
  return ((Math.atan2(y, x) / toRad) + 360) % 360;
}

/**
 * A gentle curve from a to b (quadratic Bezier bowed to one side by
 * `bow` of the distance), as `steps + 1` points. It shows the order of
 * stops from above; it is not the road route.
 */
export function arcBetween(a: LngLat, b: LngLat, steps = 32, bow = 0.18): LngLat[] {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const c: LngLat = [(a[0] + b[0]) / 2 - dy * bow, (a[1] + b[1]) / 2 + dx * bow];
  const out: LngLat[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    out.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]);
  }
  return out;
}
