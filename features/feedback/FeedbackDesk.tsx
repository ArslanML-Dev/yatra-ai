"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { useEffect, useState } from "react";
import { readFeedbackReport, type FeedbackReport } from "@/features/account/lib/supabase-auth";

const nameOf = (about: string) => (about === "trip" ? "Trip plans" : (about.charAt(0).toUpperCase() + about.slice(1)).replaceAll("-", " "));

/** For the owner, on /dashboard: what travellers said about timings and plans. */
export function FeedbackDesk() {
  const [report, setReport] = useState<FeedbackReport | null | "loading">("loading");
  useEffect(() => {
    void readFeedbackReport().then(setReport);
  }, []);
  if (report === "loading") return null;
  return (
    <section aria-labelledby="feedback-desk" className="mt-4 rounded-xl border border-sandstone-200 bg-white p-4 sm:p-5">
      <h2 id="feedback-desk" className="font-display text-h4 text-navy-900">Traveller feedback</h2>
      {!report ? (
        <p className="mt-2 text-ink-soft">This couldn&rsquo;t be loaded. Reload the page to try again.</p>
      ) : report.totals.length === 0 ? (
        <p className="mt-2 text-ink-soft">No answers yet. The question is on every place page and under every trip.</p>
      ) : (
        <>
          <ul className="mt-2 divide-y divide-sandstone-200">
            {report.totals.map((t) => (
              <li key={t.about} className="flex justify-between gap-3 py-2 text-ink">
                <span className="min-w-0 break-words">{nameOf(t.about)}</span>
                <span className="tabular-nums">{t.good} yes, {t.bad} no</span>
              </li>
            ))}
          </ul>
          {report.words.length > 0 && (
            <ul className="mt-3 divide-y divide-sandstone-200 border-t border-sandstone-200">
              {report.words.map((w) => (
                <li key={w.id} className="py-3">
                  <p className="break-words text-ink">{w.words}</p>
                  <p className="text-sm text-ink-soft">{nameOf(w.about)}, {w.day}</p>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
