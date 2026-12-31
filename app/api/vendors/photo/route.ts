// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { api } from "@/lib/server/api";
import { isDeviceId as isId } from "@/lib/db/preferences-db";
import { site } from "@/lib/db/site-db";
import { clientIp, takeSlot } from "@/lib/security/api-guard";

/** GET ?id=&n=1..3 -> a photo of a verified business. */
export const GET = api("vendors/photo", async (request: Request) => {
  if (takeSlot(`vendor-photo|${clientIp(request)}`, undefined, 240) > 0) return new Response(null, { status: 429 });
  const q = new URL(request.url).searchParams;
  const id = q.get("id");
  const n = Number(q.get("n"));
  if (!isId(id) || ![1, 2, 3].includes(n)) return new Response(null, { status: 400 });
  const jpeg = await site<string | null>("vendor_photo", { p_id: id, p_n: n }).catch(() => undefined);
  if (!jpeg) return new Response(null, { status: jpeg === null ? 404 : 503, headers: { "Cache-Control": "no-store" } });
  return new Response(Buffer.from(jpeg, "base64"), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=600, s-maxage=3000" } });
});
