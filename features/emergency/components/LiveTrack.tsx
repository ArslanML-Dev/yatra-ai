"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/Skeleton";
import { buildDirectionsHref } from "@/lib/geo/directions-url";

const MapView = dynamic(() => import("@/features/map/components/MapView").then((m) => m.MapView), {
  ssr: false,
  loading: () => <Skeleton className="h-full w-full" />,
});

interface Track {
  situation: string;
  sender: string;
  lat: number;
  lng: number;
  accuracyM: number;
  startedAt: string;
  updatedAt: string;
}

const POLL_MS = 10_000;

function ago(iso: string, now: number): string {
  const s = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (s < 60) return `${s} seconds ago`;
  const m = Math.round(s / 60);
  return m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`;
}

/** What a trusted contact sees after tapping the alert link: the traveller's live position. */
export function LiveTrack({ id }: { id: string }) {
  const [track, setTrack] = useState<Track | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "gone" | "error">("loading");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch(`/api/sos/track?id=${encodeURIComponent(id)}`, { cache: "no-store" });
        const body = (await res.json()) as { track?: Track | null };
        if (cancelled) return;
        if (!res.ok) return setState((s) => (s === "ok" ? s : "error"));
        if (!body.track) return setState("gone");
        setTrack(body.track);
        setState("ok");
      } catch {
        if (!cancelled) setState((s) => (s === "ok" ? s : "error"));
      }
      if (!cancelled) setNow(Date.now());
    };
    void load();
    const timer = setInterval(load, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [id]);

  if (state === "loading") return <Skeleton className="h-96 w-full rounded-2xl" />;
  if (state === "gone" || !track) {
    return (
      <div className="rounded-2xl border border-sandstone-200 bg-white p-6">
        <h1 className="font-display text-h3 text-navy-900">This live location has ended</h1>
        <p className="mt-2 text-ink-soft">Links stay live for 24 hours. Call the traveller, or 112 if you think they are in danger.</p>
        <a href="tel:112" className="mt-4 inline-flex min-h-12 items-center rounded-xl bg-red-600 px-6 font-bold text-white">Call 112</a>
      </div>
    );
  }
  const pin = { coordinates: { lat: track.lat, lng: track.lng }, label: `${track.sender || "Traveller"} · ${track.situation}` };
  const google = buildDirectionsHref({ lat: track.lat, lng: track.lng }, undefined, "driving", track.sender || "Traveller");

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-2xl bg-red-600 p-5 text-white">
        <p className="text-caption font-bold uppercase tracking-wide">🚨 SOS live location</p>
        <h1 className="mt-1 font-display text-h3">
          {track.sender || "Your traveller"} needs help: {track.situation}
        </h1>
        <p className="mt-2 text-sm text-white/90">
          Updated {ago(track.updatedAt, now)} · accurate to about {Math.max(5, track.accuracyM)} m · refreshes every 10 seconds
        </p>
      </div>
      <div className="h-[60vh] min-h-80 overflow-hidden rounded-2xl border border-sandstone-200">
        <MapView places={[]} center={pin.coordinates} pin={pin} />
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <a href={google} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center justify-center rounded-xl bg-navy-900 font-semibold text-ivory">
          Route to them
        </a>
        <a href="tel:112" className="flex min-h-12 items-center justify-center rounded-xl bg-red-600 font-bold text-white">
          Call 112 (police)
        </a>
      </div>
      <p className="text-sm text-ink-soft">
        Coordinates: {track.lat.toFixed(5)}, {track.lng.toFixed(5)}. If you call 112, read these out.
      </p>
    </div>
  );
}
