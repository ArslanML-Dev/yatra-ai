"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { HELPLINES, HELPLINES_CHECKED_ON } from "../lib/helplines";
import { SERVICES, SITUATIONS, alertMessage, type Situation } from "../lib/situations";
import {
  contactsStore,
  lastLocationStore,
  senderNameStore,
  smsLink,
  whatsappLink,
  type LastKnownLocation,
} from "../lib/emergency-storage";
import { TrustedContacts } from "./TrustedContacts";
import { InstallAppCard } from "@/components/pwa/InstallAppCard";
import { Icon } from "@/components/ui/Icon";

type LocateState = "idle" | "locating" | "live" | "denied" | "unsupported";
type AlertState = { kind: "idle" } | { kind: "sending" } | { kind: "done"; sent: number };

const timeFormat = new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Asia/Kolkata" });
const TRACK_EVERY_MS = 10_000;

function toLastKnown(position: GeolocationPosition): LastKnownLocation {
  return {
    lat: position.coords.latitude,
    lng: position.coords.longitude,
    accuracyM: Math.round(position.coords.accuracy),
    at: new Date(position.timestamp).toISOString(),
  };
}

/**
 * The SOS screen. Pick what is happening, then one tap alerts your people
 * (automatically where the server can, and a prefilled WhatsApp or SMS
 * otherwise) with a live-tracking link, and one more tap calls the one
 * service that situation needs. Calls, SMS and GPS work with no data;
 * the service worker keeps this page offline (public/sw.js).
 */
export function EmergencyPanel() {
  const contacts = useSyncExternalStore(contactsStore.subscribe, contactsStore.get, contactsStore.getServer);
  const location = useSyncExternalStore(lastLocationStore.subscribe, lastLocationStore.get, lastLocationStore.getServer);
  const sender = useSyncExternalStore(senderNameStore.subscribe, senderNameStore.get, senderNameStore.getServer);
  const [situation, setSituation] = useState<Situation | null>(null);
  const [locate, setLocate] = useState<LocateState>("idle");
  const [trackId, setTrackId] = useState<string | null>(null);
  // Stays on this phone. The link lets contacts follow; only this key can move the pin.
  const trackKey = useRef<string | null>(null);
  const [alert, setAlert] = useState<AlertState>({ kind: "idle" });
  const watchId = useRef<number | null>(null);
  const lastPush = useRef(0);
  const actionsRef = useRef<HTMLDivElement>(null);

  useEffect(() => () => {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
  }, []);

  // While an alert is live, send the newest position to the tracking page.
  useEffect(() => {
    if (!trackId || !location || !situation) return;
    const now = Date.now();
    if (now - lastPush.current < TRACK_EVERY_MS) return;
    lastPush.current = now;
    void fetch("/api/sos/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: trackId, key: trackKey.current, situation: situation.label, sender, lat: location.lat, lng: location.lng, accuracy: location.accuracyM }),
      keepalive: true,
    }).catch(() => {});
  }, [trackId, location, situation, sender]);

  function startLive() {
    if (!("geolocation" in navigator)) return setLocate("unsupported");
    if (watchId.current !== null) return;
    setLocate("locating");
    watchId.current = navigator.geolocation.watchPosition(
      (position) => {
        lastLocationStore.set(toLastKnown(position));
        setLocate("live");
      },
      () => setLocate("denied"),
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 20_000 },
    );
  }

  function stopLive() {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
    watchId.current = null;
    setLocate("idle");
    setTrackId(null);
  }

  function choose(s: Situation) {
    setSituation(s);
    setAlert({ kind: "idle" });
    startLive();
    requestAnimationFrame(() => actionsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  const trackUrl = trackId && typeof window !== "undefined" ? `${window.location.origin}/track/${trackId}` : undefined;
  const facts = situation && location
    ? { situation, sender: sender || undefined, lat: location.lat, lng: location.lng, accuracyM: location.accuracyM, at: new Date(location.at), trackUrl }
    : null;
  const groupMessage = facts ? alertMessage(facts) : "";

  async function alertEveryone() {
    if (!situation || !location) return;
    setAlert({ kind: "sending" });
    const id = trackId ?? crypto.randomUUID();
    if (!trackId) {
      trackKey.current = crypto.randomUUID();
      setTrackId(id);
    }
    lastPush.current = Date.now();
    const url = `${window.location.origin}/track/${id}`;
    const message = alertMessage({ situation, sender: sender || undefined, lat: location.lat, lng: location.lng, accuracyM: location.accuracyM, at: new Date(location.at), trackUrl: url });
    let sent = 0;
    try {
      await fetch("/api/sos/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, key: trackKey.current, situation: situation.label, sender, lat: location.lat, lng: location.lng, accuracy: location.accuracyM }),
      });
      const res = await fetch("/api/sos/alert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phones: contacts.map((c) => c.phone),
          emails: contacts.flatMap((c) => (c.email ? [c.email] : [])),
          subject: `SOS${sender ? ` from ${sender}` : ""}: ${situation.label}`,
          message,
        }),
      });
      sent = res.ok ? (((await res.json()) as { sent?: number }).sent ?? 0) : 0;
    } catch {
      // Offline: the WhatsApp and SMS buttons below still work.
    }
    setAlert({ kind: "done", sent });
  }

  const service = situation ? SERVICES[situation.service] : null;

  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="sos-what" className="rounded-2xl border-2 border-red-600/30 bg-white p-5">
        <h2 id="sos-what" className="font-display text-h4 text-navy-900">
          What&rsquo;s happening?
        </h2>
        <p className="mt-1 text-sm text-ink-soft">Tap one. We&rsquo;ll get your location and ready your alert.</p>
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {SITUATIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => choose(s)}
              aria-pressed={situation?.id === s.id}
              className={`flex min-h-16 items-center gap-3 rounded-xl border-2 px-4 py-3 text-left transition-colors ${
                situation?.id === s.id ? "border-red-600 bg-red-600 text-white" : "border-sandstone-200 bg-ivory text-ink hover:border-red-300"
              }`}
            >
              <Icon name={s.icon} className="h-6 w-6" />
              <span className="leading-tight">
                <span className="block font-semibold">{s.label}</span>
                <span lang="hi" className={`block text-sm ${situation?.id === s.id ? "text-white/85" : "text-ink-soft"}`}>{s.labelHi}</span>
              </span>
            </button>
          ))}
        </div>
        {!situation && (
          <a href="tel:112" className="mt-4 flex min-h-14 items-center justify-center gap-2 rounded-xl bg-red-600 text-lg font-bold text-white">
            No time? Call 112 now
          </a>
        )}
      </section>

      {situation && service && (
        <div ref={actionsRef} className="flex scroll-mt-24 flex-col gap-4 animate-rise">
          <section aria-labelledby="sos-alert" className="rounded-2xl bg-red-600 p-5 text-white">
            <h2 id="sos-alert" className="font-display text-h4">
              1. Alert my people
            </h2>
            <LocationLine location={location} locate={locate} />
            {contacts.length === 0 ? (
              <p className="mt-3 rounded-xl bg-white/15 p-3 text-sm">
                Add a parent, sibling or friend below first. Until then, use WhatsApp or Share to send your location to anyone.
              </p>
            ) : (
              <button
                type="button"
                onClick={alertEveryone}
                disabled={!location || alert.kind === "sending"}
                className="mt-4 min-h-16 w-full rounded-xl bg-white text-lg font-extrabold text-red-700 shadow-lg transition-transform active:scale-[0.98] disabled:opacity-60"
              >
                {!location ? "Finding your location…" : alert.kind === "sending" ? "Sending alert…" : `Send SOS to ${contacts.length === 1 ? contacts[0].name : `all ${contacts.length} contacts`}`}
              </button>
            )}
            {alert.kind === "done" && (
              <p role="status" className="mt-3 rounded-xl bg-white/15 p-3 text-sm font-semibold">
                {alert.sent > 0
                  ? `Alert delivered automatically to ${alert.sent} ${alert.sent === 1 ? "contact" : "contacts"}. Also tap WhatsApp below so they see it fast.`
                  : "Now tap WhatsApp for each person below. Your message is already written; just press Send."}
              </p>
            )}
            {facts && (
              <div className="mt-4 flex flex-col gap-2">
                {contacts.map((c) => (
                  <a
                    key={c.phone}
                    href={whatsappLink(c.phone, alertMessage({ ...facts, to: c.name }))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-12 items-center justify-between rounded-xl bg-[#1fa855] px-4 font-semibold text-white"
                  >
                    <span>WhatsApp {c.name}</span>
                    <span aria-hidden="true">→</span>
                  </a>
                ))}
                <div className="grid grid-cols-2 gap-2">
                  {contacts.length > 0 && (
                    <a href={smsLink(contacts.map((c) => c.phone), groupMessage)} className="flex min-h-12 items-center justify-center rounded-xl border-2 border-white/60 px-3 text-center font-semibold">
                      SMS all (no internet needed)
                    </a>
                  )}
                  <ShareButton text={groupMessage} />
                </div>
              </div>
            )}
            {trackId && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-black/20 px-4 py-3 text-sm">
                <span>
                  <span className="mr-2 inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-white align-middle" />
                  Sharing live location. Keep this screen open.
                </span>
                <button type="button" onClick={stopLive} className="min-h-10 rounded-lg border border-white/60 px-4 font-semibold">
                  Stop sharing
                </button>
              </div>
            )}
          </section>

          <section aria-labelledby="sos-call" className="rounded-2xl border border-sandstone-200 bg-white p-5">
            <h2 id="sos-call" className="font-display text-h4 text-navy-900">
              2. Call for help (if you want)
            </h2>
            <a href={`tel:${service.number}`} className="mt-3 flex min-h-16 items-center justify-center rounded-xl bg-navy-900 text-xl font-bold text-ivory">
              Call {service.name}
            </a>
            <p className="mt-2 text-sm text-ink-soft">Your phone asks you to confirm the call; websites can&rsquo;t dial on their own. Calls work without mobile data.</p>

            <h3 className="mt-5 font-semibold text-navy-900">Can&rsquo;t speak?</h3>
            <a href={smsLink(["112"], groupMessage || `SOS. ${situation.phrase}.`)} className="mt-2 flex min-h-12 items-center justify-center rounded-xl border-2 border-navy-900/25 font-semibold text-navy-900">
              Send a silent text to 112
            </a>
            <p className="mt-2 text-sm text-ink-soft">
              Texting 112 is not answered in every state, so also alert your people above. On most Android phones, pressing the power
              button 3 times quickly (5 on iPhone) starts an emergency call without unlocking.
            </p>
          </section>
        </div>
      )}

      <section aria-labelledby="sos-me" className="rounded-2xl border border-sandstone-200 bg-white p-5">
        <h2 id="sos-me" className="font-display text-h4 text-navy-900">
          Get ready before you need it
        </h2>
        <label className="mt-3 flex flex-col gap-1 text-sm font-medium text-ink">
          Your name (signs your alerts)
          <input
            value={sender}
            onChange={(e) => senderNameStore.set(e.target.value.slice(0, 40))}
            maxLength={40}
            autoComplete="given-name"
            placeholder="e.g. Arslan"
            className="min-h-12 rounded-xl border border-sandstone-300 bg-ivory px-4 font-normal outline-none focus:border-saffron-500"
          />
        </label>
      </section>

      <TrustedContacts contacts={contacts} sender={sender} />

      <InstallAppCard />

      <section aria-labelledby="sos-numbers">
        <h2 id="sos-numbers" className="font-display text-h4 text-navy-900">
          Emergency numbers
        </h2>
        <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {HELPLINES.map((h) => (
            <li key={h.number}>
              <a href={`tel:${h.number}`} className="flex min-h-16 items-center gap-4 rounded-xl border border-sandstone-200 bg-white px-4 py-3 hover:border-red-300">
                <span className="min-w-14 font-display text-2xl text-red-700">{h.number}</span>
                <span className="text-sm leading-tight text-ink">
                  {h.label}
                  <span lang="hi" className="block text-ink-soft">
                    {h.labelHi}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-ink-soft">India-wide numbers, checked {HELPLINES_CHECKED_ON}. 108 and 1090 serve Uttar Pradesh.</p>
      </section>
    </div>
  );
}

function LocationLine({ location, locate }: { location: LastKnownLocation | null; locate: LocateState }) {
  if (locate === "denied" && location) {
    return (
      <p className="mt-2 text-sm text-white/90">
        Using your last saved location ({location.lat.toFixed(5)}, {location.lng.toFixed(5)}) from {timeFormat.format(new Date(location.at))}. Turn on location for live updates.
      </p>
    );
  }
  if (locate === "denied") return <p className="mt-2 text-sm">Location is blocked. Turn it on in your phone settings, or tell the person a nearby landmark.</p>;
  if (locate === "unsupported") return <p className="mt-2 text-sm">This browser can&rsquo;t read your location. Call for help below.</p>;
  if (!location) return <p className="mt-2 text-sm">Finding your location… GPS works even without internet.</p>;
  return (
    <p className="mt-2 text-sm text-white/90">
      {location.lat.toFixed(5)}, {location.lng.toFixed(5)} (±{location.accuracyM} m) at {timeFormat.format(new Date(location.at))}
      {locate === "live" && " · updating live"}
    </p>
  );
}

const subscribeNever = () => () => {};

function ShareButton({ text }: { text: string }) {
  const canShare = useSyncExternalStore(subscribeNever, () => "share" in navigator, () => false);
  if (!canShare) {
    return (
      <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center justify-center rounded-xl border-2 border-white/60 px-3 font-semibold">
        WhatsApp anyone
      </a>
    );
  }
  return (
    <button
      type="button"
      onClick={() => navigator.share({ text }).catch(() => {})}
      className="min-h-12 rounded-xl border-2 border-white/60 px-3 font-semibold"
    >
      Share to any app…
    </button>
  );
}
