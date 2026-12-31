// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { api } from "@/lib/server/api";
import { isDeviceId as isId } from "@/lib/db/preferences-db";
import { newKey, site } from "@/lib/db/site-db";
import { rupeeReached } from "@/lib/db/vendors-db";
import { hasPayouts, sendRupee } from "@/lib/pay/razorpay";
import { guardApiRequest } from "@/lib/security/api-guard";
import { VENDOR_PROBLEMS, type VendorNumbers } from "@/features/vendors/vendor";

const NO_STORE = { "Cache-Control": "no-store" };
const say = (status: number, error: string) => Response.json({ error }, { status, headers: NO_STORE });
const FIELDS = ["name", "vpa", "phone", "category", "city", "hours", "about"];

/**
 * POST { action, ... }:
 *   add      { name, vpa, phone, category, city, hours, about, photos: [3 base64 JPEGs] } -> { id, key }
 *   mine     { id, key } -> the owner's numbers
 *   confirm  { id, key }  from the link sent to their phone
 *   remove   { id, key }
 */
export const POST = api("vendors", async (request: Request) => {
  const blocked = await guardApiRequest(request, { own: { scope: "vendors", max: 20 }, maxBodyBytes: 640 * 1024 });
  if (blocked) return blocked;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const str = (k: string) => (typeof body?.[k] === "string" ? (body[k] as string).trim() : "");
  try {
    if (body?.action === "add") {
      const vendor = Object.fromEntries(FIELDS.map((k) => [k, str(k).slice(0, 300)]));
      const photos = Array.isArray(body.photos) ? body.photos.filter((p): p is string => typeof p === "string").slice(0, 3) : [];
      const key = newKey();
      const made = await site<{ id?: string; error?: string }>("vendor_add", { p_vendor: vendor, p_photos: photos, p_manage: key }, 15_000);
      if (!made.id) return say(400, VENDOR_PROBLEMS[made.error ?? "text"] ?? VENDOR_PROBLEMS.text);
      // If Razorpay is down the listing waits as "new", and Arslan sees it on /dashboard.
      if (hasPayouts()) {
        const there = await sendRupee({ id: made.id, vpa: vendor.vpa, name: vendor.name, phone: vendor.phone }).catch(() => false);
        if (there) await rupeeReached(made.id).catch(() => {});
      }
      return Response.json({ id: made.id, key }, { headers: NO_STORE });
    }
    const id = body?.id;
    if (!isId(id) || !str("key")) return say(400, "Bad request");
    const key = str("key").slice(0, 60);
    if (body?.action === "mine") {
      const mine = await site<VendorNumbers | null>("vendor_read", { p_id: id, p_manage: key });
      return mine ? Response.json(mine, { headers: NO_STORE }) : say(404, "This link doesn't open a listing. Check that you copied all of it.");
    }
    if (body?.action === "confirm") {
      const ok = await site<boolean>("vendor_confirm", { p_id: id, p_confirm: key });
      return ok ? Response.json({ ok }, { headers: NO_STORE }) : say(410, "This link has expired. Reply to our message and we will send a new one.");
    }
    if (body?.action === "remove") {
      const said = await site<string>("vendor_remove", { p_id: id, p_manage: key });
      if (said === "money") return say(409, "Money is still on its way to you. You can take the listing down once it arrives.");
      return said === "ok" ? Response.json({ ok: true }, { headers: NO_STORE }) : say(404, "That listing isn't there any more.");
    }
    return say(400, "Bad request");
  } catch {
    return say(503, "That couldn't be saved right now. Try again in a minute.");
  }
});
