// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { LEVEL_NOTE, rupees, type BotTrip } from "./trip";

/** A4 in points, with the built-in Helvetica: it has no Indian scripts, so those trips get a link instead of a PDF. */
const W = 595, H = 842, EDGE = 48;
const plain = (s: string) => s.replace(/₹/g, "Rs ").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/…/g, "...").replace(/[•·]/g, "-").normalize("NFC");
const latin = (s: string) => /^[\x20-\xff]*$/.test(s);
const escape = (s: string) => s.replace(/[\\()]/g, "\\$&");

function wrap(s: string, size: number, room: number): string[] {
  const max = Math.floor(room / (size * 0.52));
  const lines: string[] = [];
  let line = "";
  for (const word of s.split(" ")) {
    if (line && line.length + word.length + 1 > max) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  return line ? [...lines, line] : lines;
}

/** The trip as a small PDF, or null when it holds letters Helvetica can't draw. */
export function tripPdf(trip: BotTrip, link = ""): Uint8Array<ArrayBuffer> | null {
  const pages: string[] = [];
  let ink = "", y = H - EDGE;
  const put = (raw: string, size: number, { bold = false, indent = 0, gap = 4 } = {}) => {
    for (const line of wrap(plain(raw), size, W - 2 * EDGE - indent)) {
      if (y < EDGE + size) {
        pages.push(ink);
        ink = "";
        y = H - EDGE;
      }
      y -= size * 1.35;
      ink += `BT /${bold ? "B" : "R"} ${size} Tf ${EDGE + indent} ${y.toFixed(1)} Td (${escape(line)}) Tj ET\n`;
    }
    y -= gap;
  };
  put(trip.title, 22, { bold: true });
  put(`Yatranama. About ₹${trip.total.toLocaleString("en-IN")} for one person, without stay and long travel.`, 10, { gap: 8 });
  if (LEVEL_NOTE[trip.level]) put(LEVEL_NOTE[trip.level], 10, { gap: 8 });
  for (const d of trip.days) {
    y -= 8;
    put(`Day ${d.day}, ${d.city}: ${d.theme}`, 14, { bold: true });
    for (const s of d.stops) {
      put(`${s.time}  ${s.name}  (${rupees(s.cost)}${s.travelMin ? `, ${s.travelMin} min away` : ""})`, 11, { bold: true, gap: 0 });
      put([s.why, s.tip, s.hours && `Hours: ${s.hours}`].filter(Boolean).join(" "), 10, { indent: 36 });
    }
  }
  y -= 8;
  for (const t of [trip.season, ...trip.tips, "Prices and times are estimates. Check locally.", link].filter(Boolean)) put(t, 10);
  pages.push(ink);
  if (!pages.every((p) => latin(p.replace(/\n/g, "")))) return null;

  const objects = ["<< /Type /Catalog /Pages 2 0 R >>", `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${5 + i * 2} 0 R`).join(" ")}] >>`,
    ...["Helvetica", "Helvetica-Bold"].map((f) => `<< /Type /Font /Subtype /Type1 /BaseFont /${f} /Encoding /WinAnsiEncoding >>`),
    ...pages.flatMap((p, i) => [`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /R 3 0 R /B 4 0 R >> >> /Contents ${6 + i * 2} 0 R >>`, `<< /Length ${p.length} >>\nstream\n${p}endstream`])];
  let out = "%PDF-1.4\n";
  const at = objects.map((o, i) => {
    const start = out.length;
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
    return start;
  });
  const table = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${at.map((n) => `${String(n).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF`;
  return Uint8Array.from(out, (c) => c.charCodeAt(0));
}
