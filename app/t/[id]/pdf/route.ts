// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { api } from "@/lib/server/api";
import { tripPdf } from "@/lib/bot/pdf";
import { readTrip } from "@/lib/db/shared-db";
import { SITE_URL } from "@/lib/geo/directions-url";

/** The trip as a PDF; WhatsApp fetches it from here. Trips in Indian scripts go to the page, which prints them. */
export const GET = api("t/pdf", async (request: Request) => {
  const id = new URL(request.url).pathname.split("/")[2];
  const trip = await readTrip(id).catch(() => undefined);
  if (!trip) return new Response(null, { status: trip === null ? 404 : 503 });
  const page = `${SITE_URL}/t/${id}`;
  const pdf = tripPdf(trip.plan, page);
  if (!pdf) return Response.redirect(page, 302);
  return new Response(pdf, { headers: { "Content-Type": "application/pdf", "Content-Disposition": 'inline; filename="yatranama-trip.pdf"', "Cache-Control": "private, max-age=300" } });
});
