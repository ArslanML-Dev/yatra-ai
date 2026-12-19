import type { Place } from "@/types/place";
import type { Leg } from "@/features/transport/lib/osrm";
import { chooseRide, RIDE_ICON, RIDE_NAME, type Traveller } from "@/features/transport/lib/choose-ride";
import { estimateAutoFare } from "@/features/transport/lib/fare";
import { buildDirectionsHref } from "@/lib/geo/directions-url";

const km = (n: number) => `${n < 10 ? n.toFixed(1) : Math.round(n)} km`;

/** How to get from the previous stop to this one, as one travel chip:
 * the ride a real person would take for this traveller (walk, metro, auto
 * or cab, see chooseRide), with time and approximate cost. Road times
 * come from OSRM where available. */
export function HopInfo({
  from,
  to,
  walk,
  drive,
  traveller,
  hour,
}: {
  from: Place;
  to: Place;
  walk?: Leg;
  drive?: Leg;
  traveller: Traveller;
  hour?: number;
}) {
  const pick = chooseRide(from.coordinates, to.coordinates, traveller, hour);
  const leg = pick.mode === "walk" ? walk : drive;
  const kmShown = leg?.km ?? pick.km;
  const minutes = leg?.minutes ?? Math.round((pick.km / (pick.mode === "walk" ? 4.5 : 18)) * 60);
  const cost =
    pick.mode === "auto" && drive ? estimateAutoFare(drive.km) * Math.ceil(traveller.people / 3) : pick.cost;
  const href = buildDirectionsHref(to.coordinates, from.coordinates, pick.mode === "walk" ? "walking" : "driving");
  const chip = "inline-flex items-center gap-1.5 rounded-full border border-sandstone-200 bg-white px-3 py-1 text-xs text-navy-900";

  return (
    <div className="flex flex-wrap items-center gap-2 py-1" aria-label={`Getting here from ${from.name}`}>
      <a href={href} target="_blank" rel="noopener noreferrer" className={`${chip} hover:border-saffron-600`} title={pick.why}>
        <span aria-hidden="true">{RIDE_ICON[pick.mode]}</span>
        <span className="font-medium">
          {pick.mode === "metro" && pick.metro ? `Metro ${pick.metro.from.name} → ${pick.metro.to.name}` : RIDE_NAME[pick.mode]}
          {cost > 0 && ` ≈ ₹${cost}`}
        </span>
        <span className="text-ink-soft">
          · {pick.mode === "metro" && pick.metro ? `${pick.metro.stops} stops` : `${minutes} min`} · {km(kmShown)}
        </span>
        {leg?.estimated && <span className="text-ink-soft" title="Straight-line estimate, road route unavailable">≈</span>}
      </a>
      <span className="text-[11px] text-ink-soft/80">{pick.why}</span>
    </div>
  );
}
