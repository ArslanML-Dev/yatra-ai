// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Itinerary } from "@/types/itinerary";
import type { Place } from "@/types/place";
import type { ShareSummary } from "@/features/itinerary/trip/share-formatter";

/**
 * A 1080x1920 story-size travel poster of the plan, drawn on a canvas in
 * the browser: a station name board on top, one ticket per day below.
 * When Gemini wrote a share summary, its intro becomes the tagline;
 * otherwise the poster uses a plain line. Nothing is uploaded.
 */

export const POSTER_W = 1080;
export const POSTER_H = 1920;
const COLOURS = { paper: "#f2f3f1", ink: "#14171a", board: "#ffc800", coach: "#1552b0", dot: "#d9a900" };
/** Same shape as --painters-stroke in globals.css. */
const PAINTERS_STROKE =
  "M3 17.5C1.6 14.6 4 12.6 8 12.3c13-.9 27-1.6 40-4.2 9.500-1.900 19-4.300 28.500-7.200-5.700 3.900-12.200 6.800-19 9.200 5.200-.9 10.300-2.200 15.300-3.700-6.600 4-14.200 6.500-21.800 8.300-14.500 3.400-29.300 4.900-44 5.300-1.800 0-3.200-.9-4-2.500z";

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

  // Sky black behind the board, platform grey below
  ctx.fillStyle = COLOURS.paper;
  ctx.fillRect(0, 0, POSTER_W, POSTER_H);
  ctx.fillStyle = COLOURS.ink;
  ctx.fillRect(0, 0, POSTER_W, 740);

  // The station name board on its two posts
  const bx = 110;
  const by = 120;
  const bw = POSTER_W - bx * 2;
  const bh = 500;
  ctx.fillStyle = "#8b9196";
  ctx.fillRect(bx + 150, by + bh, 30, 120);
  ctx.fillRect(bx + bw - 180, by + bh, 30, 120);
  ctx.fillStyle = COLOURS.board;
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = COLOURS.ink;
  ctx.lineWidth = 7;
  ctx.strokeRect(bx + 18, by + 18, bw - 36, bh - 36);
  ctx.fillStyle = COLOURS.ink;
  ctx.textAlign = "center";
  ctx.font = `700 130px ${fonts.display}`;
  ctx.fillText("लखनऊ", POSTER_W / 2, by + 175);
  ctx.font = `700 170px ${fonts.display}`;
  ctx.fillText("LUCKNOW", POSTER_W / 2, by + 330, bw - 120);
  ctx.font = `600 58px ${fonts.body}`;
  ctx.fillText(content.title, POSTER_W / 2, by + 430);

  // The painter's stroke that runs over the line on every board of the site
  ctx.save();
  ctx.translate(bx + bw - 205, by + bh - 58);
  ctx.scale(2.4, 2.4);
  ctx.fillStyle = COLOURS.coach;
  ctx.fill(new Path2D(PAINTERS_STROKE));
  ctx.restore();

  // Tactile platform edge
  ctx.fillStyle = COLOURS.board;
  ctx.fillRect(0, 740, POSTER_W, 44);
  ctx.fillStyle = COLOURS.dot;
  for (let x = 14; x < POSTER_W; x += 28) {
    for (const y of [752, 772]) {
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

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
    ctx.fillStyle = COLOURS.coach;
    ctx.beginPath();
    ctx.roundRect(90, y, 150, h, [8, 0, 0, 8]);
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
