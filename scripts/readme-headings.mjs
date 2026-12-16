// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/**
 * Draws the README's section headings as SVG, with the text turned into
 * outlines so GitHub shows Yatra One without loading a font.
 *   node scripts/readme-headings.mjs <YatraOne.ttf> <Mukta-SemiBold.ttf>
 * Fonts: https://fonts.google.com/specimen/Yatra+One and /Mukta (OFL).
 */
import fs from "node:fs";
import path from "node:path";
import opentype from "opentype.js";

const [yatraPath, muktaPath] = process.argv.slice(2);
const yatra = opentype.parse(fs.readFileSync(yatraPath).buffer);
const mukta = opentype.parse(fs.readFileSync(muktaPath).buffer);
const out = path.join("docs", "assets", "h");
fs.mkdirSync(out, { recursive: true });

export const HEADINGS = [
  ["see-it-plan", "देखिए", "See it plan"],
  ["fly-over", "ऊपर से", "Fly over the city"],
  ["metro", "लाल लाइन", "Ride the Red Line"],
  ["designed", "रंग-रूप", "Designed to feel like Lucknow"],
  ["talk", "बोलिए", "Talk to it"],
  ["gemini", "AI", "Where Gemini comes in"],
  ["rule-engine", "नियम", "The rule engine underneath"],
  ["say", "कहिए", "Things you can say to it"],
  ["trip", "सफ़र में", "On the trip itself"],
  ["traffic", "भीड़", "Built to take real traffic"],
  ["code", "कोड", "If you want to read the code"],
  ["run", "चलाइए", "Run it"],
  ["why", "क्यों", "Why the problem is real"],
  ["honest", "सच", "What's honest to say about it"],
];

const H = 128;
for (const [slug, hindi, title] of HEADINGS) {
  const t = yatra.getPath(title, 64, 92, 54);
  const tb = t.getBoundingBox();
  const eyebrowFont = /[ऀ-ॿ]/.test(hindi) ? yatra : mukta;
  const e = eyebrowFont.getPath(hindi, 66, 34, 22);
  const w = Math.ceil(Math.max(tb.x2, 300) + 36);
  // A row of small mehrab arches under the title.
  const arches = [];
  for (let x = 64; x < tb.x2 - 18; x += 22) arches.push(`M${x} 120 V114 Q${x} 107 ${x + 9} 104 Q${x + 18} 107 ${x + 18} 114 V120`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${H}" viewBox="0 0 ${w} ${H}" role="img" aria-label="${title.replace(/'/g, "&#39;")}">
<defs>
<linearGradient id="g" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#0e3a41"/><stop offset="0.55" stop-color="#1f6a73"/><stop offset="1" stop-color="#b0431a"/></linearGradient>
<linearGradient id="gold" x1="0" x2="1"><stop offset="0" stop-color="#b8862b"/><stop offset="0.5" stop-color="#f7dc8a"/><stop offset="1" stop-color="#e7b54a"/></linearGradient>
</defs>
<rect x="1" y="1" width="${w - 2}" height="${H - 2}" rx="20" fill="#fbf4e6" stroke="#ecd0a7" stroke-width="2"/>
<path d="M30 20 L36 34 L50 40 L36 46 L30 60 L24 46 L10 40 L24 34 Z" fill="url(#gold)" transform="translate(0 30)"/>
<path d="${e.toPathData(2)}" fill="#c33f67"/>
<path d="${t.toPathData(2)}" fill="url(#g)"/>
<path d="${arches.join(" ")}" fill="none" stroke="#e7b54a" stroke-width="1.6"/>
</svg>
`;
  fs.writeFileSync(path.join(out, `${slug}.svg`), svg);
  console.log(slug, w);
}
