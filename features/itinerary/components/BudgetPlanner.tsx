"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import type { Itinerary } from "@/types/itinerary";
import type { Place } from "@/types/place";
import { useTrip } from "@/features/itinerary/trip/use-trip";
import { postAi } from "@/lib/ai/client";
import { createLocalStore } from "@/lib/utils/local-store";
import { formatRupees } from "@/lib/utils/format";
import { STAY_AREAS } from "@/features/hotels/lib/areas";
import { stopCoordinates, type HotelOption } from "@/features/hotels/lib/auto-pick";
import { classLabel, hotelClass, type HotelClass } from "@/features/hotels/lib/hotel-class";
import { useHotels } from "@/features/hotels/lib/use-hotel-picks";
import { HotelPicker } from "@/features/hotels/components/HotelPicker";
import type { Swap } from "@/features/itinerary/trip/cheaper-swaps";
import {
  buildBudgetPlan,
  budgetLevers,
  hotelRate,
  CATEGORY_LABEL,
  COST_CATEGORIES,
  defaultSettings,
  RIDE_LABEL,
  stopCost,
  STYLE_LABEL,
  type BudgetSettings,
  type BudgetStyle,
  type CostCategory,
  type RideMode,
} from "@/features/itinerary/trip/budget-plan";
import { OwnMoney } from "./OwnMoney";
import { DirectionsButton } from "./DirectionsButton";
import { Icon } from "@/components/ui/Icon";
import { toast } from "@/components/ui/Toasts";
import type { IconName } from "@/components/ui/icon-paths";

const COLOR: Record<CostCategory, string> = {
  stay: "bg-navy-900",
  food: "bg-saffron-600",
  transport: "bg-leaf-600",
  tickets: "bg-gold-400",
  extras: "bg-sandstone-300",
};
const ICON: Record<CostCategory, IconName> = { stay: "bed", food: "food", transport: "auto", tickets: "ticket", extras: "bag" };

type View = "trip" | "day" | "person";

interface Saved {
  tripId: string;
  settings: BudgetSettings;
}

function parseSaved(raw: unknown): Saved | null {
  const v = raw as Saved | null;
  const s = v?.settings;
  if (!v || typeof v.tripId !== "string" || !s || typeof s.people !== "number" || typeof s.nights !== "number") return null;
  if (!["budget", "moderate", "premium"].includes(s.style) || !["smart", "shared", "auto", "cab"].includes(s.ride)) return null;
  return {
    tripId: v.tripId,
    settings: {
      people: Math.min(20, Math.max(1, Math.round(s.people))),
      style: s.style,
      ride: s.ride,
      nights: Math.min(30, Math.max(0, Math.round(s.nights))),
      stayBooked: Boolean(s.stayBooked),
      areaId: STAY_AREAS.some((a) => a.id === s.areaId) ? s.areaId : STAY_AREAS[0].id,
      budget: typeof s.budget === "number" && s.budget > 0 ? Math.min(10_000_000, Math.round(s.budget)) : null,
      roomPrice:
        typeof s.roomPrice?.hotel === "string" && s.roomPrice.amount > 0
          ? { hotel: s.roomPrice.hotel.slice(0, 80), amount: Math.min(500_000, Math.round(s.roomPrice.amount)) }
          : null,
    },
  };
}

const budgetStore = createLocalStore<Saved | null>("yatra-ai:budget:v1", parseSaved, null);

const pill = (on: boolean) =>
  `rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
    on ? "bg-navy-900 text-ivory" : "bg-sandstone-100 text-ink-soft hover:bg-sandstone-200"
  }`;

/**
 * The trip budget, live: every meal, ticket, ride and night in the plan,
 * against the traveller's own budget. Change anything (people, style,
 * rides, stay, or the stops themselves) and the total moves at once.
 */
export function BudgetPlanner({ itinerary, placesById }: { itinerary: Itinerary; placesById: Map<string, Place> }) {
  const { trip, replaceStop, setAccommodationLocation } = useTrip();
  const saved = useSyncExternalStore(budgetStore.subscribe, budgetStore.get, budgetStore.getServer);
  const stayAt = trip?.accommodationLocation?.coordinates ?? null;
  const tripId = trip?.id ?? "draft";
  const settings = saved?.tripId === tripId ? saved.settings : defaultSettings({ itinerary, stayAt });
  const update = (patch: Partial<BudgetSettings>) => budgetStore.set({ tripId, settings: { ...settings, ...patch } });

  const hotels = useHotels();
  const stayName = trip?.accommodationLocation?.label;
  const hotel = useMemo(() => {
    if (!stayName) return null;
    const known = hotels?.hotels.find((h) => h.name === stayName);
    return { name: stayName, stars: hotelClass(stayName, known?.stars, known?.kind).stars };
  }, [stayName, hotels]);
  const stops = useMemo(() => stopCoordinates(itinerary, placesById), [itinerary, placesById]);

  const plan = useMemo(() => buildBudgetPlan({ itinerary, placesById, settings, stayAt, hotel }), [itinerary, placesById, settings, stayAt, hotel]);
  const levers = useMemo(() => budgetLevers({ itinerary, placesById, plan, stayAt, hotel }), [itinerary, placesById, plan, stayAt, hotel]);
  const realPrice = hotel && settings.roomPrice?.hotel === hotel.name ? settings.roomPrice.amount : null;
  const [choosing, setChoosing] = useState(false);
  const stayRef = useRef<HTMLElement>(null);
  const changeRef = useRef<HTMLButtonElement>(null);
  const [view, setView] = useState<View>("trip");
  const [openDay, setOpenDay] = useState<number | null>(null);
  const [swaps, setSwaps] = useState<Swap[] | null>(null);
  const [loadingSwaps, setLoadingSwaps] = useState(false);

  const over = plan.remaining !== null && plan.remaining < 0;
  const scale = Math.max(plan.total, settings.budget ?? 0, 1);
  const verifiedLines = plan.days.flatMap((d) => d.lines).filter((l) => l.verified).length;

  /** The budget settings once another hotel is on the trip. */
  const settingsWithNewHotel: BudgetSettings = { ...settings, roomPrice: null, nights: settings.nights || Math.max(1, itinerary.days.length - 1), stayBooked: false };
  const totalWith = (h: HotelOption, stars: HotelClass | null) =>
    buildBudgetPlan({ itinerary, placesById, settings: settingsWithNewHotel, stayAt: h.coordinates, hotel: { name: h.name, stars } }).total;

  function chooseHotel(h: HotelOption) {
    const before = trip?.accommodationLocation;
    setAccommodationLocation({ label: h.name, coordinates: h.coordinates, source: "user-stated", capturedAt: new Date().toISOString() });
    update(settingsWithNewHotel);
    // The list is long: close it first, then bring the chosen hotel back into view.
    flushSync(() => setChoosing(false));
    changeRef.current?.focus({ preventScroll: true });
    stayRef.current?.scrollIntoView({ behavior: "instant", block: "nearest" });
    toast(`${h.name} is your hotel now. The budget is updated.`, {
      undo: before
        ? () => {
            setAccommodationLocation(before);
            update(settings);
          }
        : undefined,
    });
  }

  async function findSwaps() {
    setLoadingSwaps(true);
    const res = await postAi<{ swaps: Swap[] }>("/api/ai/budget", { itinerary });
    setSwaps(res?.swaps ?? []);
    setLoadingSwaps(false);
  }

  function applySwap(swap: Swap) {
    const slot = trip?.itinerary.days.flatMap((d) => d.slots).find((s) => s.placeId === swap.fromPlaceId);
    const place = placesById.get(swap.toPlaceId);
    if (slot && place) replaceStop(slot.id, place);
    setSwaps((prev) => prev?.filter((s) => s !== swap) ?? null);
  }

  const swapSaving = (swap: Swap) => {
    const from = placesById.get(swap.fromPlaceId);
    const to = placesById.get(swap.toPlaceId);
    return from && to ? stopCost(from, settings.style, plan.settings.people) - stopCost(to, settings.style, plan.settings.people) : 0;
  };

  return (
    <div className="rounded-card border border-sandstone-200/70 bg-white p-5 shadow-soft sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-2xl text-navy-900">Trip budget</h2>
        <span className="text-xs text-ink-soft">Typical 2026 Lucknow prices, not live</span>
      </div>

      {/* Inputs that set the scale: the budget and who's coming. */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="flex items-center gap-2 rounded-xl border border-sandstone-200 px-3 py-2">
          <span className="text-sm text-ink-soft">Your budget ₹</span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            step={500}
            placeholder="e.g. 20000"
            value={settings.budget ?? ""}
            onChange={(e) => update({ budget: Number(e.target.value) > 0 ? Math.round(Number(e.target.value)) : null })}
            className="w-full min-w-0 bg-transparent text-lg font-semibold text-navy-900 focus:outline-none"
          />
        </label>
        <div className="flex items-center justify-between gap-2 rounded-xl border border-sandstone-200 px-3 py-2">
          <span className="text-sm text-ink-soft">Travellers</span>
          <Stepper value={settings.people} min={1} max={20} onChange={(people) => update({ people })} label="travellers" />
        </div>
      </div>

      {/* The live total against the budget. It stays in sight while anything further down changes it. */}
      <div className="sticky top-(--bar,4.5rem) z-10 -mx-5 mt-5 flex flex-wrap items-center justify-between gap-2 bg-white px-5 py-2 shadow-[0_-1rem_0_var(--color-white)] sm:-mx-6 sm:px-6">
        <p className="font-display text-4xl text-navy-900" aria-live="polite">
          {formatRupees(plan.total)}
        </p>
        {plan.remaining !== null && (
          <span className={`rounded-lg px-3 py-1 text-sm font-semibold ${over ? "bg-red-700/10 text-red-700" : "bg-leaf-600/10 text-leaf-600"}`}>
            {over ? `${formatRupees(-plan.remaining)} over` : `${formatRupees(plan.remaining)} left`}
          </span>
        )}
      </div>
      <div>
        <p className="mt-1 flex flex-wrap gap-x-4 text-sm text-ink-soft">
          <span>{formatRupees(plan.perPerson)} / person</span>
          <span>{formatRupees(plan.perDay)} / day</span>
          <span>
            {itinerary.days.length} day{itinerary.days.length > 1 ? "s" : ""} · {plan.settings.people} {plan.settings.people > 1 ? "people" : "person"}
          </span>
        </p>
        <OwnMoney rupees={plan.total} />
        <div className="relative mt-3 h-4 w-full overflow-hidden rounded-full bg-sandstone-100" role="img" aria-label="Cost split by category">
          <div className="flex h-full">
            {COST_CATEGORIES.map((c) => (
              <div key={c} className={`${COLOR[c]} h-full transition-[width] duration-300`} style={{ width: `${(plan.byCategory[c] / scale) * 100}%` }} />
            ))}
          </div>
          {settings.budget && (
            <div className="absolute inset-y-0 w-0.5 bg-red-700" style={{ left: `${Math.min(100, (settings.budget / scale) * 100)}%` }} title="Your budget" />
          )}
        </div>
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft">
          {COST_CATEGORIES.map((c) => (
            <li key={c} className="flex items-center gap-1.5">
              <span className={`h-2.5 w-2.5 rounded-full ${COLOR[c]}`} aria-hidden="true" />
              {CATEGORY_LABEL[c]} <span className="font-medium text-navy-900">{formatRupees(plan.byCategory[c])}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* The hotel: choose or change it here, and its class sets the room price. */}
      <section ref={stayRef} aria-labelledby="budget-stay" className="mt-5 scroll-mt-40 rounded-xl bg-sandstone-100/60 p-4">
        <h3 id="budget-stay" className="font-display text-xl text-navy-900">Your hotel</h3>
        <p className="mt-1 font-semibold text-navy-900" translate="no">{hotel ? hotel.name : "No hotel chosen yet"}</p>
        <p className="text-ink-soft">
          {hotel && `${classLabel(hotel.stars)}. `}
          {settings.nights === 0
            ? "No nights to pay for."
            : settings.stayBooked
              ? "Already booked, so it isn't added to the total."
              : `${plan.rooms} room${plan.rooms > 1 ? "s" : ""} × ${settings.nights} night${settings.nights > 1 ? "s" : ""}, about ${formatRupees(plan.nightly)} a room each night${realPrice ? " (the price you entered)" : " (our estimate)"}.`}
        </p>
        <button ref={changeRef} type="button" aria-expanded={choosing} onClick={() => setChoosing((v) => !v)} className="mt-3 min-h-11 rounded-lg bg-navy-900 px-5 font-semibold text-ivory hover:bg-navy-800">
          {choosing ? "Close the list" : hotel ? "Change hotel" : "Choose a hotel"}
        </button>
        {choosing && (
          <HotelPicker
            list={hotels}
            stops={stops}
            chosen={hotel?.name}
            priceOf={hotelRate}
            totalWith={totalWith}
            onChoose={chooseHotel}
          />
        )}
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
          <span className="flex items-center gap-2 text-ink-soft">
            <Stepper value={settings.nights} min={0} max={30} onChange={(nights) => update({ nights })} label="nights" /> nights
          </span>
          <button type="button" aria-pressed={settings.stayBooked} onClick={() => update({ stayBooked: !settings.stayBooked })} className={`${pill(settings.stayBooked)} min-h-11`}>
            {settings.stayBooked ? "Already booked" : "Already booked?"}
          </button>
          {hotel && !settings.stayBooked && settings.nights > 0 && (
            <label className="flex items-center gap-2 text-ink-soft">
              Real price per night ₹
              <input
                type="number"
                inputMode="numeric"
                min={0}
                step={100}
                placeholder={String(plan.nightly)}
                value={realPrice ?? ""}
                onChange={(e) => update({ roomPrice: Number(e.target.value) > 0 ? { hotel: hotel.name, amount: Math.round(Number(e.target.value)) } : null })}
                className="min-h-11 w-28 rounded-lg border border-sandstone-300 bg-white px-3 font-semibold text-navy-900"
              />
            </label>
          )}
          {!hotel && !settings.stayBooked && (
            <label className="flex items-center gap-2 text-ink-soft">
              Area
              <select value={plan.area.id} onChange={(e) => update({ areaId: e.target.value })} className="min-h-11 max-w-56 rounded-lg border border-sandstone-300 bg-white px-3 text-navy-900">
                {STAY_AREAS.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </section>

      {/* Settings: each one re-prices the whole trip. */}
      <div className="mt-5 flex flex-col gap-3 rounded-xl bg-sandstone-100/60 p-3">
        <Row label="Style">
          {(Object.keys(STYLE_LABEL) as BudgetStyle[]).map((s) => (
            <button key={s} type="button" aria-pressed={settings.style === s} onClick={() => update({ style: s })} className={pill(settings.style === s)}>
              {STYLE_LABEL[s]}
            </button>
          ))}
        </Row>
        <Row label="Rides">
          {(Object.keys(RIDE_LABEL) as RideMode[]).map((r) => (
            <button key={r} type="button" aria-pressed={settings.ride === r} onClick={() => update({ ride: r })} className={pill(settings.ride === r)}>
              {RIDE_LABEL[r]}
            </button>
          ))}
        </Row>
      </div>

      {/* Three ways to read the same numbers. */}
      <div role="tablist" aria-label="Budget view" className="mt-5 flex gap-1 rounded-full bg-sandstone-100 p-1">
        {(
          [
            ["trip", "Whole trip"],
            ["day", "Per day"],
            ["person", "Per person"],
          ] as [View, string][]
        ).map(([v, label]) => (
          <button key={v} type="button" role="tab" aria-selected={view === v} onClick={() => setView(v)} className={`flex-1 rounded-full py-1.5 text-xs font-medium ${view === v ? "bg-white text-navy-900 shadow-soft" : "text-ink-soft"}`}>
            {label}
          </button>
        ))}
      </div>

      {view !== "day" ? (
        <ul className="mt-4 flex flex-col gap-2.5">
          {COST_CATEGORIES.map((c) => {
            const amount = view === "person" ? Math.round(plan.byCategory[c] / plan.settings.people) : plan.byCategory[c];
            const max = Math.max(...COST_CATEGORIES.map((k) => plan.byCategory[k]), 1);
            return (
              <li key={c} className="grid grid-cols-[7.5rem_1fr_auto] items-center gap-3 text-sm">
                <span className="text-ink-soft">
                  <Icon name={ICON[c]} className="mr-1.5 h-4 w-4 align-[-0.15em]" />
                  {CATEGORY_LABEL[c]}
                </span>
                <span className="h-2.5 overflow-hidden rounded-full bg-sandstone-100">
                  <span className={`block h-full ${COLOR[c]} transition-[width] duration-300`} style={{ width: `${(plan.byCategory[c] / max) * 100}%` }} />
                </span>
                <span className="font-medium text-navy-900">{formatRupees(amount)}</span>
              </li>
            );
          })}
          {view === "person" && (
            <li className="mt-1 flex justify-between border-t border-sandstone-200 pt-2 text-sm font-semibold text-navy-900">
              <span>Each person</span>
              <span>{formatRupees(plan.perPerson)}</span>
            </li>
          )}
        </ul>
      ) : (
        <ul className="mt-4 flex flex-col gap-2">
          {plan.days.map((d) => {
            const maxDay = Math.max(...plan.days.map((x) => x.total), 1);
            const open = openDay === d.dayNumber;
            return (
              <li key={d.dayNumber} className="rounded-xl border border-sandstone-200/70">
                <button type="button" aria-expanded={open} onClick={() => setOpenDay(open ? null : d.dayNumber)} className="grid w-full grid-cols-[3.5rem_1fr_auto] items-center gap-3 px-3 py-2 text-left text-sm">
                  <span className="font-medium text-saffron-600">Day {d.dayNumber}</span>
                  <span className="flex h-2.5 overflow-hidden rounded-full bg-sandstone-100" style={{ width: `${Math.max(8, (d.total / maxDay) * 100)}%` }}>
                    {COST_CATEGORIES.map((c) => (
                      <span key={c} className={COLOR[c]} style={{ width: `${(d.byCategory[c] / Math.max(1, d.total)) * 100}%` }} />
                    ))}
                  </span>
                  <span className="font-medium text-navy-900">{formatRupees(d.total)}</span>
                </button>
                {open && (
                  <ul className="flex flex-col gap-1 border-t border-sandstone-100 px-3 py-2 text-xs">
                    {d.lines.map((l, i) => (
                      <li key={`${l.label}-${i}`} className="flex justify-between gap-3 text-ink-soft">
                        <span className="min-w-0 truncate">
                          <Icon name={ICON[l.category]} className="mr-1.5 h-4 w-4 align-[-0.15em]" />
                          {l.label}
                          {l.verified && <span className="ml-1 text-leaf-600" title="Price from verified place data"><Icon name="check" className="h-4 w-4 align-[-0.15em]" /></span>}
                        </span>
                        <span className="shrink-0 font-medium text-navy-900">{formatRupees(l.amount)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {/* Cheaper options, each priced in rupees before you tap. */}
      <div className={`mt-6 rounded-xl p-4 ${over ? "bg-saffron-600/10" : "bg-sandstone-100/60"}`}>
        <p className="text-sm font-semibold text-navy-900">{over ? "Bring it under budget" : "Ways to spend less"}</p>
        {levers.length === 0 ? (
          <p className="mt-1 text-xs text-ink-soft">You&rsquo;re already on the cheapest settings.</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-2">
            {levers.map((l) => (
              <li key={l.id} className="flex items-center justify-between gap-3 rounded-lg bg-white px-3 py-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-navy-900">{l.title}</p>
                  <p className="text-xs text-ink-soft">{l.detail}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="text-xs font-semibold text-leaf-600">−{formatRupees(l.saving)}</span>
                  {l.id !== "family-room" && (
                    <button type="button" onClick={() => update(l.settings)} className="rounded-lg bg-navy-900 px-3 py-1 text-xs font-medium text-ivory hover:bg-navy-800">
                      Apply
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        {swaps === null ? (
          <button type="button" onClick={findSwaps} disabled={loadingSwaps || !trip} className="mt-3 rounded-lg border border-navy-900/20 bg-white px-4 py-1.5 text-xs font-medium text-navy-900 hover:bg-sandstone-100 disabled:opacity-60">
            {loadingSwaps ? "Finding cheaper stops…" : "Find cheaper stops"}
          </button>
        ) : swaps.length === 0 ? (
          <p className="mt-3 text-xs text-ink-soft">No cheaper stop with a verified price for this plan.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {swaps.map((swap) => {
              const saving = swapSaving(swap);
              return (
                <li key={swap.fromPlaceId} className="flex items-center justify-between gap-3 rounded-lg bg-white px-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-navy-900">
                      {placesById.get(swap.fromPlaceId)?.name} → {placesById.get(swap.toPlaceId)?.name}
                    </p>
                    <p className="line-clamp-1 text-xs text-ink-soft">{swap.reason}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {saving > 0 && <span className="text-xs font-semibold text-leaf-600">≈ −{formatRupees(saving)}</span>}
                    <button type="button" onClick={() => applySwap(swap)} className="rounded-lg bg-navy-900 px-3 py-1 text-xs font-medium text-ivory hover:bg-navy-800">
                      Swap
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <StopRoutes itinerary={itinerary} placesById={placesById} />

      <p className="mt-4 text-xs text-ink-soft">
        Built from your {plan.days.flatMap((d) => d.lines).length} plan items; {verifiedLines} use verified place prices (marked with a tick), the rest typical rates.
        Hotels: check booking sites for your dates.
      </p>
    </div>
  );
}

/** The way to every stop, one day at a time. */
function StopRoutes({ itinerary, placesById }: { itinerary: Itinerary; placesById: Map<string, Place> }) {
  const [dayNumber, setDayNumber] = useState(1);
  const day = itinerary.days.find((d) => d.dayNumber === dayNumber) ?? itinerary.days[0];
  const stops = day?.slots.flatMap((s) => placesById.get(s.placeId) ?? []) ?? [];
  if (stops.length === 0 && itinerary.days.length < 2) return null;
  return (
    <section aria-labelledby="stop-routes" className="mt-5">
      <h3 id="stop-routes" className="font-display text-xl text-navy-900">Get to your stops</h3>
      {itinerary.days.length > 1 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {itinerary.days.map((d) => (
            <button
              key={d.dayNumber}
              type="button"
              aria-pressed={d === day}
              onClick={() => setDayNumber(d.dayNumber)}
              className={`min-h-11 rounded-lg px-4 font-semibold ${d === day ? "bg-navy-900 text-ivory" : "bg-sandstone-100 text-navy-900 hover:bg-sandstone-200"}`}
            >
              Day {d.dayNumber}
            </button>
          ))}
        </div>
      )}
      <ul className="mt-2 flex flex-col divide-y divide-sandstone-200">
        {stops.map((place, i) => (
          <li key={`${place.id}-${i}`} className="flex items-center justify-between gap-3 py-2">
            <span className="min-w-0 font-semibold text-navy-900">{place.name}</span>
            <DirectionsButton to={place} from={stops[i - 1]} className="shrink-0" />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="w-12 shrink-0 text-xs font-semibold text-ink-soft">{label}</span>
      {children}
    </div>
  );
}

function Stepper({ value, min, max, onChange, label }: { value: number; min: number; max: number; onChange: (v: number) => void; label: string }) {
  const btn = "px-3 py-1 text-ink-soft hover:text-navy-900 disabled:opacity-30";
  return (
    <span className="inline-flex items-center rounded-full border border-sandstone-200 bg-white">
      <button type="button" aria-label={`Fewer ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)} className={btn}>
        −
      </button>
      <span className="w-7 text-center text-sm font-semibold text-navy-900">{value}</span>
      <button type="button" aria-label={`More ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)} className={btn}>
        +
      </button>
    </span>
  );
}
