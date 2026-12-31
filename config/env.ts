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
  // WhatsApp Business Cloud API. Unset = no messages are sent; the founder sends vendor links by hand from /dashboard.
  WHATSAPP_TOKEN: process.env.WHATSAPP_TOKEN,
  WHATSAPP_PHONE_ID: process.env.WHATSAPP_PHONE_ID,
  WHATSAPP_VERIFY_TOKEN: process.env.WHATSAPP_VERIFY_TOKEN,
  WHATSAPP_APP_SECRET: process.env.WHATSAPP_APP_SECRET,
  // YYYY-MM-DD the token was made. /dashboard warns from day 55.
  WHATSAPP_TOKEN_MADE: process.env.WHATSAPP_TOKEN_MADE,
  // The script in Arslan's Google Drive that keeps the weekly copy, and the word it asks for.
  BACKUP_URL: process.env.BACKUP_URL,
  BACKUP_KEY: process.env.BACKUP_KEY,
  RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID,
  RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET,
  RAZORPAY_WEBHOOK_SECRET: process.env.RAZORPAY_WEBHOOK_SECRET,
  // The RazorpayX current account that payouts leave from. Unset = travellers pay businesses straight by UPI.
  RAZORPAYX_ACCOUNT: process.env.RAZORPAYX_ACCOUNT,
  // Optional overrides; lib/ai/gemini.ts has the defaults.
  GEMINI_MODEL: process.env.GEMINI_MODEL,
  GEMINI_BASE_URL: process.env.GEMINI_BASE_URL,
  // True only on the live site, so tests and previews never touch the shared counters.
  IS_LIVE: process.env.VERCEL_ENV === "production",
} as const;
