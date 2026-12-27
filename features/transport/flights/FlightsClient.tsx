"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { getJson } from "@/lib/net/get-json";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { SuggestBox } from "@/features/transport/components/SuggestBox";
import { suggest } from "@/features/transport/trains/journey";
import { haversineDistanceKm } from "@/lib/geo/distance";
import { FlightPlanB } from "@/features/transport/plan-b/PlanB";
import { AIRPORT_BOARD, LucknowFlights } from "./LucknowFlights";
import { airlineOf, currentLeg, parseFlightNo, phase, ticketNo, type Airport, type FlightNo, type Plane } from "./flight";

const MapView = dynamic(() => import("@/features/map/components/MapView").then((m) => m.MapView), { ssr: false });

const REFRESH_MS = 20_000;
/** Planes higher than this near an airport are only passing over it. */
const PASSING_FT = 15_000;

const airportsOnce = (() => {
  let hit: Promise<Airport[]> | null = null;
  return () => {
    hit ??= getJson<[string, string, string, number, number, string][]>("/flights/airports.json?v=1", { timeoutMs: 30_000 }).then((rows) => rows.map(([iata, city, name, lat, lng, country]) => ({ iata, city, name, at: { lat, lng }, country })));
    hit.catch(() => (hit = null));
    return hit;
  };
})();

const usualRoute = (f: FlightNo): Promise<string | null> =>
  getJson<Record<string, string>>(`/flights/routes/${f.icao}.json?v=1`)
    .then((all) => all[f.number] ?? null)
    .catch(() => null);

/** Repeats `job` while the page is visible, and gives the time for "12 s ago". */
function useLive(job: () => Promise<void>) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const run = () => document.visibilityState === "visible" && void job();
    run();
    const poll = setInterval(run, REFRESH_MS);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearInterval(poll);
      clearInterval(tick);
    };
  }, [job]);
  return now;
}

const ago = (at: number, now: number) => `${Math.max(0, Math.round((now - at) / 1000))} s ago`;
const height = (p: Plane) => (p.altitude === null ? null : `${p.altitude.toLocaleString("en-IN")} ft`);

function Flight({ flight, airports }: { flight: FlightNo; airports: Airport[] }) {
  const [planes, setPlanes] = useState<Plane[] | "failed" | null>(null);
  const [route, setRoute] = useState<Airport[]>([]);
  const callsign = flight.icao + flight.number;

  useEffect(() => {
    void usualRoute(flight).then((r) => {
      const stops = (r ?? "").split("-").map((code) => airports.find((a) => a.iata === code));
      if (stops.length > 1 && stops.every((a) => a !== undefined)) setRoute(stops);
    });
  }, [flight, airports]);

  const job = useCallback(async () => {
    const body = await getJson<{ planes: Plane[] }>(`/api/flights?callsign=${callsign}`, { tries: 2 }).catch(() => null);
    // Keep the last known position on a failed refresh: its age is on screen.
    setPlanes((old) => (body ? body.planes : Array.isArray(old) && old.length > 0 ? old : "failed"));
  }, [callsign]);
  const now = useLive(job);

  const plane = Array.isArray(planes) ? planes[0] : undefined;
  const leg = plane ? currentLeg(route, plane) : null;
  const share = leg ? Math.round((leg.doneKm / (leg.doneKm + leg.leftKm)) * 100) : 0;
  const site = `https://www.google.com/search?q=${encodeURIComponent(`${flight.iata} ${flight.number} flight status`)}`;

  return (
    <article aria-labelledby="flight-no" className="mt-8">
      <h2 id="flight-no" className="font-display text-h2 leading-tight text-navy-900">
        {flight.iata} {flight.number}, {flight.airline}
      </h2>
      {route.length > 1 && <p className="mt-1 text-lg text-ink-soft">Usually flies {route.map((a) => a.city).join(" to ")}</p>}

      {planes === null && <p role="status" className="mt-4 text-ink-soft">Looking for this plane…</p>}
      {planes === "failed" && <p role="status" className="mt-4 rounded-xl bg-white p-5 text-ink">Live positions aren&rsquo;t loading right now. We&rsquo;ll keep trying while this page is open.</p>}
      {Array.isArray(planes) && !plane && (
        <div role="status" className="mt-4 rounded-xl bg-white p-5">
          <h3 className="text-h4 text-navy-900">No signal from this flight right now</h3>
          <p className="mt-1 max-w-2xl text-ink-soft">
            It may not have left, may have landed, may be out of range of the volunteers&rsquo; receivers, or may use a different name on the radio. So this doesn&rsquo;t mean it is late or cancelled.
          </p>
        </div>
      )}

      {plane && (
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl bg-board-ink p-5 text-white">
            <p className="font-display text-h2 leading-tight text-board">{phase(plane)}</p>
            {leg && (
              <>
                <div className="mt-4 flex justify-between gap-4 font-semibold">
                  <span>{leg.from.city} ({leg.from.iata})</span>
                  <span className="text-right">{leg.to.city} ({leg.to.iata})</span>
                </div>
                <div className="relative my-3 h-1.5 rounded bg-[#4a5157]">
                  <div className="h-full rounded bg-board" style={{ width: `${share}%` }} />
                  <span className="absolute -top-3 -translate-x-1/2 text-board" style={{ left: `${share}%` }}>
                    <Icon name="plane" className="h-7 w-7" filled rotate={90} />
                  </span>
                </div>
                <p className="text-lg">
                  {Math.round(leg.leftKm)} km to go{leg.minutesLeft !== null ? `, landing in about ${leg.minutesLeft} min (our estimate)` : ""}
                </p>
              </>
            )}
            <p className="mt-3 text-[#c3c8cd]">
              {[plane.kmh !== null && `${plane.kmh} km/h`, !plane.onGround && height(plane), plane.type && `aircraft ${plane.type}`].filter(Boolean).join(", ")}
            </p>
            <p className="mt-1 text-[#c3c8cd]">Position received {ago(plane.seenAt, now || plane.seenAt)}</p>
          </div>
          <div className="h-72 overflow-hidden rounded-xl lg:h-auto lg:min-h-72">
            <MapView places={[]} center={plane.at} pin={{ coordinates: plane.at, label: `${flight.iata} ${flight.number}` }} />
          </div>
        </div>
      )}

      <p className="mt-4 text-ink-soft">
        Terminal, gate, delay and cancellation aren&rsquo;t in the open data.{" "}
        {route.some((a) => a.iata === "LKO") && <><a href={AIRPORT_BOARD} target="_blank" rel="noopener noreferrer" className="font-semibold text-saffron-600 underline underline-offset-4">See Lucknow airport&rsquo;s own board ↗</a>. </>}
        <a href={site} target="_blank" rel="noopener noreferrer" className="font-semibold text-saffron-600 underline underline-offset-4">Look up today&rsquo;s status ↗</a> or check the airline&rsquo;s app.
      </p>
    </article>
  );
}

function Nearby({ airport, onOpen }: { airport: Airport; onOpen: (f: FlightNo) => void }) {
  const [planes, setPlanes] = useState<Plane[] | "failed" | null>(null);
  const job = useCallback(async () => {
    const body = await getJson<{ planes: Plane[] }>(`/api/flights?lat=${airport.at.lat}&lng=${airport.at.lng}`, { tries: 2 }).catch(() => null);
    setPlanes((old) => (body ? body.planes : Array.isArray(old) ? old : "failed"));
  }, [airport]);
  const now = useLive(job);

  if (planes === null) return <p role="status" className="mt-4 text-ink-soft">Listening for planes…</p>;
  if (planes === "failed") return <p role="status" className="mt-4 text-ink-soft">Live positions aren&rsquo;t loading right now. We&rsquo;ll keep trying while this page is open.</p>;
  const near = planes
    .filter((p) => p.onGround || (p.altitude ?? Infinity) < PASSING_FT)
    .map((p) => ({ p, km: haversineDistanceKm(p.at, airport.at) }))
    .sort((a, b) => a.km - b.km);
  if (near.length === 0) return <p role="status" className="mt-4 text-ink-soft">No plane heard near {airport.city} at the moment. Receivers don&rsquo;t cover every airport.</p>;

  return (
    <ul className="mt-4 divide-y divide-[#3a4046] rounded-xl bg-board-ink px-4 text-white">
      {near.map(({ p, km }) => {
        const known = parseFlightNo(p.callsign);
        const doing = p.onGround ? phase(p) : p.climb !== null && p.climb < -200 ? "Coming down" : p.climb !== null && p.climb > 200 ? "Climbing" : "Level";
        return (
          <li key={p.callsign} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3">
            {known ? (
              <button type="button" onClick={() => onOpen(known)} className="min-h-11 text-left font-display text-h4 text-board underline underline-offset-4">
                {ticketNo(p.callsign)}
              </button>
            ) : (
              <span className="flex min-h-11 items-center font-display text-h4">{p.callsign}</span>
            )}
            <span className="text-[#c3c8cd]">
              {airlineOf(p.callsign) ? `${airlineOf(p.callsign)}. ` : ""}
              {doing}, {Math.round(km)} km away{!p.onGround && height(p) ? ` at ${height(p)}` : ""}, heard {ago(p.seenAt, now || p.seenAt)}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function FlightsClient({ landing }: { landing: ReactNode }) {
  const [airports, setAirports] = useState<Airport[]>([]);
  const [text, setText] = useState("");
  const [flight, setFlight] = useState<FlightNo | null>(null);
  const [note, setNote] = useState("");
  const [place, setPlace] = useState("Lucknow");
  const [airport, setAirport] = useState<Airport | null>(null);
  const track = useRef<HTMLElement>(null);
  const indian = airports.filter((a) => a.country === "IN");

  useEffect(() => {
    airportsOnce().then(
      (list) => {
        setAirports(list);
        setAirport(list.find((a) => a.iata === "LKO") ?? null);
      },
      () => setNote("The airport list didn't load. Check your connection and reload the page."),
    );
  }, []);

  function open(f: FlightNo) {
    setFlight(f);
    setText(`${f.iata} ${f.number}`);
    setNote("");
    track.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div>
      <nav aria-label="On this page" className="flex flex-wrap gap-x-6 text-lg font-semibold">
        {[["direct", "Direct flights"], ["track", "Follow a flight"], ["plan-b", "Delayed or cancelled"], ["landing", "When you land"], ["near", "Planes around an airport"]].map(([id, label]) => (
          <a key={id} href={`#${id}`} className="flex min-h-11 items-center text-navy-900 underline decoration-saffron-600 underline-offset-8">{label}</a>
        ))}
      </nav>

      <section id="direct" aria-labelledby="direct-h" className="mt-8 scroll-mt-24">
        <h2 id="direct-h" className="text-h3 text-navy-900">Direct flights</h2>
        {!note && <LucknowFlights airports={airports} onOpen={open} />}
      </section>

      <section id="track" ref={track} aria-labelledby="track-h" className="mt-14 scroll-mt-24">
      <h2 id="track-h" className="text-h3 text-navy-900">Follow a flight</h2>
      <p className="mt-1 max-w-2xl text-ink-soft">See the plane on the map, its height and speed, and how far it has to go.</p>
      <form
        className="mt-3 flex flex-wrap items-end gap-3 rounded-xl bg-white p-5"
        onSubmit={(e) => {
          e.preventDefault();
          const f = parseFlightNo(text);
          if (f) open(f);
          else setNote("Type the flight number from your ticket, such as 6E 2052 or AI 411.");
        }}
      >
        <label className="min-w-0 flex-1 basis-56 font-semibold text-navy-900">
          Flight number
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="6E 2052" autoComplete="off" autoCapitalize="characters" maxLength={12} className="mt-1 block min-h-12 w-full rounded-lg border-2 border-navy-900 bg-ivory px-3 text-lg text-ink outline-none placeholder:text-ink-soft focus:border-saffron-600" />
        </label>
        <Button type="submit" className="min-h-12">Find my flight</Button>
        {note && <p role="status" className="w-full text-ink-soft">{note}</p>}
      </form>

      {flight && airports.length > 0 && <Flight key={flight.icao + flight.number} flight={flight} airports={airports} />}
      </section>

      <section id="plan-b" aria-labelledby="plan-b-h" className="mt-14 scroll-mt-24">
        <h2 id="plan-b-h" className="text-h3 text-navy-900">Flight delayed or cancelled?</h2>
        <p className="mt-1 max-w-2xl text-ink-soft">What the airline must give you, before you accept less.</p>
        <FlightPlanB />
      </section>

      <section id="landing" aria-labelledby="landing-h" className="mt-14 scroll-mt-24">
        <h2 id="landing-h" className="text-h3 text-navy-900">When you land in Lucknow</h2>
        {landing}
      </section>

      <section id="near" aria-labelledby="near-h" className="mt-14 scroll-mt-24">
        <h2 id="near-h" className="text-h3 text-navy-900">Planes around an airport now</h2>
        <p className="mt-1 max-w-2xl text-ink-soft">Meeting someone? See what is coming down towards the runway.</p>
        <div className="mt-3 max-w-sm">
          <SuggestBox
            label="Airport"
            placeholder="City or code"
            value={place}
            onText={setPlace}
            find={(t) => suggest(t, indian, (a) => a.iata, (a) => `${a.city} ${a.name}`)}
            onPick={(a) => {
              setPlace(a.city);
              setAirport(a);
            }}
            keyOf={(a) => a.iata}
            titleOf={(a) => a.city}
            noteOf={(a) => a.iata}
          />
        </div>
        {airport && <Nearby key={airport.iata} airport={airport} onOpen={open} />}
        <p className="mt-4 text-sm text-ink-soft">
          Positions: <a href="https://adsb.lol" target="_blank" rel="noopener noreferrer" className="underline">adsb.lol</a> contributors, open data (ODbL). For interest and planning only.
        </p>
      </section>
    </div>
  );
}
