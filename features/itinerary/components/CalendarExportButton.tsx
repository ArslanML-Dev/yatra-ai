// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

"use client";

import type { Itinerary } from "@/types/itinerary";
import type { Place } from "@/types/place";
import { itineraryToIcs } from "@/features/itinerary/trip/calendar-export";

interface CalendarExportButtonProps {
  itinerary: Itinerary;
  placesById: Map<string, Place>;
  startDate?: string | null;
}

/** Today in IST as YYYY-MM-DD, used when no trip date is set yet. */
function todayIst(): string {
  return new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);
}

/** Downloads the plan as an .ics file with a 30-minute reminder per stop. */
export function CalendarExportButton({ itinerary, placesById, startDate }: CalendarExportButtonProps) {
  function download() {
    const ics = itineraryToIcs(itinerary, placesById, startDate || todayIst());
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "lucknow-trip.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <button
      type="button"
      onClick={download}
      title={startDate ? undefined : "No trip date set, so day 1 is today"}
      className="rounded-full border border-navy-900/20 px-5 py-2.5 text-sm font-medium text-navy-900 transition-colors hover:bg-sandstone-100"
    >
      Add to calendar
    </button>
  );
}
