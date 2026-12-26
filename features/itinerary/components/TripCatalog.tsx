"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Place } from "@/types/place";
import type { Trip } from "@/types/trip";
import { PlaceImage } from "@/features/places/components/PlaceImage";
import { Button } from "@/components/ui/Button";
import { HoldButton } from "@/components/ui/HoldButton";
import { toast } from "@/components/ui/Toasts";
import { useTrip } from "../trip/use-trip";
import { forgetTrip, tripsStore, upsertTrip } from "../trip/trip-catalog";

const day = (iso: string) => new Date(iso.length === 10 ? `${iso}T00:00:00` : iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

/** Trips made on this device, as cards. `limit` shows the latest few with a link to the rest. */
export function TripCatalog({ places, limit }: { places: Place[]; limit?: number }) {
  const trips = useSyncExternalStore(tripsStore.subscribe, tripsStore.get, tripsStore.getServer);
  const { trip: current, startTrip, clearTrip } = useTrip();
  const router = useRouter();
  const placesById = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);

  function open(trip: Trip) {
    if (trip.id !== current?.id) startTrip(trip);
    router.push("/plan/itinerary");
  }

  function remove(trip: Trip) {
    const open = trip.id === current?.id;
    if (open) clearTrip();
    forgetTrip(trip.id);
    toast("Trip deleted", {
      undo: () => {
        tripsStore.set(upsertTrip(tripsStore.get(), trip));
        if (open) startTrip(trip);
      },
    });
  }

  function removeAll() {
    clearTrip();
    tripsStore.set([]);
  }

  if (!trips.length) {
    if (limit) return null;
    return (
      <div className="rounded-2xl border border-sandstone-200 bg-white p-8">
        <p className="font-display text-2xl text-navy-900">Your trips will be kept here</p>
        <p className="mt-2 max-w-md text-ink-soft">Build your first plan and it stays on this page, ready to open, change or reuse.</p>
        <Button href="/plan" className="mt-5">Plan a trip</Button>
      </div>
    );
  }

  return (
    <div>
      {limit && <h2 className="mb-4 font-display text-2xl text-navy-900">Your previous trips</h2>}
      <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {trips.slice(0, limit).map((trip) => {
          const stops = trip.itinerary.days.flatMap((d) => d.slots).flatMap((s) => placesById.get(s.placeId) ?? []);
          const cover = stops.find((p) => p.images.length > 0 && p.category !== "food") ?? stops[0];
          const n = trip.itinerary.days.length;
          return (
            <li key={trip.id} className="flex flex-col overflow-hidden rounded-2xl border border-sandstone-200 bg-white">
              <button type="button" onClick={() => open(trip)} className="flex flex-1 flex-col text-left">
                {cover && (
                  <span className="relative block aspect-[16/9] w-full overflow-hidden">
                    <PlaceImage place={cover} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw" />
                  </span>
                )}
                <span className="flex flex-1 flex-col p-4">
                  <span className="font-display text-xl text-navy-900">
                    {n} day{n > 1 ? "s" : ""} in Lucknow
                  </span>
                  <span className="mt-1 text-sm text-ink-soft">
                    {trip.startDate ? `Starts ${day(trip.startDate)}` : `Made ${day(trip.createdAt)}`} · {stops.length} stops
                  </span>
                  <span className="mt-2 line-clamp-2 text-sm text-ink">{stops.slice(0, 4).map((p) => p.name).join(", ")}</span>
                </span>
              </button>
              <div className="flex items-center justify-between border-t border-sandstone-100 px-4 py-2">
                <button type="button" onClick={() => open(trip)} className="min-h-11 font-semibold text-saffron-600 underline-offset-2 hover:underline">Open</button>
                <button type="button" onClick={() => remove(trip)} aria-label={`Delete ${n}-day trip made ${day(trip.createdAt)}`} className="min-h-11 text-sm font-semibold text-ink-soft underline-offset-2 hover:underline">Delete</button>
              </div>
            </li>
          );
        })}
      </ul>
      {!limit && trips.length > 1 && (
        <HoldButton onHeld={removeAll} label={`Delete all ${trips.length} trips`} className="mt-8 min-h-12 rounded-lg border border-red-700 px-5 font-semibold text-red-700">
          Delete all {trips.length} trips
        </HoldButton>
      )}
      {limit && trips.length > limit && (
        <Link href="/trips" className="mt-4 inline-flex min-h-11 items-center font-semibold text-saffron-600 underline-offset-2 hover:underline">See all {trips.length} trips</Link>
      )}
    </div>
  );
}
