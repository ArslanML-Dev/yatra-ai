"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { HELPLINES, HELPLINES_CHECKED_ON, locationMessage } from "../lib/helplines";
import {
  MAX_CONTACTS,
  contactsStore,
  lastLocationStore,
  smsLink,
  type LastKnownLocation,
} from "../lib/emergency-storage";
import { normalizeIndianMobile, sanitizeContactName } from "@/lib/security/input";

const subscribeNever = () => () => {};

type LocateState = "idle" | "locating" | "tracking" | "denied" | "unsupported";

const timeFormat = new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

function toLastKnown(position: GeolocationPosition): LastKnownLocation {
  return {
    lat: position.coords.latitude,
    lng: position.coords.longitude,
    accuracyM: Math.round(position.coords.accuracy),
    at: new Date(position.timestamp).toISOString(),
  };
}

/**
 * The SOS screen. Everything here works with no data connection: numbers
 * are bundled, contacts and the last location live on the device, and
 * calls and SMS go over the phone network. The service worker precaches
 * this page (public/sw.js).
 */
export function EmergencyPanel() {
  const contacts = useSyncExternalStore(contactsStore.subscribe, contactsStore.get, contactsStore.getServer);
  const lastLocation = useSyncExternalStore(lastLocationStore.subscribe, lastLocationStore.get, lastLocationStore.getServer);
  const [locateState, setLocateState] = useState<LocateState>("idle");
  const watchId = useRef<number | null>(null);
  const canShare = useSyncExternalStore(subscribeNever, () => "share" in navigator, () => false);

  useEffect(() => () => {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
  }, []);

  function locateOnce() {
    if (!("geolocation" in navigator)) return setLocateState("unsupported");
    setLocateState("locating");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        lastLocationStore.set(toLastKnown(position));
        setLocateState("idle");
      },
      () => setLocateState("denied"),
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 30_000 },
    );
  }

  function toggleTracking() {
    if (watchId.current !== null) {
      navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
      return setLocateState("idle");
    }
    if (!("geolocation" in navigator)) return setLocateState("unsupported");
    setLocateState("tracking");
    watchId.current = navigator.geolocation.watchPosition(
      (position) => lastLocationStore.set(toLastKnown(position)),
      () => setLocateState("denied"),
      { enableHighAccuracy: true, maximumAge: 10_000 },
    );
  }

  const message = lastLocation ? locationMessage(lastLocation.lat, lastLocation.lng, new Date(lastLocation.at)) : null;

  async function shareNative() {
    if (!message) return;
    try {
      await navigator.share({ text: message });
    } catch {
      // Cancelled by the user; nothing to do.
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="sos-call" className="flex flex-col items-center gap-4 text-center">
        <h2 id="sos-call" className="sr-only">
          Call for help
        </h2>
        <a
          href="tel:112"
          className="flex h-44 w-44 flex-col items-center justify-center rounded-full bg-red-600 text-white shadow-[0_0_0_12px_rgba(220,38,38,0.15),0_20px_40px_-12px_rgba(220,38,38,0.6)] transition-transform active:scale-95"
        >
          <span className="text-5xl font-extrabold tracking-wider">SOS</span>
          <span className="mt-1 text-lg font-semibold">Call 112</span>
        </a>
        <p className="max-w-sm text-sm text-ink-soft">
          112 reaches police, ambulance and fire anywhere in India. Calls work without mobile data.
        </p>
      </section>

      <section aria-labelledby="sos-location" className="rounded-2xl border border-sandstone-200 bg-white p-5">
        <h2 id="sos-location" className="font-display text-h4 text-navy-900">
          Share where you are
        </h2>
        {lastLocation ? (
          <p className="mt-2 text-sm text-ink-soft">
            Last known location: {lastLocation.lat.toFixed(5)}, {lastLocation.lng.toFixed(5)} (±{lastLocation.accuracyM} m),{" "}
            {timeFormat.format(new Date(lastLocation.at))}
            {locateState === "tracking" && <span className="font-semibold text-leaf-600"> · updating live</span>}
          </p>
        ) : (
          <p className="mt-2 text-sm text-ink-soft">Find your location once while you have signal; it stays saved here for offline use.</p>
        )}
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button type="button" onClick={locateOnce} disabled={locateState === "locating"} className="min-h-12 rounded-xl bg-navy-900 px-4 font-semibold text-ivory disabled:opacity-60">
            {locateState === "locating" ? "Finding you…" : lastLocation ? "Update my location" : "Find my location"}
          </button>
          <button type="button" onClick={toggleTracking} aria-pressed={locateState === "tracking"} className="min-h-12 rounded-xl border-2 border-navy-900/20 px-4 font-semibold text-navy-900">
            {locateState === "tracking" ? "Stop live tracking" : "Track me live"}
          </button>
        </div>
        {locateState === "denied" && <p className="mt-2 text-sm text-red-700">Location is off or blocked. Turn it on in settings, or call 112 and tell them a landmark.</p>}
        {locateState === "unsupported" && <p className="mt-2 text-sm text-red-700">This browser can&rsquo;t read your location. Call 112.</p>}

        {message && (
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {contacts.length > 0 && (
              <a href={smsLink(contacts.map((c) => c.phone), `SOS. ${message}`)} className="flex min-h-12 items-center justify-center rounded-xl bg-red-600 px-4 font-semibold text-white">
                SMS all contacts
              </a>
            )}
            <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center justify-center rounded-xl border-2 border-leaf-600/40 px-4 font-semibold text-leaf-600">
              WhatsApp
            </a>
            {canShare && (
              <button type="button" onClick={shareNative} className="min-h-12 rounded-xl border-2 border-sandstone-300 px-4 font-semibold text-navy-900">
                Share…
              </button>
            )}
          </div>
        )}
        <p className="mt-3 text-xs text-ink-soft">
          SMS works without data. Live tracking keeps updating while this screen is open; share again to send the newest pin.
        </p>
      </section>

      <TrustedContacts contacts={contacts} />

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
        <p className="mt-2 text-xs text-ink-soft">India-wide numbers, checked {HELPLINES_CHECKED_ON}.</p>
      </section>
    </div>
  );
}

function TrustedContacts({ contacts }: { contacts: { name: string; phone: string }[] }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);

  function add(event: React.FormEvent) {
    event.preventDefault();
    const cleanName = sanitizeContactName(name);
    const cleanPhone = normalizeIndianMobile(phone);
    if (!cleanName) return setError("Add a name.");
    if (!cleanPhone) return setError("Enter a 10-digit Indian mobile number.");
    if (contacts.some((c) => c.phone === cleanPhone)) return setError("That number is already saved.");
    contactsStore.set([...contacts, { name: cleanName, phone: cleanPhone }]);
    setName("");
    setPhone("");
    setError(null);
  }

  return (
    <section aria-labelledby="sos-contacts" className="rounded-2xl border border-sandstone-200 bg-white p-5">
      <h2 id="sos-contacts" className="font-display text-h4 text-navy-900">
        Trusted contacts
      </h2>
      <p className="mt-1 text-sm text-ink-soft">Parents, siblings or friends. Saved on this phone only.</p>
      {contacts.length > 0 && (
        <ul className="mt-3 flex flex-col divide-y divide-sandstone-200">
          {contacts.map((c) => (
            <li key={c.phone} className="flex items-center justify-between gap-2 py-2">
              <span>
                <span className="font-semibold text-ink">{c.name}</span>
                <span className="ml-2 text-sm text-ink-soft">+91 {c.phone}</span>
              </span>
              <span className="flex gap-1">
                <a href={`tel:+91${c.phone}`} className="flex min-h-11 items-center rounded-full bg-navy-900 px-4 text-sm font-semibold text-ivory">
                  Call
                </a>
                <button
                  type="button"
                  onClick={() => contactsStore.set(contacts.filter((x) => x.phone !== c.phone))}
                  aria-label={`Remove ${c.name}`}
                  className="min-h-11 rounded-full px-3 text-sm text-ink-soft hover:text-red-700"
                >
                  Remove
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {contacts.length < MAX_CONTACTS && (
        <form onSubmit={add} noValidate className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <label className="sr-only" htmlFor="contact-name">Name</label>
          <input id="contact-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="name" placeholder="Name" className="min-h-12 rounded-xl border border-sandstone-300 bg-ivory px-4 text-ink outline-none focus:border-saffron-500" />
          <label className="sr-only" htmlFor="contact-phone">Mobile number</label>
          <input id="contact-phone" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" maxLength={16} autoComplete="tel" placeholder="Mobile number" className="min-h-12 rounded-xl border border-sandstone-300 bg-ivory px-4 text-ink outline-none focus:border-saffron-500" />
          <button type="submit" className="min-h-12 rounded-xl bg-saffron-600 px-5 font-semibold text-white">
            Add
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </section>
  );
}
