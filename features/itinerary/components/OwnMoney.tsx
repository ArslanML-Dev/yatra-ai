"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useEffect, useState, useSyncExternalStore } from "react";
import { getJson } from "@/lib/net/get-json";
import { createLocalStore } from "@/lib/utils/local-store";

const CHOICES = ["USD", "EUR", "GBP", "AUD", "CAD", "SGD", "JPY", "CHF", "CNY", "KRW", "MYR", "THB", "NZD", "ZAR"];
const choice = createLocalStore<string>("yatra-ai:money:v1", (raw) => (CHOICES.includes(raw as string) ? (raw as string) : ""), "");

/** The total in the visitor's own currency, for people who don't think in rupees. */
export function OwnMoney({ rupees }: { rupees: number }) {
  const currency = useSyncExternalStore(choice.subscribe, choice.get, choice.getServer);
  const [table, setTable] = useState<{ date: string; rates: Record<string, number> } | "failed" | null>(null);
  useEffect(() => {
    if (!currency || table) return;
    getJson<{ date: string; rates: Record<string, number> }>("/api/rates").then(setTable, () => setTable("failed"));
  }, [currency, table]);

  const rate = table && table !== "failed" ? table.rates[currency] : undefined;
  const names = new Intl.DisplayNames("en", { type: "currency" });
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-3 text-sm text-ink-soft">
      <label>
        Also show in{" "}
        <select value={currency} onChange={(e) => choice.set(e.target.value)} className="min-h-11 rounded-lg border border-sandstone-300 bg-white px-2 text-navy-900">
          <option value="">rupees only</option>
          {CHOICES.map((c) => <option key={c} value={c}>{names.of(c)}</option>)}
        </select>
      </label>
      {currency && (
        <span role="status">
          {rate
            ? <><strong className="text-navy-900">About {new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 0 }).format(rupees * rate)}</strong> at the rate of {new Date(`${(table as { date: string }).date}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</>
            : table === "failed" ? <>The exchange rate didn&rsquo;t load. <button type="button" onClick={() => setTable(null)} className="min-h-11 font-semibold text-saffron-600 underline underline-offset-4">Try again</button></> : "Checking the rate…"}
        </span>
      )}
    </div>
  );
}
