// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { rpc } from "./preferences-db";
import type { HeldPick, MyPicks, Pick, PickWithReviews } from "@/features/picks/lib/pick";

/** Traveller picks in Postgres (supabase/migrations/20261228000000…). */

async function call<T>(fn: string, args: Record<string, unknown>, timeoutMs = 8000): Promise<T> {
  const res = await rpc(fn, args, timeoutMs);
  if (!res.ok) throw new Error(`${fn} ${res.status}`);
  return (await res.json()) as T;
}

export type Outcome = { error?: string; id?: string };

export const readMyPicks = (token: string) => call<MyPicks | null>("picks_mine", { p_token: token });

export const addPick = (
  token: string,
  p: { kind: string; name: string; why: string; area: string; lat: number; lng: number; by: string; own: boolean; photo: string; photo2: string; price: string; seasons: string[]; festival: string },
) =>
  call<Outcome>("picks_add", {
    p_token: token, p_kind: p.kind, p_name: p.name, p_why: p.why, p_area: p.area, p_lat: p.lat, p_lng: p.lng, p_by: p.by, p_own: p.own, p_photo: p.photo, p_photo2: p.photo2, p_price: p.price, p_seasons: p.seasons, p_festival: p.festival,
  }, 20_000);

export const takeBackPick = (token: string, id: string) => call<Outcome>("picks_take_back", { p_token: token, p_id: id });

export const likePick = (token: string, id: string, on: boolean) => call<Outcome & Partial<Pick>>("picks_like", { p_token: token, p_id: id, p_on: on });

export const downPick = (token: string, id: string, on: boolean) => call<Outcome & Partial<Pick>>("picks_down", { p_token: token, p_id: id, p_on: on });

/** `stars` null takes the review back. */
export const reviewPick = (token: string, id: string, stars: number | null, words: string, by: string) =>
  call<Outcome>("picks_review", { p_token: token, p_id: id, p_stars: stars, p_words: words, p_by: by });

export const reportPick = (token: string, id: string, review: string | null, reason: string) =>
  call<Outcome>("picks_report", { p_token: token, p_id: id, p_review: review, p_reason: reason });

/** The JPEG as base64, or null when this person may not see it. */
export const readPickPhoto = (id: string, token: string | null, n: 1 | 2 = 1) => call<string | null>("picks_photo", { p_id: id, p_token: token, p_n: n });

export const readPick = cache((id: string) => call<PickWithReviews | HeldPick | null>("picks_read", { p_id: id }));

const freshList = () => call<Pick[]>("picks_list", {}, 4000);
const keptList = unstable_cache(freshList, ["picks-list"], { revalidate: 120 });

const keptLoves = unstable_cache(() => call<Record<string, number>>("loves_list", {}, 4000), ["place-loves"], { revalidate: 300 });

/** How many travellers hearted each of Yatranama's own places, from five up. Empty when the database can't be reached. */
export const readLoves = () => keptLoves().catch((): Record<string, number> => ({}));

export const setLoves = (token: string, places: string[], on: boolean) => call<boolean>("loves_set", { p_token: token, p_places: places, p_on: on });

/** Everything on show, at most two minutes old. Null when the database can't be reached, so a page still opens. */
export const listPicks = () => keptList().catch(() => null);
