// Prints every text to record, as JSON for record.py and record_indic.py.
// Run: node --import ./tests/setup.mjs scripts/voice/texts.mjs > texts.json
const { NAV_PHRASES } = await import("../../features/transport/directions/nav-phrases.ts");
const { PLACE_STORIES } = await import("../../lib/data/place-stories.ts");
const { NAV_TEXT, navPhrase } = await import("../../features/transport/directions/nav-text.ts");
const { default: words } = await import("./number-words.json", { with: { type: "json" } });
const { textKey } = await import("../../features/audio-guide/lib/text-key.ts");

const stories = Object.values(PLACE_STORIES).flatMap((s) => ["en", "hi"].map((lang) => ({ lang, key: textKey(s[lang]), text: s[lang] })));

// The Indic voices can't read digits, so numbers are spelled out. Half kilometres are said in metres.
function spelled(lang, id) {
  const m = Number(/^(\d+)m$/.exec(id)?.[1]);
  if (!m) return navPhrase(NAV_TEXT[lang], id);
  const text = NAV_TEXT[lang];
  if (m < 1000 || m % 1000) return text.metres.replace("{n}", words[lang][m]);
  return ((m === 1000 && text.oneKilometre) || text.kilometres).replace("{n}", words[lang][m / 1000]);
}
const indic = Object.fromEntries(Object.keys(words).map((lang) => [lang, Object.fromEntries(Object.keys(NAV_PHRASES).map((id) => [id, spelled(lang, id)]))]));
console.log(JSON.stringify({ nav: NAV_PHRASES, stories, indic }));
