// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Itinerary } from "@/types/itinerary";
import type { Place } from "@/types/place";
import type { ShareSummary } from "@/features/itinerary/trip/share-formatter";

/**
 * A 1080x1920 story-size travel poster of the plan, drawn on a canvas in
 * the browser: Rumi Darwaza at dusk on top, one ticket per day below.
 * When Gemini wrote a share summary, its intro becomes the tagline;
 * otherwise the poster uses a plain line. Nothing is uploaded.
 */

export const POSTER_W = 1080;
export const POSTER_H = 1920;
const PICTURE_H = 760;
const COLOURS = { paper: "#eff1f2", ink: "#0f1730", stub: "#26335c" };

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

/** The picture, or null so the poster still draws without it. */
function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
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

  // Rumi Darwaza at dusk, fading into the muslin below
  ctx.fillStyle = COLOURS.paper;
  ctx.fillRect(0, 0, POSTER_W, POSTER_H);
  ctx.fillStyle = COLOURS.ink;
  ctx.fillRect(0, 0, POSTER_W, PICTURE_H);
  const gate = await loadImage("/lucknow/gate-dusk-1920.webp");
  if (gate) {
    const scale = Math.max(POSTER_W / gate.width, PICTURE_H / gate.height);
    const w = gate.width * scale;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, POSTER_W, PICTURE_H);
    ctx.clip();
    ctx.drawImage(gate, (POSTER_W - w) * 0.62, 0, w, gate.height * scale);
    ctx.restore();
  }
  const shade = ctx.createLinearGradient(0, 0, 0, PICTURE_H);
  shade.addColorStop(0, "rgba(15,23,48,0.35)");
  shade.addColorStop(0.4, "rgba(15,23,48,0)");
  shade.addColorStop(1, "rgba(15,23,48,0.94)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, POSTER_W, PICTURE_H);

  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.font = `120px ${fonts.display}`;
  ctx.fillText(content.title, POSTER_W / 2, PICTURE_H - 70, POSTER_W - 140);

  // Tagline
  ctx.fillStyle = COLOURS.ink;
  ctx.font = `36px ${fonts.body}`;
  const tagLines = wrapText((s) => ctx.measureText(s).width, content.tagline, POSTER_W - 220, 3);
  tagLines.forEach((l, i) => ctx.fillText(l, POSTER_W / 2, 860 + i * 48));

  // Day tickets
  ctx.textAlign = "left";
  let y = 860 + tagLines.length * 48 + 40;
  const slotH = Math.min(220, (POSTER_H - 200 - y) / Math.max(content.days.length, 1));
  content.days.forEach((d) => {
    const h = slotH - 24;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.roundRect(90, y, POSTER_W - 180, h, 8);
    ctx.fill();
    ctx.fillStyle = COLOURS.stub;
    ctx.beginPath();
    ctx.roundRect(90, y, 150, h, [8, 0, 0, 8]);
    ctx.fill();

    ctx.fillStyle = COLOURS.paper;
    ctx.textAlign = "center";
    ctx.font = `30px ${fonts.body}`;
    ctx.fillText("Day", 165, y + h / 2 - 10);
    ctx.font = `700 64px ${fonts.display}`;
    ctx.fillText(String(d.dayNumber), 165, y + h / 2 + 50);

    ctx.textAlign = "left";
    ctx.fillStyle = COLOURS.ink;
    ctx.font = `600 40px ${fonts.display}`;
    ctx.fillText(wrapText((s) => ctx.measureText(s).width, d.theme, POSTER_W - 380, 1)[0] ?? "", 275, y + 62);
    ctx.fillStyle = COLOURS.ink;
    ctx.font = `30px ${fonts.body}`;
    const stopLines = wrapText((s) => ctx.measureText(s).width, d.stops.join("  ·  "), POSTER_W - 400, Math.max(1, Math.floor((h - 90) / 40)));
    stopLines.forEach((l, j) => ctx.fillText(l, 275, y + 110 + j * 40));
    y += slotH;
  });

  // Footer
  ctx.textAlign = "center";
  ctx.fillStyle = COLOURS.ink;
  ctx.font = `600 30px ${fonts.body}`;
  const more = content.more ? `+${content.more} more days in the app  ·  ` : "";
  ctx.fillText(`${more}Planned with Yatra AI`, POSTER_W / 2, POSTER_H - 90);

  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png"));
}
