// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import "server-only";
import { unstable_cache } from "next/cache";
import { rpc } from "./preferences-db";

export interface FounderList {
  places: string[];
  /** Travellers have verified fifty places of their own, so the founder's badge steps back. */
  retired: boolean;
  /** False when the database can't be reached. */
  ready: boolean;
}

/** Places Arslan has stood at and confirmed. Empty when the database can't be reached. */
export const readFounderList = (): Promise<FounderList> =>
  unstable_cache(async () => {
    const res = await rpc("founder_list", {}, 4000);
    if (!res.ok) throw new Error(`founder_list ${res.status}`);
    return { ...((await res.json()) as FounderList), ready: true };
  }, ["founder-list"], { revalidate: 300 })().catch(() => ({ places: [], retired: false, ready: false }));
