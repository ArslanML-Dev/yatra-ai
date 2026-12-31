// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Metadata } from "next";
import { PageHead } from "@/components/brand/PageHead";
import { AskBox } from "@/features/ask/AskBox";
import { MAX_WORDS } from "@/lib/bot/trip";

export const metadata: Metadata = {
  title: "A trip from one sentence — Yatranama",
  description: "Type one sentence and get a day-by-day trip anywhere in India, with times, prices in rupees and local crafts and food first.",
};

export default async function AskPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { q } = await searchParams;
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <PageHead title="One sentence, one trip" hi="एक वाक्य, पूरी यात्रा">Any city in India. Write in English, Hindi, Hinglish or your own language.</PageHead>
      <AskBox first={typeof q === "string" ? q.slice(0, MAX_WORDS) : ""} />
    </div>
  );
}
