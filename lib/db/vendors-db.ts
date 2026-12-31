// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import "server-only";
import { newKey, site } from "@/lib/db/site-db";
import { SITE_URL } from "@/lib/geo/directions-url";
import { sendTemplate } from "@/lib/whatsapp/send";
import { confirmLink, type Vendor } from "@/features/vendors/vendor";

/** Null when the database can't be reached. */
export const listVendors = () => site<Vendor[]>("vendor_list", {}, 4000).catch(() => null);
export const readVendor = (id: string) => site<Vendor | null>("vendor_read", { p_id: id }, 4000);

/** The ₹1 arrived: send the link that finishes the listing. Without WhatsApp, Arslan sends it from /dashboard. */
export async function rupeeReached(id: string): Promise<void> {
  const key = newKey();
  const v = await site<{ name: string; phone: string } | null>("vendor_paid", { p_id: id, p_confirm: key });
  if (v) await sendTemplate(v.phone, "vendor_confirm", [v.name, confirmLink(SITE_URL, id, key)]);
}
