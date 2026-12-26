// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { api } from "@/lib/server/api";
import { guardApiRequest } from "@/lib/security/api-guard";
import { isDeviceId, readProgress, writeProgress } from "@/lib/db/preferences-db";

/** GET with the header x-yatra-device: <uuid> -> { progress } and PUT { device, progress } -> 204. */

const MAX_BYTES = 120 * 1024;

export const GET = api("progress", async (request: Request) => {
  const blocked = await guardApiRequest(request);
  if (blocked) return blocked;
  const device = request.headers.get("x-yatra-device") ?? new URL(request.url).searchParams.get("device");
  if (!isDeviceId(device)) return Response.json({ error: "Bad device id" }, { status: 400 });
  try {
    return Response.json({ progress: await readProgress(device) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Database unavailable" }, { status: 503 });
  }
});

export const PUT = api("progress", async (request: Request) => {
  const blocked = await guardApiRequest(request, { maxBodyBytes: MAX_BYTES + 512 });
  if (blocked) return blocked;
  let body: { device?: unknown; progress?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Bad JSON" }, { status: 400 });
  }
  const progress = body.progress;
  if (!isDeviceId(body.device) || !progress || typeof progress !== "object" || Array.isArray(progress) || JSON.stringify(progress).length > MAX_BYTES) {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  try {
    await writeProgress(body.device, progress);
    return new Response(null, { status: 204 });
  } catch {
    return Response.json({ error: "Database unavailable" }, { status: 503 });
  }
});
