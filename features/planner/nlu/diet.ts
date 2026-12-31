// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Dietary } from "@/types/user-preferences";
import { normalizeRequest } from "./normalize-request";

const MEAT = "(?:non[\\s-]?veg\\w*|meat|fish|chicken|mutton|egg)";

/** The diet a sentence states. Nothing when it asks for both, since the table then has both on it. */
export function dietFromText(raw: string): Dietary | undefined {
  const t = normalizeRequest(raw);
  if (/\bjain\b(?! (?:chat|chaat))|\bno onion\b/.test(t)) return "jain";
  if (/\bvegan\b/.test(t)) return "vegan";
  if (/\bno (?:veg|vegetarian)\b/.test(t)) return "non-veg";
  if (new RegExp(`\\b(?:no|not|don'?t eat|without|avoid)\\b(?: \\w+){0,2} ${MEAT}|\\b(?:meat|egg)less\\b`).test(t)) return "veg";
  const nonVeg = /\bnon[\s-]?veg/.test(t);
  const veg = /\b(?:pure\s*veg|veg|vegetarian)\b/.test(t.replace(/\bnon[\s-]?veg\w*/g, " "));
  if (veg) return nonVeg ? undefined : "veg";
  if (nonVeg || /\b(kebabs?|kababs?|biryani|nihari|chicken|mutton|meat|fish|egg)\b/.test(t)) return "non-veg";
  return undefined;
}
