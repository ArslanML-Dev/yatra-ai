// Prints every text to record, as JSON for record.py.
// Run: node --import ./tests/setup.mjs scripts/voice/texts.mjs > texts.json
const { NAV_PHRASES } = await import("../../features/transport/directions/nav-phrases.ts");
const { PLACE_STORIES } = await import("../../lib/data/place-stories.ts");
const { textKey } = await import("../../features/audio-guide/lib/text-key.ts");

const stories = Object.values(PLACE_STORIES).flatMap((s) => ["en", "hi"].map((lang) => ({ lang, key: textKey(s[lang]), text: s[lang] })));
console.log(JSON.stringify({ nav: NAV_PHRASES, stories }));
