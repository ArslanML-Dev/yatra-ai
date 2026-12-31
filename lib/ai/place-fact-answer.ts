// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Place } from "@/types/place";
import { findsAt } from "@/lib/data/lucknow-finds";
import { formatMinutes } from "@/lib/utils/format";

export interface FactAnswer {
  answer: string;
  inData: boolean;
}

const PRICE: Record<string, string> = { free: "Entry is free.", "₹": "It's budget-friendly (₹).", "₹₹": "It's mid-priced (₹₹).", "₹₹₹": "It's on the pricier side (₹₹₹)." };
const FAMILY_FRIENDLY = new Set(["parks", "riverfront_evening", "shopping", "culture"]);

/**
 * Answers common visitor questions straight from the place's stored facts
 * when the AI is unavailable: timings, tickets, kids, food, dress, getting
 * there, time needed. Never invents anything; if no fact covers the
 * question it says what the page does know.
 */
export function factAnswer(place: Place, question: string): FactAnswer {
  const q = question.toLowerCase();
  const has = (...words: string[]) => words.some((w) => q.includes(w));
  const parts: string[] = [];

  if (/^\s*(hi+|hello|hey|namaste|namaskar|salaam|assalam|adaab|good (morning|afternoon|evening))\b/i.test(question) || /^\s*(नमस्ते|हेलो|हाय)/.test(question)) {
    return {
      answer: `Hello! Happy to help with ${place.name}. Ask me the best time to go, how to get there, how long to spend, or whether it suits kids.`,
      inData: true,
    };
  }

  if (has("open", "timing", "hour", "close", "when", "best time", "time to")) {
    if (place.openingHours?.weekdayText.length) parts.push(`Opening hours: ${place.openingHours.weekdayText.join(". ")}. ${place.openingHours.status === "official" ? "Source" : "Not official, from"}: ${place.openingHours.source}.`);
    else parts.push("We couldn't confirm the opening hours, so please call or ask before you go.");
    if (place.bestTime) parts.push(`Best time to go: ${place.bestTime}.`);
  }
  if (has("price", "ticket", "fee", "cost", "entry", "expensive", "cheap", "₹")) {
    const p = place.priceRange && PRICE[place.priceRange];
    if (p) parts.push(p);
  }
  if (has("price", "cost", "buy", "shop", "fair", "bargain", "expensive", "cheap", "₹", "kurta", "chikan", "attar")) {
    for (const f of findsAt(place.id)) {
      if (f.price) parts.push(`${f.name}: typically ₹${f.price.low} to ₹${f.price.high} ${f.price.unit}.`);
    }
  }
  if (has("kid", "child", "family", "baby", "old", "elder", "senior")) {
    const steps = place.visitingNorms?.find((n) => /stair|step|climb|walk/i.test(n));
    parts.push(
      FAMILY_FRIENDLY.has(place.category) || place.category === "food"
        ? `${place.name} is generally an easy, family-friendly stop.`
        : `Families visit ${place.name} often; keep a hand on young children in crowds.`,
    );
    if (steps) parts.push(steps.endsWith(".") ? steps : `${steps}.`);
  }
  if (has("veg", "food", "eat", "non-veg", "vegan", "meat")) {
    if (place.dietary) parts.push(place.dietary === "vegetarian" ? "It's vegetarian." : place.dietary === "non-veg" ? "It's mainly non-vegetarian." : "It serves both veg and non-veg.");
    if (place.knownFor?.length) parts.push(`Known for: ${place.knownFor.join(", ")}.`);
  }
  if (has("reach", "get there", "metro", "auto", "parking", "how to go", "transport")) {
    if (place.transportNote) parts.push(place.transportNote);
    if (place.address) parts.push(`Address: ${place.address}.`);
  }
  if (has("how long", "duration", "time needed", "spend")) {
    if (place.estimatedVisitMinutes > 0) parts.push(`Plan about ${formatMinutes(place.estimatedVisitMinutes)} here.`);
  }
  if (has("dress", "wear", "photo", "camera", "shoe", "rule", "allowed")) {
    if (place.visitingNorms?.length) parts.push(place.visitingNorms.join(" "));
  }
  if (has("history", "built", "story", "who", "why")) {
    parts.push(place.historicalContext ?? place.whyVisit);
  }

  if (parts.length) return { answer: parts.join(" "), inData: true };
  return { answer: `${place.whyVisit} The details on this page (timings, getting there, what's nearby) are what we know for sure.`, inData: false };
}
