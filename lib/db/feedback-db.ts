// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import "server-only";
import { rpc } from "./preferences-db";

/** Saves one answer (supabase/migrations/20261231010000…). False when the database refused it. */
export async function addFeedback(about: string, good: boolean, words: string): Promise<boolean> {
  const res = await rpc("feedback_add", { p_about: about, p_good: good, p_words: words });
  if (!res.ok) throw new Error(`feedback_add ${res.status}`);
  return (await res.json()) === true;
}
