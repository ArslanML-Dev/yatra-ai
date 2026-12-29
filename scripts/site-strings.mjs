// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

// Lists the text that is written in our own source code, as short hashes, in
// lib/ai/site-strings.json. Translations of these strings are kept and shared
// between visitors (lib/ai/localize.ts); anything else is translated for the
// one who asked. Runs before every build, so the list is always fresh there.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";

const root = path.resolve(import.meta.dirname, "..");
const files = (dir) => readdirSync(dir).flatMap((f) => {
  const p = path.join(dir, f);
  return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : [];
});
const ENTITIES = { rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", apos: "'", quot: '"', amp: "&", nbsp: "\u00a0", middot: "·", hellip: "…", ndash: "–", mdash: "—", rarr: "→" };
const found = new Set();

function keep(text) {
  const s = text.trim();
  // Words for people: a capital letter or a space. Leaves out class names, paths and codes.
  if (s.length <= 600 && /[A-Za-z]{2}/.test(s) && (/^[A-Z₹"“‘(\d]/.test(s) || / /.test(s)) && !/^https?:|^\/|[{}[\]]|:(hover|focus)|^[a-z-]+-[a-z0-9]+ /.test(s)) found.add(s);
}

function visit(node) {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) keep(node.text);
  // JSX drops line breaks and the spaces around them, as React does.
  else if (ts.isJsxText(node)) keep(node.text.split("\n").map((l, i) => (i ? l.trimStart() : l)).map((l, i, all) => (i < all.length - 1 ? l.trimEnd() : l)).filter(Boolean).join(" ").replace(/&(\w+);/g, (all, name) => ENTITIES[name] ?? all));
  ts.forEachChild(node, visit);
}

for (const dir of ["app", "features", "components", "lib", "config"]) {
  for (const f of files(path.join(root, dir))) {
    if (f.includes(`${path.sep}api${path.sep}`)) continue;
    visit(ts.createSourceFile(f, readFileSync(f, "utf8"), ts.ScriptTarget.Latest, true, f.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS));
  }
}
const hashes = [...found].map((s) => createHash("sha256").update(s).digest("hex").slice(0, 12)).sort();
writeFileSync(path.join(root, "lib/ai/site-strings.json"), JSON.stringify(hashes) + "\n");
console.log(`${hashes.length} strings from the site's own code`);
