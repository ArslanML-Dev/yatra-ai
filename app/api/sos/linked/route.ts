// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { guardApiRequest } from "@/lib/security/api-guard";
import { telegramLinked } from "@/lib/db/preferences-db";

/** POST { codes } -> { linked, bot } : which contacts have tapped Start on the Telegram bot. */
export async function POST(request: Request): Promise<Response> {
  const blocked = guardApiRequest(request, { maxBodyBytes: 1024 });
  if (blocked) return blocked;
  const bot = process.env.TELEGRAM_BOT_USERNAME || null;
  const b = (await request.json().catch(() => null)) as { codes?: unknown } | null;
  const codes = Array.isArray(b?.codes) ? b.codes.filter((c): c is string => typeof c === "string" && /^[A-Za-z0-9_-]{16,40}$/.test(c)).slice(0, 5) : [];
  if (!bot || codes.length === 0) return Response.json({ linked: [], bot });
  try {
    return Response.json({ linked: await telegramLinked(codes), bot });
  } catch {
    return Response.json({ linked: [], bot });
  }
}
