// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Itinerary } from "@/types/itinerary";
import type { Place } from "@/types/place";
import type { ShareSummary } from "@/features/itinerary/trip/share-formatter";

/**
 * A 1080x1920 story-size travel poster of the plan, drawn on a canvas in
 * the browser: mehrab arch, jaali tiles, one coloured ticket per day.
 * When Gemini wrote a share summary, its intro becomes the tagline;
 * otherwise the poster uses a plain line. Nothing is uploaded.
 */

export const POSTER_W = 1080;
export const POSTER_H = 1920;
const COLOURS = { paper: "#fbf4e6", ink: "#2a1a1f", peacock: "#0e3a41", kesar: "#e0702a", brick: "#b0431a", gold: "#e7b54a" };
const DAY_COLOURS = ["#e0702a", "#c33f67", "#1f6a73", "#3d6a48", "#8c2f1c"];

export interface PosterDay {
  dayNumber: number;
  theme: string;
  stops: string[];
}

/** The text content of the poster, kept separate so it can be tested. */
export function posterContent(itinerary: Itinerary, placesById: Map<string, Place>, summary?: ShareSummary | null) {
  const days: PosterDay[] = itinerary.days.slice(0, 5).map((d) => ({
    dayNumber: d.dayNumber,
    theme: d.theme ?? `Day ${d.dayNumber}`,
    stops: d.slots
      .filter((s) => !s.skipped)
      .map((s) => placesById.get(s.placeId)?.name)
      .filter((n): n is string => Boolean(n))
      .slice(0, 6),
  }));
  const n = itinerary.days.length;
  return {
    title: `${n} ${n === 1 ? "day" : "days"} in Lucknow`,
    tagline: summary?.intro?.trim() || "Planned one neighbourhood a day, with food at the right times.",
    days,
    more: itinerary.days.length > days.length ? itinerary.days.length - days.length : 0,
  };
}

/** Greedy word wrap; returns at most `maxLines` lines. */
export function wrapText(measure: (s: string) => number, text: string, width: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (measure(next) <= width || !line) line = next;
    else {
      lines.push(line);
      line = w;
      if (lines.length === maxLines) break;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  if (lines.length === maxLines && words.join(" ").length > lines.join(" ").length) {
    lines[maxLines - 1] = lines[maxLines - 1].replace(/\s*\S*$/, "") + "…";
  }
  return lines;
}

function jaali(ctx: CanvasRenderingContext2D, colour: string) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 2;
  for (let y = 0; y < POSTER_H; y += 72) {
    for (let x = 0; x < POSTER_W; x += 72) {
      const cx = x + 36;
      const cy = y + 36;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 30);
      ctx.lineTo(cx + 9, cy - 9);
      ctx.lineTo(cx + 30, cy);
      ctx.lineTo(cx + 9, cy + 9);
      ctx.lineTo(cx, cy + 30);
      ctx.lineTo(cx - 9, cy + 9);
      ctx.lineTo(cx - 30, cy);
      ctx.lineTo(cx - 9, cy - 9);
      ctx.closePath();
      ctx.stroke();
    }
  }
  ctx.restore();
}

function archPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + h * 0.38);
  ctx.bezierCurveTo(x, y + h * 0.17, x + w * 0.15, y + h * 0.06, x + w / 2, y);
  ctx.bezierCurveTo(x + w * 0.85, y + h * 0.06, x + w, y + h * 0.17, x + w, y + h * 0.38);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
}

/** Draws the poster and resolves to a PNG blob. */
export async function renderPoster(
  itinerary: Itinerary,
  placesById: Map<string, Place>,
  summary: ShareSummary | null,
  fonts: { display: string; body: string },
): Promise<Blob> {
  const content = posterContent(itinerary, placesById, summary);
  const canvas = document.createElement("canvas");
  canvas.width = POSTER_W;
  canvas.height = POSTER_H;
  const ctx = canvas.getContext("2d")!;
  await document.fonts?.ready;

  // Paper and tiles
  ctx.fillStyle = COLOURS.paper;
  ctx.fillRect(0, 0, POSTER_W, POSTER_H);
  jaali(ctx, "rgba(176,67,26,0.10)");

  // Peacock arch holding the title
  const ax = 90;
  const ay = 110;
  const aw = POSTER_W - 180;
  const ah = 640;
  ctx.save();
  archPath(ctx, ax, ay, aw, ah);
  ctx.fillStyle = COLOURS.peacock;
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = COLOURS.kesar;
  ctx.beginPath();
  ctx.arc(POSTER_W / 2, ay + 300, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = COLOURS.kesar;
  ctx.lineWidth = 5;
  archPath(ctx, ax + 16, ay - 16, aw, ah);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = COLOURS.paper;
  ctx.font = `110px ${fonts.display}`;
  ctx.fillText("लखनऊ", POSTER_W / 2, ay + 330);
  ctx.font = `76px ${fonts.display}`;
  ctx.fillText(content.title, POSTER_W / 2, ay + 520);
  ctx.font = `600 30px ${fonts.body}`;
  ctx.fillStyle = COLOURS.gold;
  ctx.fillText("Y A T R A   A I   ·   P E H L E   A A P", POSTER_W / 2, ay + 590);

  // Tagline
  ctx.fillStyle = COLOURS.ink;
  ctx.font = `36px ${fonts.body}`;
  const tagLines = wrapText((s) => ctx.measureText(s).width, content.tagline, POSTER_W - 220, 3);
  tagLines.forEach((l, i) => ctx.fillText(l, POSTER_W / 2, 850 + i * 48));

  // Day tickets
  ctx.textAlign = "left";
  let y = 850 + tagLines.length * 48 + 40;
  const slotH = Math.min(220, (POSTER_H - 200 - y) / Math.max(content.days.length, 1));
  content.days.forEach((d, i) => {
    const colour = DAY_COLOURS[i % DAY_COLOURS.length];
    const h = slotH - 24;
    ctx.fillStyle = "#fffaf0";
    ctx.beginPath();
    ctx.roundRect(90, y, POSTER_W - 180, h, 22);
    ctx.fill();
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.roundRect(90, y, 150, h, [22, 0, 0, 22]);
    ctx.fill();
    // punched holes on the stub line
    ctx.fillStyle = COLOURS.paper;
    ctx.beginPath();
    ctx.arc(240, y, 14, 0, Math.PI * 2);
    ctx.arc(240, y + h, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = COLOURS.paper;
    ctx.textAlign = "center";
    ctx.font = `30px ${fonts.body}`;
    ctx.fillText("DAY", 165, y + h / 2 - 10);
    ctx.font = `64px ${fonts.display}`;
    ctx.fillText(String(d.dayNumber), 165, y + h / 2 + 50);

    ctx.textAlign = "left";
    ctx.fillStyle = COLOURS.peacock;
    ctx.font = `40px ${fonts.display}`;
    ctx.fillText(wrapText((s) => ctx.measureText(s).width, d.theme, POSTER_W - 380, 1)[0] ?? "", 275, y + 62);
    ctx.fillStyle = COLOURS.ink;
    ctx.font = `30px ${fonts.body}`;
    const stopLines = wrapText((s) => ctx.measureText(s).width, d.stops.join("  ·  "), POSTER_W - 400, Math.max(1, Math.floor((h - 90) / 40)));
    stopLines.forEach((l, j) => ctx.fillText(l, 275, y + 110 + j * 40));
    y += slotH;
  });

  // Footer
  ctx.textAlign = "center";
  ctx.fillStyle = COLOURS.brick;
  ctx.font = `600 30px ${fonts.body}`;
  const more = content.more ? `+${content.more} more days in the app  ·  ` : "";
  ctx.fillText(`${more}Planned with Yatra AI`, POSTER_W / 2, POSTER_H - 90);

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png"));
}
