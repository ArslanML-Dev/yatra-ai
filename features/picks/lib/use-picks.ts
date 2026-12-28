"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { useEffect, useSyncExternalStore } from "react";
import { accountStore, sessionEnded } from "@/features/account/lib/account";
import { openSignIn } from "@/features/account/components/SignInModal";
import { returnHere } from "@/features/account/lib/return-to";
import type { MyPicks } from "./pick";

/** What the signed-in traveller has added, liked and reviewed; one copy for the whole page. */
let mine: MyPicks | null = null;
let loadedFor: string | null = null;
const listeners = new Set<() => void>();
const set = (next: MyPicks | null) => {
  mine = next;
  listeners.forEach((l) => l());
};

async function load(): Promise<void> {
  const res = await fetch("/api/picks", { cache: "no-store" }).catch(() => null);
  if (res?.status === 401) sessionEnded();
  if (res?.ok) set((await res.json()) as MyPicks);
}
export const reloadMine = load;

export function useAccount() {
  return useSyncExternalStore(accountStore.subscribe, accountStore.get, accountStore.getServer);
}

export function useMyPicks(): MyPicks | null {
  const account = useAccount();
  const name = account?.username ?? null;
  useEffect(() => {
    if (loadedFor === name) return;
    loadedFor = name;
    set(null);
    if (name) void load();
  }, [name]);
  return useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => mine, () => null);
}

export type Sent = { ok: true; body: Record<string, unknown> } | { ok: false; status: number; error: string; same?: { name: string; href: string } };

export async function send(body: object): Promise<Sent> {
  try {
    const res = await fetch("/api/picks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(25_000),
    });
    const said = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (res.ok) return { ok: true, body: said };
    if (res.status === 401) sessionEnded();
    return { ok: false, status: res.status, error: typeof said.error === "string" ? said.error : "Something went wrong. Try again.", same: said.same as { name: string; href: string } | undefined };
  } catch {
    return { ok: false, status: 0, error: "You seem to be offline. Try again when you have signal." };
  }
}

/** Opens the sign-in sheet and comes back to this page afterwards. */
export function askToSignIn(why: string): void {
  returnHere();
  openSignIn(why);
}
