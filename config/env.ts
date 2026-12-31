// Typed access to process.env. Add every new env var here as the app
// introduces one, so there's a single place to see what's configurable.
export const env = {
  LOCATIONIQ_API_KEY: process.env.LOCATIONIQ_API_KEY,
  // Server-only. Unset = every AI feature falls back to rule-based code.
  GEMINI_API_KEY: process.env.GEMINI_API_KEY,
  // The one-sentence bot asks Groq first. Unset = it uses Gemini.
  GROQ_API_KEY: process.env.GROQ_API_KEY,
  GROQ_MODEL: process.env.GROQ_MODEL,
  // Opens the site's own database functions (private.site_keys). Unset = no saved trips, limits kept in memory.
  SERVER_DB_KEY: process.env.SERVER_DB_KEY,
  CRON_SECRET: process.env.CRON_SECRET,
  // Optional overrides; lib/ai/gemini.ts has the defaults.
  GEMINI_MODEL: process.env.GEMINI_MODEL,
  GEMINI_BASE_URL: process.env.GEMINI_BASE_URL,
  // True only on the live site, so tests and previews never touch the shared counters.
  IS_LIVE: process.env.VERCEL_ENV === "production",
} as const;
