import type { Place } from "@/types/place";
import type { Leg } from "@/features/transport/lib/osrm";
import { chooseRide, RIDE_ICON, RIDE_NAME, type Traveller } from "@/features/transport/lib/choose-ride";
import { estimateAutoFare } from "@/features/transport/lib/fare";
import { buildDirectionsHref } from "@/lib/geo/directions-url";
import { Icon } from "@/components/ui/Icon";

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

  return (
    <div className="flex min-w-0 items-center gap-2 pb-5 pt-0.5" aria-label={`Getting here from ${from.name}`}>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        title={pick.why}
        className="inline-flex min-w-0 items-center gap-1.5 text-xs text-ink-soft transition-colors hover:text-navy-900"
      >
        <Icon name={RIDE_ICON[pick.mode]} className="h-4 w-4" />
        <span className="truncate">
          <span className="font-medium text-navy-900">
            {pick.mode === "metro" && pick.metro ? `Metro ${pick.metro.from.name} → ${pick.metro.to.name}` : RIDE_NAME[pick.mode]}
          </span>
          {cost > 0 && ` · ₹${cost}`}
          {" · "}
          {pick.mode === "metro" && pick.metro ? `${pick.metro.stops} stops` : `${leg?.estimated ? "≈" : ""}${minutes} min`}
          {" · "}
          {km(kmShown)}
        </span>
      </a>
    </div>
  );
}
