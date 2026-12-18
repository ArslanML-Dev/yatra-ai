// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { linkTelegram } from "@/lib/db/preferences-db";

/**
 * Telegram bot webhook. A trusted contact opens t.me/<bot>?start=<code>,
 * Telegram posts "/start <code>" here, and their chat is linked so future
 * SOS alerts reach them automatically. Telegram signs each call with the
 * secret set in setWebhook (TELEGRAM_WEBHOOK_SECRET); others are refused.
 */

const CODE = /^[A-Za-z0-9_-]{16,40}$/;

async function reply(chatId: number, text: string): Promise<void> {
  await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text }),
    signal: AbortSignal.timeout(8000),
  }).catch(() => {});
}

export async function POST(request: Request): Promise<Response> {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!process.env.TELEGRAM_BOT_TOKEN || !secret || request.headers.get("x-telegram-bot-api-secret-token") !== secret) {
    return new Response(null, { status: 401 });
  }
  const update = (await request.json().catch(() => null)) as {
    message?: { text?: string; chat?: { id?: number }; from?: { first_name?: string } };
  } | null;
  const chatId = update?.message?.chat?.id;
  const text = update?.message?.text ?? "";
  if (typeof chatId !== "number") return new Response(null, { status: 200 });
  const code = text.match(/^\/start\s+(\S+)/)?.[1];
  if (code && CODE.test(code)) {
    try {
      await linkTelegram(code, chatId, update?.message?.from?.first_name ?? "");
      await reply(chatId, "✅ You're now an emergency contact on Yatra AI. If your traveller presses SOS, you'll get their alert and live location here right away.");
    } catch {
      await reply(chatId, "Sorry, linking failed. Please open the link again in a minute.");
    }
  } else {
    await reply(chatId, "Hi! This bot sends SOS alerts from Yatra AI travellers. Open the invite link your traveller sent you to get their alerts.");
  }
  return new Response(null, { status: 200 });
}
