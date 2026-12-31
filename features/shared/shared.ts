// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { isUpiId } from "@/features/itinerary/trip/expense-split";
import type { BotTrip } from "@/lib/bot/trip";

export interface Split { payee: string; vpa: string; total: number; people: string[] }
export interface SharedTrip { id: string; plan: BotTrip; split: Split | null; over: boolean; went: boolean | null; votes: { name: string; yes: boolean }[] }

export const MAX_PEOPLE = 20;
/** What each person owes, in rupees. The paise that don't divide go on the first shares, so the parts add up to the whole. */
export function shares(total: number, people: string[]): { name: string; owes: number }[] {
  const paise = Math.round(total * 100);
  const each = Math.floor(paise / people.length);
  return people.map((name, i) => ({ name, owes: (each + (i < paise - each * people.length ? 1 : 0)) / 100 }));
}

/** Null when a field can't be used. */
export function tidySplit(raw: unknown): Split | null {
  const s = raw as Partial<Split> | null;
  if (!s || typeof s.payee !== "string" || typeof s.vpa !== "string" || !Array.isArray(s.people)) return null;
  const people = [...new Set(s.people.filter((p): p is string => typeof p === "string").map((p) => p.trim().slice(0, 24)).filter(Boolean))];
  const total = Math.round(Number(s.total) * 100) / 100;
  const payee = s.payee.trim().slice(0, 24);
  if (!payee || !isUpiId(s.vpa) || !(total >= 1 && total <= 1_000_000) || people.length < 2 || people.length > MAX_PEOPLE) return null;
  return { payee, vpa: s.vpa.trim(), total, people };
}
