// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { accountStore } from "@/features/account/lib/account";

/** Adds a signed-in traveller's hearts to the public count. Saving on this device never waits for it. */
export function countLove(places: string[], on: boolean): void {
  if (!accountStore.get() || places.length === 0) return;
  void fetch("/api/loves", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ places, on }),
    keepalive: true,
  }).catch(() => {});
}

/** Places travellers hearted come first, most loved first; the rest keep their order. */
export function lovedFirst<T extends { id: string }>(places: T[], loves: Record<string, number>): T[] {
  return [...places].sort((a, b) => (loves[b.id] ?? 0) - (loves[a.id] ?? 0));
}
