// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/**
 * Draws the README's section headings in Marcellus, the site's title font.
 * GitHub cannot load a font, so the letters are saved as outlines, once for
 * its light theme and once for its dark one. From the repo's root:
 *   npm i --no-save opentype.js @fontsource/marcellus
 *   node scripts/readme/headings.mjs node_modules/@fontsource/marcellus/files/marcellus-latin-400-normal.woff
 */
import fs from "node:fs";
import path from "node:path";
import opentype from "opentype.js";

const font = opentype.parse(new Uint8Array(fs.readFileSync(process.argv[2])).buffer);
const out = path.join("docs", "assets", "headings");
fs.mkdirSync(out, { recursive: true });

const HEADINGS = {
  "one-sentence": "One sentence in, a trip out",
  "around-the-city": "Around the city",
  "who-decides": "Who decides what",
  "on-the-trip": "On the trip",
  "run-it": "Run it",
  inside: "Inside the repo",
  limits: "What it can't do",
};
/** The planner page's own colours, day and night. */
const THEMES = { light: { text: "#173f29", arch: "#a3202f" }, dark: { text: "#ecd8a6", arch: "#d9606c" } };
/** One mehrab, the arch of Rumi Darwaza. */
const ARCH = "M3 45V23C3 14 13 12 17 4C21 12 31 14 31 23V45";

for (const [slug, title] of Object.entries(HEADINGS)) {
  const letters = font.getPath(title, 46, 41, 38);
  const width = Math.ceil(letters.getBoundingBox().x2 + 4);
  for (const [theme, c] of Object.entries(THEMES)) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="52" viewBox="0 0 ${width} 52" role="img" aria-label="${title}">
<path d="${ARCH}" fill="none" stroke="${c.arch}" stroke-width="2.5"/>
<path d="${letters.toPathData(1)}" fill="${c.text}"/>
</svg>
`;
    fs.writeFileSync(path.join(out, `${slug}-${theme}.svg`), svg);
  }
}
