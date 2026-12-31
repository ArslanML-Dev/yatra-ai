// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { api } from "@/lib/server/api";
import { clientIp, takeSlot } from "@/lib/security/api-guard";
import { isDeviceId as isId } from "@/lib/db/preferences-db";
import { sessionToken } from "@/lib/db/sessions";
import { readPickPhoto } from "@/lib/db/picks-db";

/** A page can hold many photos, so they have their own allowance. Most are answered by the CDN. */
const MAX_A_MINUTE = 240;
/** Short enough that a removed photo is gone within the hour. */
const SHARED = "public, max-age=600, s-maxage=3000";

/** GET ?id= -> the pick's JPEG. ?mine=1 also finds one still being checked, for the person who added it. */
export const GET = api("picks/photo", async (request: Request) => {
  if (takeSlot(`picks-photo|${clientIp(request)}`, undefined, MAX_A_MINUTE) > 0) return new Response(null, { status: 429 });
  const params = new URL(request.url).searchParams;
  const id = params.get("id");
  if (!isId(id)) return new Response(null, { status: 400 });
  const mine = params.get("mine") === "1";
  try {
    const jpeg = await readPickPhoto(id, mine ? sessionToken(request) : null, params.get("n") === "2" ? 2 : 1);
    if (!jpeg) return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
    return new Response(Buffer.from(jpeg, "base64"), {
      headers: { "Content-Type": "image/jpeg", "Cache-Control": mine ? "private, no-store" : SHARED },
    });
  } catch {
    return new Response(null, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
});
