// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import "server-only";
import { createHmac, randomBytes } from "node:crypto";
import { env } from "@/config/env";
import { rpc } from "./preferences-db";

/** Functions only the site's own server may call. Throws when the database or the key is missing; callers go on without. */
export async function site<T>(fn: string, args: Record<string, unknown> = {}, timeoutMs = 8000): Promise<T> {
  if (!env.SERVER_DB_KEY) throw new Error("no SERVER_DB_KEY");
  const res = await rpc(fn, { p_key: env.SERVER_DB_KEY, ...args }, timeoutMs);
  if (!res.ok) throw new Error(`${fn} ${res.status}`);
  const body = await res.text();
  return (body ? JSON.parse(body) : null) as T;
}

/** A person as the database knows them: a keyed hash, never the phone number or device id. */
export const whoIs = (channel: "web" | "whatsapp", id: string): string =>
  createHmac("sha256", env.SERVER_DB_KEY ?? "local").update(`${channel}|${id}`).digest("hex").slice(0, 40);

/** A secret for a link that only its owner has. */
export const newKey = (): string => randomBytes(18).toString("base64url");
