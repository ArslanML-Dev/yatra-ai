// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { after } from "next/server";
import { env } from "@/config/env";
import { api } from "@/lib/server/api";
import { handle, messagesIn, signedByWhatsApp } from "@/lib/whatsapp/bot";

export const maxDuration = 60;

/** WhatsApp asks once, when the address is set in Meta's dashboard. */
export const GET = api("webhook/whatsapp", async (request: Request) => {
  const q = new URL(request.url).searchParams;
  const ok = env.WHATSAPP_VERIFY_TOKEN && q.get("hub.mode") === "subscribe" && q.get("hub.verify_token") === env.WHATSAPP_VERIFY_TOKEN;
  return new Response(ok ? q.get("hub.challenge") : null, { status: ok ? 200 : 403, headers: { "Content-Type": "text/plain" } });
});

/** Answers at once and works afterwards, because WhatsApp sends a slow message again. */
export const POST = api("webhook/whatsapp", async (request: Request) => {
  const raw = await request.text();
  if (!signedByWhatsApp(raw, request.headers.get("x-hub-signature-256"))) return new Response(null, { status: 401 });
  const messages = messagesIn(JSON.parse(raw));
  after(() => Promise.all(messages.map((m) => handle(m).catch((e: Error) => console.error("whatsapp", e.message)))));
  return Response.json({ ok: true });
});
