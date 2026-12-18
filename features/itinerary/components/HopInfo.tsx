import type { Place } from "@/types/place";
import type { Leg } from "@/features/transport/lib/osrm";
import { suggestMetro } from "@/features/transport/lib/metro";
import { estimateAutoFare } from "@/features/transport/lib/fare";
import { buildGoogleMapsDirectionsUrl } from "@/lib/geo/directions-url";

const km = (n: number) => `${n < 10 ? n.toFixed(1) : Math.round(n)} km`;

/** How to get from the previous stop to this one: walking and driving
 * (OSRM road routes, or straight-line estimates), an approximate auto
 * fare, and the metro when both ends sit near Red Line stations. */
export function HopInfo({ from, to, walk, drive }: { from: Place; to: Place; walk?: Leg; drive?: Leg }) {
  const metro = suggestMetro(from.coordinates, to.coordinates);
  const estimated = walk?.estimated || drive?.estimated;
  const walkUrl = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => buildGoogleMapsDirectionsUrl(b, a, "walking");

  return (
    <div className="mb-2 rounded-lg bg-sandstone-100/70 px-3 py-2 text-xs text-ink-soft">
      <p>
        <span className="font-medium text-navy-900">From {from.name}:</span>{" "}
        {walk && `walk ${km(walk.km)} · ${walk.minutes} min`}
        {drive && ` · drive ${km(drive.km)} · ${drive.minutes} min${drive.estimated ? "" : " (no traffic)"}`}
        {drive && ` · auto ≈ ₹${estimateAutoFare(drive.km)} (approximate)`}
        {estimated && " · straight-line estimate, road route unavailable"}
      </p>
      {metro && (
        <p className="mt-1">
          <span className="font-medium text-navy-900">Metro:</span>{" "}
          <a href={walkUrl(from.coordinates, metro.from)} target="_blank" rel="noopener noreferrer" className="text-saffron-600 underline">
            walk {km(metro.walkToKm)} to {metro.from.name}
          </a>{" "}
          → Red Line {metro.stops} stops toward {metro.toward} →{" "}
          <a href={walkUrl(metro.to, to.coordinates)} target="_blank" rel="noopener noreferrer" className="text-saffron-600 underline">
            walk {km(metro.walkFromKm)} from {metro.to.name}
          </a>
        </p>
      )}
    </div>
  );
}
