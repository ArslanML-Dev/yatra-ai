"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.


import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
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
import { onYourWay } from "@/features/itinerary/trip/on-your-way";
import { BudgetPlanner } from "./BudgetPlanner";
import { ShareTripButton } from "./ShareTripButton";
import { CalendarExportButton } from "./CalendarExportButton";
import { ExpenseSplitter } from "./ExpenseSplitter";
import { TripFlyover } from "./TripFlyover";
import { TripAtAGlance } from "./TripAtAGlance";
import { SafetyCard } from "@/features/emergency/components/SafetyCard";
import { TripOrganizer, TripTabs, type TripTab } from "./TripOrganizer";
import { StayCard } from "@/features/hotels/components/StayCard";
import { useHotelPicks } from "@/features/hotels/lib/use-hotel-picks";
import type { HotelPick } from "@/features/hotels/lib/auto-pick";
import { stayAsAccommodation, stayStore } from "@/features/hotels/lib/stay";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { PageHead } from "@/components/brand/PageHead";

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
  const { trip, hydrated, startTrip, setStartDate, setAccommodationLocation } = useTrip();
  // Weather + air quality, fetched once and shared by Trip check and the day cards.
  const conditions = useTripConditions(trip, places);
  const dayDate = (n: number) => (trip?.startDate ? tripDayDate(trip.startDate, n) : undefined);
  const initializedRef = useRef(false);
  const router = useRouter();

  const placesById = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);

  useEffect(() => {
    if (!hydrated || initializedRef.current) return;
    initializedRef.current = true;
    if (hasQueryParams) {
      startTrip({ ...wrapItineraryAsTrip(serverItinerary), accommodationLocation: stayAsAccommodation(stayStore.get()) });
      // The trip is saved now: drop the query, or every reload would make another one.
      window.history.replaceState(null, "", "/plan/itinerary");
    }
    // No trip yet: the person picks their choices first, never a ready-made plan.
    else if (!trip) router.replace("/plan");
  }, [hydrated, hasQueryParams, trip, serverItinerary, startTrip, router]);

  const picks = useHotelPicks(trip?.itinerary, placesById);
  const needsHotel = Boolean(trip && !trip.accommodationLocation && !trip.noHotel);
  const stayAt = useEffectEvent((pick: HotelPick, source: "auto" | "user-stated") =>
    setAccommodationLocation({ label: pick.hotel.name, coordinates: pick.hotel.coordinates, source, capturedAt: new Date().toISOString() }),
  );
  useEffect(() => {
    if (needsHotel && picks?.length) stayAt(picks[0], "auto");
  }, [needsHotel, picks]);
  const [tab, setTab] = useState<TripTab>("days");

  const noTripYet = !hasQueryParams && (!hydrated || !trip);

  const itinerary = trip?.itinerary ?? serverItinerary;
  const startDate = trip?.startDate;
  const way = useMemo(
    () => onYourWay(itinerary, places, (n) => (startDate ? tripDayDate(startDate, n) : undefined)),
    [itinerary, places, startDate],
  );
  const summary = ruleBasedAIProvider.explainItinerary?.(itinerary);

  const allSlots = itinerary.days.flatMap((d) => d.slots);
  const destinationCount = new Set(allSlots.map((s) => s.placeId)).size;
  const mustVisitCount = allSlots.filter((s) => s.locked).length;
  const firstStop = allSlots[0] ? placesById.get(allSlots[0].placeId)?.coordinates : undefined;

  if (noTripYet) {
    return <p className="mx-auto max-w-3xl px-6 py-16 text-sm text-ink-soft">Opening the planner…</p>;
  }

  return (
    <div className="trip-page mx-auto max-w-3xl px-4 py-10 sm:px-6 md:py-14">
      <PageHead title="Your Lucknow trip" hi="आपकी लखनऊ यात्रा" />
      {summary && <p className="mt-4 text-ink-soft">{summary}</p>}

      <div className="mt-4 flex flex-wrap gap-2">
        {itinerary.plannedBy === "gemini" && <Badge tone="leaf">AI-planned</Badge>}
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

      <TripTabs value={tab} onChange={setTab} />

      <section role="tabpanel" id="trip-days" aria-labelledby="tab-days" hidden={tab !== "days"} className="mt-6">
        {itinerary.days.length > 1 && (
          <StayCard
            stay={trip?.accommodationLocation}
            picks={picks}
            noHotel={Boolean(trip?.noHotel)}
            onChoose={(pick) => setAccommodationLocation({ label: pick.hotel.name, coordinates: pick.hotel.coordinates, source: "user-stated", capturedAt: new Date().toISOString() })}
            onNone={() => setAccommodationLocation(null)}
          />
        )}
        {itinerary.days.length > 3 && (
          <nav aria-label="Jump to a day" className="day-strip">
            {itinerary.days.map((d) => (
              <a key={d.dayNumber} href={`#day-${d.dayNumber}`} aria-label={`Day ${d.dayNumber}: ${d.theme ?? "your day"}`}>
                {d.dayNumber}
              </a>
            ))}
          </nav>
        )}
        <div className="mt-6 flex flex-col">
          {itinerary.days.map((day) => (
            <EditableItineraryDayCard
              key={day.dayNumber}
              day={day}
              placesById={placesById}
              allPlaces={places}
              way={way.get(day.dayNumber)}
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
        <div className="mt-6">
          <TripFlyover itinerary={itinerary} placesById={placesById} />
        </div>
      </section>

      <section role="tabpanel" id="trip-ready" aria-labelledby="tab-ready" hidden={tab !== "ready"} className="mt-6 flex flex-col gap-8">
        <TripOrganizer trip={trip} firstStop={firstStop} />
        <TripChecksPanel places={places} conditions={conditions} />
        <TripAtAGlance itinerary={itinerary} placesById={placesById} />
      </section>

      <section role="tabpanel" id="trip-budget" aria-labelledby="tab-budget" hidden={tab !== "budget"} className="mt-6 flex flex-col gap-6">
        <BudgetPlanner itinerary={itinerary} placesById={placesById} />
        {trip && <ExpenseSplitter tripId={trip.id} />}
      </section>

      <section role="tabpanel" id="trip-share" aria-labelledby="tab-share" hidden={tab !== "share"} className="mt-6 flex flex-col gap-8">
        <div className="flex min-w-0 flex-wrap items-center gap-3 [&>*]:min-w-0">
          <ShareTripButton itinerary={itinerary} placesById={placesById} />
          <CalendarExportButton itinerary={itinerary} placesById={placesById} startDate={trip?.startDate} />
        </div>
        <p className="text-ink-soft">
          This trip is kept in My trips on this device. Starting a new one won&rsquo;t remove it.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button href="/trips" variant="outline">My trips</Button>
          <Button href="/plan" variant="ghost">Plan another trip</Button>
        </div>
        <SafetyCard compact />
      </section>
    </div>
  );
}
