// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/**
 * Lucknow's skyline as three silhouette layers, built from a few shape
 * helpers rather than traced artwork: the long hall and domes of Bara
 * Imambara (far), Rumi Darwaza's great gateway (middle), and the
 * Husainabad clock tower with Chhota Imambara's onion dome (near).
 * Stylised, not to scale. viewBox is 1600 x 420; the base sits at y=420.
 */

export const SKYLINE_W = 1600;
export const SKYLINE_H = 420;
const BASE = SKYLINE_H;

const rect = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}Z`;

/** A small round bead (two arcs). */
const ball = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;

/** An onion dome sitting on a drum, with a finial. */
function dome(cx: number, baseY: number, r: number): string {
  const top = baseY - r * 2.1;
  return [
    rect(cx - r * 0.95, baseY - r * 0.35, r * 1.9, r * 0.35),
    `M${cx - r} ${baseY - r * 0.35}`,
    `C${cx - r * 1.15} ${baseY - r * 1.3} ${cx - r * 0.3} ${baseY - r * 1.5} ${cx} ${top}`,
    `C${cx + r * 0.3} ${baseY - r * 1.5} ${cx + r * 1.15} ${baseY - r * 1.3} ${cx + r} ${baseY - r * 0.35}Z`,
    // kalash finial: a slim pole with two beads, as on Awadhi domes
    rect(cx - r * 0.05, top - r * 0.6, r * 0.1, r * 0.6),
    ball(cx, top - r * 0.22, r * 0.13),
    ball(cx, top - r * 0.46, r * 0.09),
  ].join("");
}

/** A slim minaret with balconies and a small dome. */
function minaret(cx: number, baseY: number, w: number, h: number): string {
  const top = baseY - h;
  return [
    rect(cx - w / 2, top, w, h),
    rect(cx - w * 0.8, top + h * 0.3, w * 1.6, w * 0.25),
    rect(cx - w * 0.8, top + h * 0.6, w * 1.6, w * 0.25),
    dome(cx, top, w * 0.7),
  ].join("");
}

/** A chhatri: four-post pavilion with a dome. */
function chhatri(cx: number, baseY: number, w: number): string {
  const h = w * 0.7;
  return [rect(cx - w / 2, baseY - w * 0.12, w, w * 0.12), rect(cx - w / 2, baseY - h, w * 0.12, h), rect(cx + w / 2 - w * 0.12, baseY - h, w * 0.12, h), rect(cx - w * 0.6, baseY - h - w * 0.1, w * 1.2, w * 0.1), dome(cx, baseY - h - w * 0.1, w * 0.45)].join("");
}

/** A pointed, cusped arch opening (cut out of a layer with a mask). */
function archHole(cx: number, baseY: number, w: number, h: number): string {
  const s = baseY - h * 0.55;
  return `M${cx - w / 2} ${baseY}V${s}C${cx - w / 2} ${s - h * 0.25} ${cx - w * 0.2} ${baseY - h * 0.92} ${cx} ${baseY - h}C${cx + w * 0.2} ${baseY - h * 0.92} ${cx + w / 2} ${s - h * 0.25} ${cx + w / 2} ${s}V${baseY}Z`;
}

/** Far: Bara Imambara's long hall, three domes and corner minarets. */
export const FAR_LAYER = [
  rect(120, BASE - 120, 620, 120),
  rect(160, BASE - 150, 540, 30),
  dome(300, BASE - 150, 34),
  dome(430, BASE - 150, 46),
  dome(560, BASE - 150, 34),
  minaret(135, BASE - 120, 18, 150),
  minaret(725, BASE - 120, 18, 150),
  rect(1000, BASE - 90, 420, 90),
  dome(1210, BASE - 90, 52),
  minaret(1020, BASE - 90, 16, 170),
  minaret(1400, BASE - 90, 16, 170),
].join("");
export const FAR_HOLES = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => archHole(190 + i * 70, BASE, 34, 70)).join("");

/** Middle: Rumi Darwaza, a great gateway with a crowning pavilion. */
export const MID_LAYER = [
  rect(560, BASE - 210, 480, 210),
  `M600 ${BASE - 210}L800 ${BASE - 330}L1000 ${BASE - 210}Z`,
  chhatri(800, BASE - 330, 70),
  minaret(560, BASE - 210, 22, 120),
  minaret(1040, BASE - 210, 22, 120),
  rect(380, BASE - 110, 180, 110),
  rect(1040, BASE - 110, 180, 110),
  chhatri(420, BASE - 110, 34),
  chhatri(1180, BASE - 110, 34),
].join("");
export const MID_HOLES = [archHole(800, BASE, 200, 290), archHole(650, BASE, 60, 120), archHole(950, BASE, 60, 120)].join("");

/** Near: the clock tower, Chhota Imambara's dome, and trees on the bank. */
export const NEAR_LAYER = [
  // Husainabad clock tower
  rect(1290, BASE - 300, 70, 300),
  rect(1280, BASE - 310, 90, 14),
  `M1290 ${BASE - 310}L1325 ${BASE - 390}L1360 ${BASE - 310}Z`,
  rect(1322, BASE - 412, 6, 26),
  // Chhota Imambara
  rect(170, BASE - 90, 260, 90),
  dome(300, BASE - 90, 62),
  minaret(185, BASE - 90, 14, 120),
  minaret(415, BASE - 90, 14, 120),
  // tree line and river bank
  `M0 ${BASE}V${BASE - 34}C40 ${BASE - 60} 80 ${BASE - 40} 110 ${BASE - 56}C150 ${BASE - 76} 170 ${BASE - 40} 200 ${BASE - 30}L460 ${BASE - 24}C500 ${BASE - 50} 540 ${BASE - 30} 560 ${BASE - 26}L1040 ${BASE - 26}C1080 ${BASE - 60} 1120 ${BASE - 40} 1160 ${BASE - 52}C1200 ${BASE - 70} 1240 ${BASE - 34} 1280 ${BASE - 30}L1380 ${BASE - 30}C1420 ${BASE - 64} 1480 ${BASE - 50} 1520 ${BASE - 66}C1560 ${BASE - 80} 1590 ${BASE - 50} 1600 ${BASE - 44}V${BASE}Z`,
].join("");
