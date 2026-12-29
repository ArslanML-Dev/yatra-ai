"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import type { Coordinates } from "@/types/place";
import type { EssentialCategory, EssentialPOI } from "@/types/essentials";
import type { Trip } from "@/types/trip";
import { contactsStore } from "@/features/emergency/lib/emergency-storage";
import { getEssentialsProvider } from "@/lib/providers/provider-registry";
import { buildDirectionsHref } from "@/lib/geo/directions-url";
import { bookingsStore, tripBookings } from "@/features/itinerary/trip/bookings";
import { Icon } from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-paths";

const NEAR: { category: EssentialCategory; icon: IconName; label: string }[] = [
  { category: "hospital", icon: "hospital", label: "Hospital" },
  { category: "pharmacy", icon: "pill", label: "Pharmacy" },
  { category: "atm", icon: "card", label: "ATM" },
  { category: "police", icon: "shield", label: "Police" },
];

const TABS = [
  { id: "days", label: "Day plan" },
  { id: "ready", label: "Before you go" },
  { id: "budget", label: "Budget" },
  { id: "share", label: "Share" },
] as const;

export type TripTab = (typeof TABS)[number]["id"];

/** One part of the trip at a time, instead of one very long page. */
export function TripTabs({ value, onChange }: { value: TripTab; onChange: (tab: TripTab) => void }) {
  const at = TABS.findIndex((t) => t.id === value);
  const list = useRef<HTMLDivElement>(null);
  /** The panel comes in from the side its tab is on (controls.css). */
  function open(next: TripTab) {
    const page = list.current?.parentElement;
    if (page && next !== value) page.dataset.turn = TABS.findIndex((t) => t.id === next) > at ? "next" : "back";
    onChange(next);
  }
  function onKeyDown(e: React.KeyboardEvent) {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const next = TABS[(TABS.findIndex((t) => t.id === value) + step + TABS.length) % TABS.length];
    open(next.id);
    document.getElementById(`tab-${next.id}`)?.focus();
  }
  return (
    <div ref={list} role="tablist" aria-label="Trip" onKeyDown={onKeyDown} className="relative isolate mt-8 grid grid-cols-4 gap-1 rounded-2xl bg-sandstone-100 p-1">
      <span aria-hidden="true" className="tab-pill -z-10 rounded-xl bg-navy-900" style={{ transform: `translateX(calc(${at} * (100% + 0.25rem)))` }} />
      {TABS.map((t) => (
        <button
          key={t.id}
          id={`tab-${t.id}`}
          type="button"
          role="tab"
          aria-selected={t.id === value}
          aria-controls={`trip-${t.id}`}
          tabIndex={t.id === value ? 0 : -1}
          onClick={() => open(t.id)}
          className={`min-h-12 rounded-xl px-1 text-sm font-semibold leading-tight sm:px-3 ${t.id === value ? "tab-on" : "text-navy-900 hover:text-saffron-600"}`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

function Tile({ done, title, children }: { done: boolean; title: string; children: React.ReactNode }) {
  return (
    <li className={`rounded-2xl border p-4 ${done ? "border-leaf-500/40 bg-leaf-500/10" : "border-saffron-400/50 bg-saffron-400/10"}`}>
      <p className="text-sm font-bold text-navy-900">
        <Icon name={done ? "check" : "pin"} className="mr-1.5 h-4 w-4 align-[-0.15em]" />
        {title}
      </p>
      <div className="mt-1 text-sm text-ink">{children}</div>
    </li>
  );
}

/**
 * The whole trip on one board: dates, where you stay, how you arrive, who
 * gets your SOS, and the nearest hospital, pharmacy, ATM and police to
 * your base, each with the next step if it isn't done yet.
 */
export function TripOrganizer({ trip, firstStop, onStartDate, onChangeStay }: {
  trip: Trip | null;
  firstStop?: Coordinates;
  onStartDate: (date: string | null) => void;
  onChangeStay: () => void;
}) {
  const overnight = (trip?.itinerary.days.length ?? 1) > 1;
  const startDate = trip?.startDate;
  const stay = trip?.accommodationLocation;
  const contacts = useSyncExternalStore(contactsStore.subscribe, contactsStore.get, contactsStore.getServer);
  const bookings = useSyncExternalStore(bookingsStore.subscribe, bookingsStore.get, bookingsStore.getServer);
  const ride = tripBookings(bookings, trip?.id).find((b) => b.kind === "train" || b.kind === "flight" || b.kind === "bus");
  const base = stay?.coordinates ?? firstStop;
  const [near, setNear] = useState<EssentialPOI[] | null>(null);

  useEffect(() => {
    if (!base) return;
    let live = true;
    void getEssentialsProvider()
      .findNearby(base, NEAR.map((n) => n.category), 5)
      .then((r) => live && setNear(r.status === "ok" ? r.results : []));
    return () => {
      live = false;
    };
  }, [base?.lat, base?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  const nearest = (c: EssentialCategory) => near?.find((p) => p.category === c);

  return (
    <section id="trip-overview" aria-labelledby="trip-overview-title" >
      <h2 id="trip-overview-title" className="font-display text-2xl text-navy-900">Ready to go?</h2>
      <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Tile done={Boolean(startDate)} title="Dates">
          {startDate ? `Starts ${new Date(startDate + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}. Weather is checked for each day.` : "Pick your start date to get each day's weather and air quality."}
          <input
            type="date"
            aria-label="Trip starts on"
            value={startDate ?? ""}
            onChange={(e) => onStartDate(e.target.value || null)}
            className="mt-2 block min-h-11 rounded-lg border border-sandstone-300 bg-white px-3 text-navy-900"
          />
        </Tile>
        <Tile done={Boolean(stay) || Boolean(trip?.noHotel) || trip?.itinerary.days.length === 1} title="Where you stay">
          {stay ? (
            <>
              {stay.label}.{" "}
              {overnight && <button type="button" onClick={onChangeStay} className="min-h-11 font-semibold text-saffron-600 underline">Change hotel</button>}
            </>
          ) : overnight ? (
            <>
              No hotel on this trip. <button type="button" onClick={onChangeStay} className="min-h-11 font-semibold text-saffron-600 underline">Choose one near your stops</button>
            </>
          ) : (
            <>
              No hotel on this trip. <Link href="/hotels" className="font-semibold text-saffron-600 underline">Find one near your stops</Link>.
            </>
          )}
        </Tile>
        <Tile done={Boolean(ride)} title="Getting to Lucknow">
          {ride ? <>Your {ride.kind} {ride.name} is in <a href="#trip-bookings-title" className="font-semibold text-saffron-600 underline">your bookings</a>.</> : "Flight, train, bus or road, with fair fares from the airport and stations."}{" "}
          <Link href="/transport" className="font-semibold text-saffron-600 underline">See how to arrive</Link>
        </Tile>
        <Tile done={contacts.length > 0} title="Emergency contacts">
          {contacts.length > 0 ? `${contacts.length} saved. One tap on SOS alerts them with your live location.` : "Save family or a friend so SOS can alert them with your live location."}{" "}
          <Link href="/sos" className="font-semibold text-saffron-600 underline">{contacts.length > 0 ? "Review" : "Add contacts"}</Link>
        </Tile>
      </ul>

      {base && (
        <div className="mt-4 rounded-2xl border border-sandstone-200 bg-white p-4">
          <p className="text-sm font-bold text-navy-900">Nearest help to {stay ? "your hotel" : "your first stop"}</p>
          <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {NEAR.map((n) => {
              const p = nearest(n.category);
              return (
                <li key={n.category} className="text-sm text-ink">
                  <Icon name={n.icon} className="mr-1.5 h-4 w-4 align-[-0.15em]" />
                  <span className="font-semibold">{n.label}:</span>{" "}
                  {near === null ? (
                    "…"
                  ) : p ? (
                    <Link href={buildDirectionsHref(p.coordinates, base, "driving", p.name)} className="text-saffron-600 underline">
                      {p.name} · {p.distanceKm < 1 ? `${Math.round(p.distanceKm * 1000)} m` : `${p.distanceKm.toFixed(1)} km`}
                    </Link>
                  ) : (
                    <Link href="/essentials" className="text-saffron-600 underline">search nearby</Link>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
