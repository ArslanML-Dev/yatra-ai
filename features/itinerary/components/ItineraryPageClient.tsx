"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.


import { useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Itinerary } from "@/types/itinerary";
import type { Place } from "@/types/place";
import { useTrip } from "@/features/itinerary/trip/use-trip";
import { wrapItineraryAsTrip } from "@/features/itinerary/trip/wrap-itinerary";
import { ruleBasedAIProvider } from "@/lib/providers/rule-based-ai-provider";
import { EditableItineraryDayCard } from "./EditableItineraryDayCard";
import { TripEditChat } from "./TripEditChat";
import { TripChecksPanel } from "./TripChecksPanel";
import { useTripConditions } from "@/features/itinerary/trip/use-trip-weather";
import { tripDayDate } from "@/features/itinerary/trip/auto-checks";
import { BudgetPlanner } from "./BudgetPlanner";
import { ShareTripButton } from "./ShareTripButton";
import { CalendarExportButton } from "./CalendarExportButton";
import { ExpenseSplitter } from "./ExpenseSplitter";
import { TripFlyover } from "./TripFlyover";
import { TripAtAGlance } from "./TripAtAGlance";
import { SafetyCard } from "@/features/emergency/components/SafetyCard";
import { TripOrganizer, TripSectionNav } from "./TripOrganizer";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

interface ItineraryPageClientProps {
  serverItinerary: Itinerary;
  places: Place[];
  hasQueryParams: boolean;
}

export function ItineraryPageClient({
  serverItinerary,
  places,
  hasQueryParams,
}: ItineraryPageClientProps) {
  const { trip, hydrated, startTrip, clearTrip, setStartDate } = useTrip();
  // Weather + air quality, fetched once and shared by Trip check and the day cards.
  const conditions = useTripConditions(trip, places);
  const dayDate = (n: number) => (trip?.startDate ? tripDayDate(trip.startDate, n) : undefined);
  const initializedRef = useRef(false);
  const router = useRouter();

  const placesById = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);

  useEffect(() => {
    if (!hydrated || initializedRef.current) return;
    initializedRef.current = true;
    if (hasQueryParams) startTrip(wrapItineraryAsTrip(serverItinerary));
    // No trip yet: the person picks their choices first, never a ready-made plan.
    else if (!trip) router.replace("/plan");
  }, [hydrated, hasQueryParams, trip, serverItinerary, startTrip, router]);

  const noTripYet = !hasQueryParams && (!hydrated || !trip);

  const itinerary = trip?.itinerary ?? serverItinerary;
  const summary = ruleBasedAIProvider.explainItinerary?.(itinerary);

  const allSlots = itinerary.days.flatMap((d) => d.slots);
  const destinationCount = new Set(allSlots.map((s) => s.placeId)).size;
  const mustVisitCount = allSlots.filter((s) => s.locked).length;
  const firstStop = allSlots[0] ? placesById.get(allSlots[0].placeId)?.coordinates : undefined;

  function handleStartOver() {
    clearTrip();
  }

  if (noTripYet) {
    return <p className="mx-auto max-w-3xl px-6 py-16 text-sm text-ink-soft">Opening the planner…</p>;
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <Link href="/plan" className="text-sm font-medium text-saffron-600 hover:underline">
        ← Adjust preferences
      </Link>
      <h1 className="mt-3 font-display text-[clamp(2.25rem,7vw,3rem)] leading-[1.05] text-navy-900">Your Lucknow trip</h1>
      {summary && <p className="mt-4 text-ink-soft">{summary}</p>}

      <div className="mt-4 flex flex-wrap gap-2">
        {itinerary.plannedBy === "gemini" && <Badge tone="leaf">✨ AI-planned</Badge>}
        <Badge tone="navy">
          {itinerary.days.length} day{itinerary.days.length > 1 ? "s" : ""}
        </Badge>
        <Badge tone="sandstone">{destinationCount} destinations</Badge>
        {mustVisitCount > 0 && <Badge tone="leaf">{mustVisitCount} must-visit</Badge>}
        <Badge tone="sandstone" className="capitalize">
          {itinerary.preferences.pace} pace
        </Badge>
      </div>
      {itinerary.disclaimer && <p className="mt-2 text-base text-ink-soft">{itinerary.disclaimer}</p>}
      {trip && (
        <label className="mt-4 flex items-center gap-3 text-sm text-ink-soft">
          Trip starts on
          <input
            type="date"
            value={trip.startDate ?? ""}
            onChange={(e) => setStartDate(e.target.value || null)}
            className="rounded-lg border border-sandstone-200 bg-white px-3 py-1.5 text-sm text-navy-900"
          />
        </label>
      )}

      <TripSectionNav />

      <TripAtAGlance itinerary={itinerary} placesById={placesById} />

      <TripOrganizer startDate={trip?.startDate} firstStop={firstStop} />

      <section id="trip-days" aria-label="Day plan" className="mt-10 scroll-mt-32">
        <h2 className="font-display text-2xl text-navy-900">Day by day</h2>
        <p className="mt-1 text-ink-soft">Each stop shows how to get there, the fair fare and what&rsquo;s nearby. Drag or ask below to change it.</p>
        <div className="mt-4">
          <TripFlyover itinerary={itinerary} placesById={placesById} />
        </div>
        <div className="mt-6 flex flex-col gap-6">
          {itinerary.days.map((day) => (
            <EditableItineraryDayCard
              key={day.dayNumber}
              day={day}
              placesById={placesById}
              allPlaces={places}
              totalDays={itinerary.days.length}
              date={dayDate(day.dayNumber)}
              weather={conditions.weather?.find((w) => w.date === dayDate(day.dayNumber))}
              air={conditions.air?.find((a) => a.date === dayDate(day.dayNumber))}
            />
          ))}
        </div>
        <div className="mt-6">
          <TripEditChat allPlaces={places} />
        </div>
      </section>

      <section id="trip-checks" aria-label="Weather and checks" className="mt-10 scroll-mt-32">
        <TripChecksPanel places={places} conditions={conditions} />
      </section>

      <section id="trip-budget" aria-label="Budget" className="mt-10 scroll-mt-32">
        <BudgetPlanner itinerary={itinerary} placesById={placesById} />

        {trip && (
          <div className="mt-6">
            <ExpenseSplitter tripId={trip.id} />
          </div>
        )}
      </section>

      <div id="trip-share" className="mt-10 flex scroll-mt-32 flex-wrap items-center justify-between gap-4">
        <div className="flex gap-4">
          <Button href="/map" variant="outline">
            View on map
          </Button>
          <Button href="/plan" variant="ghost" onClick={handleStartOver}>
            Start over
          </Button>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-3 [&>*]:min-w-0">
          <CalendarExportButton itinerary={itinerary} placesById={placesById} startDate={trip?.startDate} />
          <ShareTripButton itinerary={itinerary} placesById={placesById} />
        </div>
      </div>

      <div className="mt-10">
        <SafetyCard compact />
      </div>
    </div>
  );
}
