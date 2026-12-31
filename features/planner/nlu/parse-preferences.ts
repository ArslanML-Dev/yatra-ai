// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { PlaceCategory } from "@/types/place";
import {
  MAX_TRIP_DAYS,
  type Budget,
  type GroupType,
  type Pace,
  type UserPreferences,
} from "@/types/user-preferences";
import { dietFromText } from "./diet";
import { normalizeRequest } from "./normalize-request";
import { GROUP_KEYWORDS, INTEREST_KEYWORDS, PACE_KEYWORDS, REFUSED } from "./patterns";

const DEFAULT_DAYS = 3;
const MIN_DAYS = 1;
const MAX_DAYS = MAX_TRIP_DAYS;

function clampDays(value: number): number {
  return Math.min(MAX_DAYS, Math.max(MIN_DAYS, Math.round(value)));
}

/** `open`: nothing is known yet, so a looser hint ("6 hours", "tonight", "day 3") may set the length. */
function extractDays(text: string, open: boolean): { days: number; matched: boolean } {
  const found = (days: number) => ({ days: clampDays(days), matched: true });
  if (/fortnight/.test(text)) return found(14);
  if (/long weekend/.test(text)) return found(3);

  // "not 2 days, 3 days"
  const said = text.replace(/\bnot \d+ days?\b/g, " ");
  const days = said.match(/(\d+(?:\.\d+)?)\s*(?:-|to|free|full|whole|single|lazy|\))?\s*days?\b/);
  if (days) return found(Number(days[1]));
  const nights = said.match(/(\d{1,3})\s*(?:-|to)?\s*nights?\b/);
  if (nights) return found(Number(nights[1]) + 1);
  const weeks = said.match(/(\d{1,2})\s*weeks?\b/);
  if (weeks) return found(Number(weeks[1]) * 7);
  if (/\ba week\b/.test(said)) return found(7);
  if (/\bcouple of days\b|\bsaturday and sunday\b/.test(said)) return found(2);
  if (!open) return { days: DEFAULT_DAYS, matched: false };

  if (/\bweekend\b/.test(said)) return found(2);
  if (/\bhalf (?:a )?day\b|\b(?:single|full|whole) day\b|\bday trip\b|\bone day\b|\d\s*hours?\b|\btonight\b|\b(?:1|one|an) evening\b/.test(said)) return found(1);
  const last = Math.max(0, ...[...said.matchAll(/\bdays?:? (\d{1,2})\b/g)].map((m) => Number(m[1])));
  if (last || /\bdays"?: ?\d/.test(said)) return found(last || Number(said.match(/\bdays"?: ?(\d+)/)![1]));
  return { days: DEFAULT_DAYS, matched: false };
}

function extractGroup(text: string): { group: GroupType; matched: boolean } {
  for (const [group, keywords] of Object.entries(GROUP_KEYWORDS) as [GroupType, string[]][]) {
    if (keywords.some((kw) => text.includes(kw))) {
      return { group, matched: true };
    }
  }
  return { group: "family", matched: false };
}

function extractInterests(text: string): PlaceCategory[] {
  const found = new Set<PlaceCategory>();
  for (const [category, keywords] of Object.entries(INTEREST_KEYWORDS) as [
    PlaceCategory,
    string[],
  ][]) {
    if (keywords.some((kw) => text.includes(kw))) found.add(category);
  }
  return Array.from(found);
}

function extractPace(text: string): { pace: Pace; matched: boolean } {
  if (PACE_KEYWORDS.relaxed.some((kw) => text.includes(kw))) return { pace: "relaxed", matched: true };
  if (PACE_KEYWORDS.packed.some((kw) => text.includes(kw))) return { pace: "packed", matched: true };
  return { pace: "moderate", matched: false };
}

const UNIT: Record<string, number> = { k: 1000, thousand: 1000, lakh: 100_000 };

/** The most the traveller says they will spend. A bare number is money only when something beside it says so. */
function extractBudget(text: string, days: number): Budget | null {
  const amounts: number[] = [];
  const money = /(₹|\brs\.?|\binr|\b(?:budget|spend|under|within|between|up ?to)\b[^0-9₹]{0,20})?\s*(?<![\d.,])(\d[\d,]*(?:\.\d+)?)(?![\d,.]*\d)\s*(?:(k|thousand|lakh)\b)?\s*(rupees|rs|inr|bucks|\/-)?(?!\s*(?:-|to)?\s*(?:days?|nights?|weeks?|hours?|people|friends|adults|kids)\b)/g;
  for (const m of text.matchAll(money)) {
    if (!m[1] && !m[3] && !m[4]) continue;
    const amount = Number(m[2].replace(/,/g, "")) * (m[3] ? UNIT[m[3]] : 1);
    if (amount >= 500 && amount <= 2_000_000) amounts.push(Math.round(amount));
  }
  if (amounts.length === 0) return null;
  const perDay = /\b(?:per|a|each|every) ?days?\b|\bdaily\b|\/ ?day\b/.test(text);
  return { amount: Math.max(...amounts) * (perDay ? days : 1), currency: "INR" };
}

/**
 * Parses one message's preferences, honoring `defaults` (typically the
 * conversation's accumulated preferences so far) for any field this
 * specific message doesn't itself mention — this is what makes
 * multi-turn accumulation genuine rather than each new message
 * resetting anything unmentioned back to a hardcoded default.
 */
export function parsePreferences(
  rawText: string,
  defaults?: Partial<UserPreferences>,
): UserPreferences {
  const text = normalizeRequest(rawText);

  const { days: parsedDays, matched: daysMatched } = extractDays(text, defaults?.days === undefined);
  const { group: parsedGroup, matched: groupMatched } = extractGroup(text);
  const parsedInterests = extractInterests(text.replace(REFUSED, " "));
  const { pace: parsedPace, matched: paceMatched } = extractPace(text);

  const days = daysMatched ? parsedDays : (defaults?.days ?? parsedDays);
  const parsedBudget = extractBudget(text, days);
  const dietary = dietFromText(text);
  const group = groupMatched ? parsedGroup : (defaults?.group ?? parsedGroup);
  const interests = parsedInterests.length > 0 ? parsedInterests : (defaults?.interests ?? parsedInterests);
  const pace = paceMatched ? parsedPace : (defaults?.pace ?? parsedPace);
  const budget = parsedBudget ?? defaults?.budget ?? null;

  const daysResolved = daysMatched || defaults?.days !== undefined;
  const groupResolved = groupMatched || defaults?.group !== undefined;
  const interestsResolved = interests.length > 0;

  const unresolvedFields: string[] = [];
  if (!daysResolved) unresolvedFields.push("days");
  if (!groupResolved) unresolvedFields.push("group");
  if (!interestsResolved) unresolvedFields.push("interests");

  const confidence: UserPreferences["confidence"] = !daysResolved
    ? "low"
    : unresolvedFields.length > 0
      ? "medium"
      : "high";

  return {
    destinationId: defaults?.destinationId ?? "lucknow",
    days,
    group,
    interests,
    pace,
    budget,
    rawText,
    confidence,
    unresolvedFields,
    ...(dietary ? { foodPreferences: { ...defaults?.foodPreferences, dietary } } : {}),
  };
}
