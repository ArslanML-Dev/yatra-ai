"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { TripLeg } from "@/features/transport/lib/multimodal";
import { fareRanges } from "@/features/transport/lib/fare";
import { olaLink, uberLink } from "@/features/transport/lib/ride-links";
import { Icon } from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-paths";
import { choiceTags, stationLabel, whyBest, type RouteChoice } from "./choices";
import type { Spot } from "./SpotField";

const KIND_ICON: Record<RouteChoice["kind"], IconName> = { road: "car", walk: "walk", metro: "metro" };
const LEG_ICON: Record<TripLeg["mode"], IconName> = { walk: "walk", auto: "auto", metro: "metro" };
const BY: Record<RouteChoice["kind"], string> = { road: "Auto or cab", walk: "Walk", metro: "Metro" };

const fmtKm = (n: number) => `${n < 10 ? n.toFixed(1) : Math.round(n)} km`;
export const fmtMin = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`);
const fmtCost = ({ low, high }: RouteChoice["cost"]) => (high === 0 ? "Free" : low === high ? `₹${low}` : `₹${low}–${high}`);

function legText(leg: TripLeg): string {
  if (leg.mode === "metro") return `Metro from ${stationLabel(leg.from)} to ${stationLabel(leg.to)}, ${leg.stops} stop${leg.stops === 1 ? "" : "s"}, towards ${stationLabel(leg.toward!)}`;
  const where = leg.to === "Destination" ? "to your destination" : `to ${stationLabel(leg.to)} metro station`;
  return leg.mode === "walk" ? `Walk ${leg.km < 1 ? `${Math.max(50, Math.round(leg.km * 20) * 50)} m` : fmtKm(leg.km)} ${where}` : `Auto ${where}, ${fmtKm(leg.km)}`;
}

/** The ways to get there, best first. The chosen one opens up with its fares or its steps. */
export function RouteChoices({
  ranked,
  chosen,
  from,
  to,
  onChoose,
  onStartFrom,
}: {
  ranked: RouteChoice[];
  chosen: string;
  from: Spot;
  to: Spot;
  onChoose: (id: string) => void;
  /** Plans the rest of the way from a metro station. */
  onStartFrom: (station: string) => void;
}) {
  const tags = choiceTags(ranked);
  const why = whyBest(ranked);
  return (
    <section aria-label="Ways to get there" className="flex flex-col gap-3">
      <ul className="flex flex-col gap-2">
        {ranked.map((c, i) => {
          const on = c.id === chosen;
          const marks = [...(i === 0 && ranked.length > 1 ? ["Best"] : []), ...tags.get(c.id)!];
          return (
            <li key={c.id} className={`overflow-hidden rounded-xl border bg-white ${on ? "border-navy-900" : "border-sandstone-200"}`}>
              <button type="button" onClick={() => onChoose(c.id)} aria-pressed={on} className={`flex w-full items-center gap-3 border-l-[10px] p-3 text-left ${on ? "border-board" : "border-transparent hover:bg-sandstone-100"}`}>
                <Icon name={KIND_ICON[c.kind]} className="h-7 w-7 text-navy-900" />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-display text-2xl leading-tight text-navy-900 tabular-nums">{fmtMin(c.minutes)}</span>
                    <span className="text-ink-soft tabular-nums">{fmtKm(c.km)}</span>
                  </span>
                  <span className="block truncate text-ink">{c.kind === "walk" ? c.name : `${c.noFare ? "By road" : BY[c.kind]}, ${c.name}`}</span>
                  {marks.length > 0 && (
                    <span className="mt-1 flex flex-wrap gap-1.5">
                      {marks.map((m) => (
                        <span key={m} className={`rounded px-2 py-0.5 text-sm font-semibold ${m === "Best" ? "bg-board text-board-ink" : "bg-sandstone-100 text-navy-900"}`}>
                          {m}
                        </span>
                      ))}
                    </span>
                  )}
                </span>
                <span className="shrink-0 font-semibold text-navy-900 tabular-nums">{c.noFare ? null : fmtCost(c.cost)}</span>
              </button>
              {on && ((c.kind !== "walk" && !c.noFare) || (i === 0 && why)) && (
                <div className="border-t border-sandstone-200 px-4 py-3">
                  {i === 0 && why && <p className="text-ink">{why}</p>}
                  {c.kind === "road" && !c.noFare && <Fares km={c.km} from={from} to={to} />}
                  {c.legs && <Legs legs={c.legs} onStartFrom={onStartFrom} />}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="text-sm text-ink-soft">
        Times are estimates for this hour of the day, not live traffic.{ranked.some((c) => c.kind !== "walk" && !c.noFare) && " Road times include about 5 minutes to find a ride."}
        {ranked.some((c) => c.estimated) && " Some distances are straight-line guesses, because the road router didn't answer."}
      </p>
    </section>
  );
}

function Fares({ km, from, to }: { km: number; from: Spot; to: Spot }) {
  const link = "inline-flex min-h-11 items-center rounded-lg bg-sandstone-100 px-4 font-semibold text-navy-900 hover:bg-sandstone-200";
  return (
    <>
      <ul className="mt-1 flex flex-col divide-y divide-sandstone-100">
        {fareRanges(km).map((f) => (
          <li key={f.mode} className="flex items-baseline justify-between gap-3 py-2">
            <span>
              <span className="font-semibold text-navy-900">{f.mode}</span>
              <span className="block text-sm text-ink-soft">{f.note}</span>
            </span>
            <span className="font-semibold text-navy-900 tabular-nums">₹{f.low}–{f.high}</span>
          </li>
        ))}
      </ul>
      <p className="text-sm text-ink-soft">Fair prices, by Yatra&rsquo;s estimate. If a quote is far above the range, ask another driver.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <a className={link} target="_blank" rel="noopener noreferrer" href={olaLink(to.coordinates, to.name, from.coordinates)}>
          Book on Ola
        </a>
        {/* Uber's link always picks up from where the phone is. */}
        {from.mine && (
          <a className={link} target="_blank" rel="noopener noreferrer" href={uberLink(to.coordinates, to.name)}>
            Book on Uber
          </a>
        )}
      </div>
    </>
  );
}

function Legs({ legs, onStartFrom }: { legs: TripLeg[]; onStartFrom: (station: string) => void }) {
  const last = legs[legs.length - 1];
  return (
    <>
      <ol className="mt-2 flex flex-col gap-3">
        {legs.map((leg, i) => (
          <li key={i} className="flex items-start gap-3">
            <Icon name={LEG_ICON[leg.mode]} className="mt-0.5 h-5 w-5" />
            <span className="min-w-0 flex-1 text-ink">{legText(leg)}</span>
            <span className="shrink-0 text-sm text-ink-soft tabular-nums">
              {leg.minutes} min{leg.cost > 0 ? ` · ₹${leg.cost}` : ""}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-sm text-ink-soft">Metro fare for one person, auto fare for the whole auto. Trains run about 6 am to 10 pm.</p>
      {last.mode !== "metro" && (
        <button type="button" onClick={() => onStartFrom(last.from)} className="mt-2 min-h-11 text-left font-semibold text-saffron-600 underline underline-offset-4">
          Off the train? Get directions from {stationLabel(last.from)}
        </button>
      )}
    </>
  );
}
