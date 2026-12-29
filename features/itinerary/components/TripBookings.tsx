"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-paths";
import { toast } from "@/components/ui/Toasts";
import { BOOKING_KINDS, bookingsStore, EMPTY_BOOKING, readBooking, tripBookings, type Booking, type BookingDraft, type BookingKind } from "@/features/itinerary/trip/bookings";
import { todayHere } from "@/features/itinerary/trip/walk";

const KIND: Record<BookingKind, { icon: IconName; label: string; name: string; hint: string }> = {
  train: { icon: "metro", label: "Train", name: "Train number", hint: "12004" },
  flight: { icon: "plane", label: "Flight", name: "Flight number", hint: "6E 2134" },
  bus: { icon: "bus", label: "Bus", name: "Bus company", hint: "UPSRTC" },
  hotel: { icon: "bed", label: "Hotel", name: "Hotel name", hint: "Hotel name" },
  other: { icon: "ticket", label: "Something else", name: "What is it?", hint: "Museum ticket" },
};

const box = "mt-1 block min-h-12 w-full rounded-lg border border-sandstone-300 bg-white px-3 text-base text-navy-900";
const day = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

function Field({ label, ...input }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="min-w-0 text-sm font-semibold text-navy-900">
      {label}
      <input {...input} className={`${box} font-normal`} />
    </label>
  );
}

/** Where a saved booking leads next: the live train, or the flights page. */
function nextStep(b: Booking): { href: string; label: string } | null {
  if (b.kind === "train" && /^\d{5}$/.test(b.name)) return { href: `/trains#${b.name}`, label: "Where is this train?" };
  if (b.kind === "flight") return { href: "/flights", label: "Follow the flight" };
  return null;
}

/**
 * Tickets and stays of one trip in one list. Paste the booking message and
 * the phone reads it into a form; only what is saved there is kept, on this
 * device.
 */
export function TripBookings({ tripId, startDate, onStartDate }: { tripId: string; startDate?: string | null; onStartDate: (date: string) => void }) {
  const all = useSyncExternalStore(bookingsStore.subscribe, bookingsStore.get, bookingsStore.getServer);
  const mine = tripBookings(all, tripId);
  const [message, setMessage] = useState("");
  const [draft, setDraft] = useState<BookingDraft | null>(null);

  const read = (text: string) => setDraft(readBooking(text, todayHere()));
  const change = (part: Partial<BookingDraft>) => setDraft((d) => d && { ...d, ...part });
  const done = () => {
    setDraft(null);
    setMessage("");
  };

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    bookingsStore.set([...all, { ...draft, id: crypto.randomUUID(), tripId }]);
    toast("Booking saved");
    done();
  }

  function remove(b: Booking) {
    bookingsStore.set(all.filter((x) => x.id !== b.id));
    toast("Booking removed", { undo: () => bookingsStore.set([...bookingsStore.get(), b]) });
  }

  return (
    <section aria-labelledby="trip-bookings-title">
      <h2 id="trip-bookings-title" className="font-display text-2xl text-navy-900">Your bookings</h2>

      {mine.length > 0 && (
        <ul className="mt-3 divide-y divide-sandstone-200 border-y border-sandstone-200">
          {mine.map((b) => {
            const next = nextStep(b);
            const when = [b.date && day(b.date), b.time].filter(Boolean).join(", ");
            return (
              <li key={b.id} className="flex gap-3 py-4">
                <Icon name={KIND[b.kind].icon} className="mt-1 h-6 w-6 shrink-0 text-saffron-600" />
                <div className="min-w-0 flex-1 text-ink">
                  <p className="break-words text-lg font-semibold text-navy-900">
                    {b.kind === "train" || b.kind === "flight" ? `${KIND[b.kind].label} ${b.name}` : b.name || KIND[b.kind].label}
                    {b.route && <span className="font-normal">, {b.route}</span>}
                  </p>
                  {when && <p>{when}</p>}
                  {(b.code || b.seat) && (
                    <p className="break-words">
                      {b.code && <>{b.kind === "train" || b.kind === "flight" ? "PNR" : "Booking"} <span className="select-all font-semibold tabular-nums">{b.code}</span></>}
                      {b.code && b.seat && ", "}
                      {b.seat && `seat ${b.seat}`}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-x-5">
                    {next && <Link href={next.href} className="inline-flex min-h-11 items-center font-semibold text-saffron-600 underline underline-offset-4">{next.label}</Link>}
                    {!startDate && b.date && (
                      <button type="button" onClick={() => onStartDate(b.date)} className="min-h-11 text-left font-semibold text-saffron-600 underline underline-offset-4">Start the trip on this date</button>
                    )}
                    <button type="button" onClick={() => remove(b)} aria-label={`Remove ${KIND[b.kind].label} ${b.name}`} className="min-h-11 font-semibold text-ink-soft underline underline-offset-4">Remove</button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {!draft ? (
        <div className="mt-3">
          <label htmlFor="booking-message" className="text-ink-soft">
            Paste the message you got when you booked a train, flight, bus or hotel. Your phone picks out the details.
          </label>
          <textarea
            id="booking-message"
            rows={3}
            value={message}
            maxLength={5000}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="PNR:2434567890,TRN:12004,DOJ:12-01-27…"
            className={`${box} mt-2 py-3`}
          />
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
            <Button onClick={() => read(message)} disabled={message.trim().length === 0} className="disabled:cursor-not-allowed">Read the message</Button>
            <button type="button" onClick={() => setDraft(EMPTY_BOOKING)} className="min-h-11 font-semibold text-navy-900 underline underline-offset-4">Type it in myself</button>
          </div>
        </div>
      ) : (
        <form onSubmit={save} className="mt-3">
          <p className="text-ink-soft">{message ? "Check these against your ticket before you save." : "Fill in what you have."}</p>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="min-w-0 text-sm font-semibold text-navy-900">
              Kind
              <select value={draft.kind} onChange={(e) => change({ kind: e.target.value as BookingKind })} className={`${box} font-normal`}>
                {BOOKING_KINDS.map((k) => <option key={k} value={k}>{KIND[k].label}</option>)}
              </select>
            </label>
            <Field label={KIND[draft.kind].name} required maxLength={60} placeholder={KIND[draft.kind].hint} value={draft.name} onChange={(e) => change({ name: e.target.value })} />
            <Field label={draft.kind === "train" || draft.kind === "flight" ? "PNR" : "Booking number"} maxLength={24} value={draft.code} onChange={(e) => change({ code: e.target.value })} />
            <Field label="Date" type="date" value={draft.date} onChange={(e) => change({ date: e.target.value })} />
            <Field label={draft.kind === "hotel" ? "Check-in time" : "Time"} type="time" value={draft.time} onChange={(e) => change({ time: e.target.value })} />
            {draft.kind !== "hotel" && draft.kind !== "other" && (
              <>
                <Field label="From and to" maxLength={60} placeholder="LKO to NDLS" value={draft.route} onChange={(e) => change({ route: e.target.value })} />
                <Field label={draft.kind === "train" ? "Coach and berth" : "Seat"} maxLength={12} value={draft.seat} onChange={(e) => change({ seat: e.target.value })} />
              </>
            )}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
            <Button type="submit">Save booking</Button>
            <button type="button" onClick={done} className="min-h-11 font-semibold text-navy-900 underline underline-offset-4">Cancel</button>
          </div>
        </form>
      )}
      <p className="mt-3 text-sm text-ink-soft">
        Bookings stay in this browser and are never sent to us. The message itself isn&rsquo;t saved. Carry the real ticket too.
      </p>
    </section>
  );
}
