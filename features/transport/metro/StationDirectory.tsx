import Link from "next/link";
import type { StationGuide } from "@/features/transport/lib/metro-tours";
import { fareEstimate } from "@/features/transport/lib/metro-tours";
import { formatCategoryLabel } from "@/lib/utils/format";
import { buildDirectionsHref } from "@/lib/geo/directions-url";

function mapsLink(lat: number, lng: number): string {
  return buildDirectionsHref({ lat, lng });
}

/** Every Red Line station as a card: what's walkable, what's a short ride,
 * fares from the airport and Charbagh, and directions. */
export function StationDirectory({ guide }: { guide: StationGuide[] }) {
  return (
    <ol className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {guide.map((g) => (
        <li key={g.station.osmNodeId} id={`station-${g.index + 1}`} className="min-w-0 scroll-mt-24 rounded-2xl bg-white p-5 shadow-soft ring-1 ring-sandstone-200">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#d7263d] text-sm font-bold text-white">
              {g.index + 1}
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-xl leading-tight text-navy-900">{g.station.name}</h3>
              <p lang="hi" className="text-sm text-ink-soft">{g.station.nameHi}</p>
            </div>
            <a
              href={mapsLink(g.station.lat, g.station.lng)}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 rounded-lg border border-sandstone-200 flex min-h-11 items-center px-3 text-xs font-semibold text-navy-900 hover:border-navy-700"
            >
              Directions ↗
            </a>
          </div>

          {g.interchange && <p className="mt-3 rounded-xl bg-gold-400/15 px-3 py-2 text-sm text-navy-900">Connects to: {g.interchange}</p>}

          <dl className="mt-3 grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 text-sm">
            <div className="rounded-xl bg-sandstone-100 px-3 py-2">
              <dt className="text-xs text-ink-soft">From the airport</dt>
              <dd className="font-semibold text-ink">
                {g.fromAirport === 0 ? "This is the airport" : `${g.fromAirport} stops · about ₹${fareEstimate(g.fromAirport)}`}
              </dd>
            </div>
            <div className="rounded-xl bg-sandstone-100 px-3 py-2">
              <dt className="text-xs text-ink-soft">From Charbagh</dt>
              <dd className="font-semibold text-ink">
                {g.fromCharbagh === 0 ? "This is Charbagh" : `${g.fromCharbagh} stops · about ₹${fareEstimate(g.fromCharbagh)}`}
              </dd>
            </div>
          </dl>

          <div className="mt-4">
            <p className="text-xs font-semibold text-leaf-600">Walk from here</p>
            {g.walk.length > 0 ? (
              <ul className="mt-1">
                {g.walk.map((w) => (
                  <li key={w.place.id} className="flex items-center justify-between gap-3 text-sm">
                    <Link href={`/place/${w.place.id}`} className="flex min-h-10 min-w-0 flex-wrap items-center gap-x-1 text-navy-900 hover:underline">
                      {w.place.name} <span className="text-ink-soft">· {formatCategoryLabel(w.place.category)}</span>
                    </Link>
                    <span className="shrink-0 text-ink-soft">{w.km.toFixed(1)} km</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-sm text-ink-soft">Nothing from our guide within a 1.5 km walk.</p>
            )}
          </div>

          {g.ride.length > 0 && (
            <div className="mt-3">
              <p className="text-xs font-semibold text-saffron-600">Short e-rickshaw or auto ride</p>
              <ul className="mt-1">
                {g.ride.map((r) => (
                  <li key={r.place.id} className="flex items-center justify-between gap-3 text-sm">
                    <Link href={`/place/${r.place.id}`} className="flex min-h-10 min-w-0 flex-wrap items-center gap-x-1 text-navy-900 hover:underline">
                      {r.place.name}
                    </Link>
                    <span className="shrink-0 text-ink-soft">{r.km.toFixed(1)} km</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}
