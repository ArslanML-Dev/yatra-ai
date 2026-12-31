// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { createLocalStore } from "@/lib/utils/local-store";
import type { BotTrip } from "@/lib/bot/trip";

export interface KeptTrip {
  trip: BotTrip;
  id?: string;
  /** Lets this phone, and nobody else, change the shared page. */
  key?: string;
}

/** The last trips made here, newest first, so they open without a connection. */
export const askedTrips = createLocalStore<KeptTrip[]>(
  "yatra-ai:asked:v1",
  (raw) => (Array.isArray(raw) ? (raw as KeptTrip[]).filter((t) => Array.isArray(t?.trip?.days)).slice(0, 5) : []),
  [],
);

const DEVICE = "yatra-ai:ask-device:v1";
/** A random id for the daily limit. It says nothing about the person. */
export function askDevice(): string {
  let id = "";
  try {
    id = localStorage.getItem(DEVICE) ?? "";
    if (!id) localStorage.setItem(DEVICE, (id = crypto.randomUUID()));
  } catch {
    // storage off: a new id each time
  }
  return id || crypto.randomUUID();
}
