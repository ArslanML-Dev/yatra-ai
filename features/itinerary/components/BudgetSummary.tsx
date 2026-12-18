"use client";

import { useState } from "react";
import type { GroupType } from "@/types/user-preferences";
import type { Itinerary } from "@/types/itinerary";
import type { Place } from "@/types/place";
import { estimateBudget, tierForBudgetAmount, type BudgetTier } from "@/features/itinerary/trip/budget-estimator";
import { formatRupees } from "@/lib/utils/format";
import { postAi } from "@/lib/ai/client";
import { useTrip } from "@/features/itinerary/trip/use-trip";
import type { Swap } from "@/features/itinerary/trip/cheaper-swaps";

const TIER_LABELS: Record<BudgetTier, string> = {
  budget: "Budget-conscious",
  moderate: "Moderate",
  premium: "Premium",
};

interface BudgetSummaryProps {
  days: number;
  group: GroupType;
  budgetAmount: number | null;
  itinerary: Itinerary;
  placesById: Map<string, Place>;
}

export function BudgetSummary({ days, group, budgetAmount, itinerary, placesById }: BudgetSummaryProps) {
  const [tier, setTier] = useState<BudgetTier>(() => tierForBudgetAmount(budgetAmount, days));
  const breakdown = estimateBudget({ days, group, tier });
  const overBy = budgetAmount ? breakdown.totalEstimate - budgetAmount : 0;
  const { trip, replaceStop } = useTrip();
  const [swaps, setSwaps] = useState<Swap[] | null>(null);
  const [loadingSwaps, setLoadingSwaps] = useState(false);

  async function handleSuggest() {
    setLoadingSwaps(true);
    const res = await postAi<{ swaps: Swap[] }>("/api/ai/budget", { itinerary });
    setSwaps(res?.swaps ?? []);
    setLoadingSwaps(false);
  }

  function handleApply(swap: Swap) {
    const slot = trip?.itinerary.days.flatMap((d) => d.slots).find((s) => s.placeId === swap.fromPlaceId);
    const place = placesById.get(swap.toPlaceId);
    if (slot && place) replaceStop(slot.id, place);
    setSwaps((prev) => prev?.filter((s) => s !== swap) ?? null);
  }

  return (
    <div className="rounded-2xl border border-sandstone-200/70 bg-white p-6">
      <h2 className="font-display text-lg text-navy-900">Estimated budget</h2>
      <div role="group" aria-label="Budget tier" className="mt-3 flex flex-wrap gap-2">
        {(Object.keys(TIER_LABELS) as BudgetTier[]).map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={tier === t}
            onClick={() => setTier(t)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
              tier === t ? "bg-navy-900 text-ivory" : "bg-sandstone-100 text-ink-soft hover:bg-sandstone-200"
            }`}
          >
            {TIER_LABELS[t]}
          </button>
        ))}
      </div>

      <p className="mt-4 font-display text-2xl text-navy-900">
        {formatRupees(breakdown.totalEstimate)}{" "}
        <span className="text-sm font-normal text-ink-soft">estimated total</span>
      </p>
      <p className="text-xs text-ink-soft/70">
        Based on {breakdown.groupSize} {breakdown.groupSize === 1 ? "traveller" : "travellers"} ×{" "}
        {days} day{days > 1 ? "s" : ""} × {formatRupees(breakdown.perDayPerPerson)}/day/person
      </p>

      <ul className="mt-4 flex flex-col gap-1.5 text-sm">
        {breakdown.categories.map((c) => (
          <li key={c.label} className="flex items-center justify-between text-ink-soft">
            <span>{c.label}</span>
            <span className="font-medium text-navy-900">{formatRupees(c.amount)}</span>
          </li>
        ))}
      </ul>

      {overBy > 0 && (
        <div className="mt-5 rounded-xl bg-saffron-600/10 p-4 text-sm text-navy-900">
          <p>
            This estimate is {formatRupees(overBy)} over your {formatRupees(budgetAmount!)} budget.
          </p>
          {swaps === null ? (
            <button
              type="button"
              onClick={handleSuggest}
              disabled={loadingSwaps}
              className="mt-3 rounded-full bg-navy-900 px-4 py-1.5 text-xs font-medium text-ivory transition-colors hover:bg-navy-800 disabled:cursor-wait disabled:opacity-60"
            >
              {loadingSwaps ? "Finding swaps…" : "Suggest cheaper swaps"}
            </button>
          ) : swaps.length === 0 ? (
            <p className="mt-2 text-ink-soft">
              No swaps to suggest: our data has no verified cheaper alternative for your remaining stops.
            </p>
          ) : (
            <ul className="mt-3 flex flex-col gap-2">
              {swaps.map((swap) => (
                <li key={swap.fromPlaceId} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="font-medium">
                      {placesById.get(swap.fromPlaceId)?.name} → {placesById.get(swap.toPlaceId)?.name}
                    </p>
                    <p className="text-xs text-ink-soft">{swap.reason}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleApply(swap)}
                    className="shrink-0 rounded-full border border-navy-900/20 px-3 py-1 text-xs font-medium transition-colors hover:bg-sandstone-100"
                  >
                    Apply
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <p className="mt-4 text-xs text-ink-soft/60">{breakdown.disclaimer}</p>
    </div>
  );
}
