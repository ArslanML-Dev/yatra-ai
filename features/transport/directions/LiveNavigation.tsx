"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import type { Coordinates } from "@/types/place";
import type { TravelMode } from "@/features/transport/lib/osrm";
import type { Route } from "./route";
import { ARRIVED_M, OFF_ROUTE_M, REMIND_M, bearing, distanceIn, metres, phraseIn, spokenIn, stepIn, turnArrow } from "./navigation";
import { angleBetween, buildTrack, locate, nextStep, pointAt, routeBearing, type Position, type Track } from "./track";
import { askForCompass, watchCompass } from "./compass";
import { stepPhrases } from "./nav-phrases";
import { navText } from "./nav-text";
import { fmtMin } from "./RouteChoices";
import { loadPhrases, speakPhrases } from "@/features/audio-guide/lib/recorded";
import { primeSpeech, stopSpeaking } from "@/features/audio-guide/lib/speak-text";
import { speakLocalized } from "@/features/audio-guide/lib/speak-localized";
import { LANGUAGES, languageFor } from "@/lib/i18n/languages";
import { useVoiceLanguage, voiceLanguage } from "@/lib/i18n/voice-language";
import { Icon } from "@/components/ui/Icon";

export interface NavFix {
  coordinates: Coordinates;
  /** Which way you're travelling: the map turns to this. */
  heading: number | null;
  /** Which way the phone points, on foot: the arrow turns to this. */
  facing: number | null;
}

/** Where the traveller is, matched to one particular route. */
interface Match {
  track: Track;
  raw: Coordinates;
  pos: Position;
}

const REROUTE_GAP_MS = 15_000;
/** Nowhere near the route: ask again sooner, and stop reading out its turns. */
const FAR_OFF_M = 400;
const FAR_REROUTE_GAP_MS = 4000;
/** A fix rougher than this can't tell that you have arrived. */
const ARRIVE_FIX_M = 100;
/** After losing the location service, listen again this soon. */
const GPS_RETRY_MS = 3000;
const GPS_QUIET_MS = 45_000;
/** A preview of a longer route than this skips ahead too fast to read out turns. */
const PREVIEW_TALK_M = 30_000;
const PREVIEW_TICK_MS = 700;
/** Within this distance of the route, the arrow is drawn on the road itself. */
const SNAP_M = 35;
/** Movement shorter than this is GPS noise, too small to read a direction from. */
const MOVE_M = 5;
/** A fix less certain than this must be well clear of the route before a new one is planned. */
const GOOD_FIX_M = 50;
/** So little route left that you're there, even if the pin is inside the compound. */
const ROUTE_LEFT_M = 20;

/** Speaks one instruction. Indian languages are recordings that come with the app, so they need
 * no speech service; the device's voice covers for them and reads the other languages. */
function say(phrases: string[], english: string, local: string, on: boolean, lang: string) {
  if (!on) return;
  void speakPhrases(phrases, lang).then((spoken) => {
    if (!spoken) void speakLocalized(english, lang, local, { quick: true });
  });
}

/**
 * Turn-by-turn navigation on Yatra's own map. Follows live GPS, moves the
 * arrow, shows the next turn with its distance, speaks it, and re-plans
 * the route if you go off it. "Preview" drives the route on screen, for
 * trying it before you leave (or demoing it indoors).
 */
export function LiveNavigation({
  route,
  by,
  destination,
  onFix,
  onReroute,
}: {
  route: Route;
  by: TravelMode;
  destination: Coordinates;
  onFix: (fix: NavFix | null) => void;
  onReroute: (from: Coordinates, heading: number | null) => void;
}) {
  const track = useMemo(() => buildTrack(route), [route]);
  const [mode, setMode] = useState<"off" | "live" | "preview">("off");
  const [match, setMatch] = useState<Match | null>(null);
  const [turnBack, setTurnBack] = useState(false);
  const [voice, setVoice] = useState(true);
  const lang = useVoiceLanguage();
  const [arrived, setArrived] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const latest = useRef<{ match: Match | null; fix: NavFix | null }>({ match: null, fix: null });
  /** Where the current direction of movement is measured from. */
  const anchor = useRef<Coordinates | null>(null);
  const course = useRef<number | null>(null);
  const offCount = useRef(0);
  const wrongWay = useRef(0);
  const lastReroute = useRef(0);
  /** The last turn spoken and how far away it was then. */
  const spoken = useRef<{ track: Track; step: number; at: number } | null>(null);

  function publish(fix: NavFix) {
    latest.current.fix = fix;
    onFix(fix);
  }

  function countWrongWay(direction: number, pos: Position) {
    wrongWay.current = pos.offM <= SNAP_M && angleBetween(direction, routeBearing(track, pos.along)) > 120 ? wrongWay.current + 1 : 0;
  }

  const sayPhrase = useEffectEvent((id: string) => say([id], phraseIn(id, "en-IN"), phraseIn(id, lang), voice, lang));

  /** One new position: match it to the route, then update the arrow, arrival and off-route checks. */
  const handle = useEffectEvent((p: Coordinates, gpsHeading: number | null, accuracy: number, live: boolean) => {
    const prev = latest.current.match;
    const pos = locate(track, p, prev?.track === track ? prev.pos.along : null);

    // Direction of movement, from GPS when it knows, else from the ground covered since the anchor.
    if (!anchor.current) anchor.current = p;
    else if (metres(anchor.current, p) >= MOVE_M) {
      course.current = bearing(anchor.current, p);
      anchor.current = p;
      if (live && gpsHeading === null) countWrongWay(course.current, pos);
    }
    if (gpsHeading !== null) {
      course.current = gpsHeading;
      countWrongWay(gpsHeading, pos);
    }

    const onRoute = pos.offM <= SNAP_M;
    const backwards = onRoute && wrongWay.current >= 2;
    // On the route the road's own direction is steadier than any GPS course.
    const heading = onRoute && !backwards ? routeBearing(track, pos.along) : (course.current ?? routeBearing(track, pos.along));
    const next: Match = { track, raw: p, pos };
    latest.current.match = next;
    setMatch(next);
    setTurnBack(backwards);
    publish({ coordinates: onRoute ? pos.point : p, heading, facing: latest.current.fix?.facing ?? null });

    if (live && accuracy > ARRIVE_FIX_M) {
      // Too rough to say you're there.
    } else if (metres(p, destination) <= ARRIVED_M || (onRoute && track.total - pos.along <= ROUTE_LEFT_M)) setArrived(true);
    if (!live) return;

    // A rough fix still counts when the route lies well outside its margin of error.
    const good = accuracy <= GOOD_FIX_M;
    offCount.current = pos.offM > OFF_ROUTE_M[by] + accuracy * (good ? 0.5 : 1.5) ? offCount.current + 1 : 0;
    // Navigation may start away from the route's first point: then plan from here at once.
    const lost = offCount.current >= 2 || (offCount.current === 1 && !prev);
    const drivingAway = good && by === "drive" && wrongWay.current >= 4;
    const now = Date.now();
    if ((lost || drivingAway) && now - lastReroute.current > (pos.offM > FAR_OFF_M ? FAR_REROUTE_GAP_MS : REROUTE_GAP_MS)) {
      if (prev) sayPhrase("reroute");
      lastReroute.current = now;
      offCount.current = 0;
      wrongWay.current = 0;
      onReroute(p, course.current);
    }
  });

  const turnTo = useEffectEvent((facing: number) => {
    const fix = latest.current.fix;
    if (fix && (fix.facing === null || angleBetween(fix.facing, facing) > 3)) publish({ ...fix, facing });
  });

  // Live GPS.
  useEffect(() => {
    if (mode !== "live") return;
    if (!("geolocation" in navigator)) {
      queueMicrotask(() => setGpsError("This device can't share its location."));
      return;
    }
    let id = 0;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let exact = true;
    let lastFix = 0;
    let heard = false;
    let ended = false;
    const onPosition = (pos: GeolocationPosition) => {
      if (ended) return;
      lastFix = Date.now();
      setGpsError(pos.coords.accuracy > ARRIVE_FIX_M ? `Weak signal: your position is only known to about ${Math.round(pos.coords.accuracy / 50) * 50} m. It gets better outdoors with location (GPS) on.` : null);
      const h = pos.coords.heading;
      handle({ lat: pos.coords.latitude, lng: pos.coords.longitude }, h !== null && !Number.isNaN(h) && (pos.coords.speed ?? 0) > 1.5 ? h : null, pos.coords.accuracy, true);
    };
    const listen = () => {
      id = navigator.geolocation.watchPosition(
        (pos) => {
          heard = true;
          onPosition(pos);
        },
        (err) => {
          if (err.code === err.PERMISSION_DENIED) return setGpsError("Location is blocked. Allow it in your browser settings to navigate.");
          // Standing still, some devices send nothing new for a while; that isn't a lost signal.
          if (Date.now() - lastFix > GPS_QUIET_MS) setGpsError("Waiting for a GPS signal. Check that location is turned on.");
          if (heard && err.code === err.TIMEOUT) return;
          // Some browsers stop after an error, and a laptop has no GPS: listen again, trying both kinds of position.
          navigator.geolocation.clearWatch(id);
          if (!heard) exact = !exact;
          clearTimeout(retry);
          retry = setTimeout(listen, GPS_RETRY_MS);
        },
        { enableHighAccuracy: exact, maximumAge: 1000, timeout: 15000 },
      );
    };
    listen();
    // The network's rough position arrives first, so navigation starts before GPS has locked on.
    navigator.geolocation.getCurrentPosition((pos) => !lastFix && onPosition(pos), () => {}, { enableHighAccuracy: false, maximumAge: 60_000, timeout: 10_000 });
    // Keep the screen awake while navigating, where the browser allows it. The browser lets go
    // whenever the page is hidden, so ask again on return.
    let lock: { release: () => Promise<void> } | null = null;
    const wl = (navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } }).wakeLock;
    const stayAwake = () => {
      if (document.visibilityState !== "visible") return;
      wl?.request("screen")
        .then((l) => {
          if (ended) void l.release().catch(() => {});
          else lock = l;
        })
        .catch(() => {});
    };
    stayAwake();
    document.addEventListener("visibilitychange", stayAwake);
    return () => {
      ended = true;
      clearTimeout(retry);
      document.removeEventListener("visibilitychange", stayAwake);
      navigator.geolocation.clearWatch(id);
      void lock?.release().catch(() => {});
    };
  }, [mode]);

  // On foot, GPS can't tell which way you're turned; the phone's compass can.
  useEffect(() => {
    if (mode !== "live" || by !== "walk") return;
    return watchCompass(turnTo);
  }, [mode, by]);

  // Preview: travel along the route on screen, in under about three minutes.
  useEffect(() => {
    if (mode !== "preview") return;
    const stride = Math.max(by === "walk" ? 10 : 25, track.total / 200);
    let along = 0;
    const timer = setInterval(() => {
      handle(pointAt(track, along), null, 0, false);
      if (along >= track.total) clearInterval(timer);
      along += stride;
    }, PREVIEW_TICK_MS);
    return () => clearInterval(timer);
  }, [mode, by, track]);

  // After a re-plan the last position is matched to the new route straight away.
  const pos = match && (match.track === track ? match.pos : locate(track, match.raw, null));
  const stepIdx = pos ? nextStep(track, pos.along) : 1;
  const step = route.steps[stepIdx];
  /** Started far from this route: its turns mean nothing until the new one arrives. */
  const farOff = mode === "live" && pos !== null && pos.offM > FAR_OFF_M;
  const toTurnM = pos ? Math.max(0, track.stepAt[stepIdx] - pos.along) : null;
  const left = pos ? 1 - pos.along / Math.max(track.total, 1) : 1;
  const remainingKm = route.km * left;
  const remainingMin = Math.max(1, Math.round(route.minutes * left));

  const speak = useEffectEvent((phrases: string[], english: string, local: string) => say(phrases, english, local, voice, lang));

  // Speak each turn when it comes up, then again as a reminder just before it.
  useEffect(() => {
    if (mode === "off" || arrived || farOff || !step || toTurnM === null) return;
    const before = spoken.current?.track === track && spoken.current.step === stepIdx ? spoken.current : null;
    const reminder = before && REMIND_M[by].find((m) => toTurnM <= m && before.at > m * 1.8);
    if (before && !reminder) return;
    if (mode === "preview" && track.total > PREVIEW_TALK_M && spoken.current) return;
    spoken.current = { track, step: stepIdx, at: toTurnM };
    const now = reminder === REMIND_M[by][0];
    speak(stepPhrases(step, toTurnM, now), spokenIn(step, toTurnM, "en-IN", now), spokenIn(step, toTurnM, lang, now));
  }, [mode, by, track, stepIdx, arrived, step, toTurnM, lang, farOff]);

  useEffect(() => {
    if (arrived) sayPhrase("arrived");
  }, [arrived]);
  useEffect(() => {
    if (turnBack) sayPhrase("turn back");
  }, [turnBack]);
  // The recordings are fetched before setting off, so turns are spoken without a signal too.
  useEffect(() => {
    void loadPhrases(lang);
  }, [lang]);

  function start(next: "live" | "preview") {
    setArrived(false);
    setTurnBack(false);
    setMatch(null);
    latest.current = { match: null, fix: null };
    spoken.current = null;
    anchor.current = null;
    course.current = null;
    offCount.current = 0;
    wrongWay.current = 0;
    lastReroute.current = 0;
    setMode(next);
    if (next === "live" && by === "walk") askForCompass();
    // Unlock speech inside the tap (Safari/iOS).
    if (voice) primeSpeech();
  }

  function stop() {
    setMode("off");
    setMatch(null);
    onFix(null);
    stopSpeaking();
  }

  if (route.steps.length < 2) return null;

  if (mode === "off") {
    return (
      <div className="flex flex-col gap-2">
        <div className="flex flex-col gap-2 sm:flex-row">
          <button type="button" onClick={() => start("live")} className="min-h-12 flex-1 rounded-xl bg-saffron-500 px-5 text-base font-bold text-board-ink hover:bg-saffron-400">
            <Icon name="compass" /> Start live navigation
          </button>
          <button type="button" onClick={() => start("preview")} className="min-h-12 rounded-xl border border-navy-900/20 px-5 font-semibold text-navy-900 hover:bg-sandstone-100">
            Preview the route
          </button>
        </div>
        {navText(lang)?.reviewed === false && (
          <p className="text-sm text-ink-soft">
            {languageFor(lang).name} directions are new and no native speaker has checked them yet. Follow the arrow and the road signs too.
          </p>
        )}
      </div>
    );
  }

  const arrow = turnArrow(step);
  const line = step && stepIn(step, lang);
  return (
    <div className="sticky top-20 z-20 flex flex-col gap-3 rounded-2xl bg-navy-900 p-4 text-ivory shadow-lift" aria-live="polite">
      {arrived ? (
        <p className="flex items-center gap-3 font-display text-2xl">
          <Icon name="flag" className="h-9 w-9" /> <span lang={lang} dir="auto">{phraseIn("arrived", lang)}</span>
        </p>
      ) : (
        <div className="flex items-center gap-4">
          <Icon name={arrow.icon} rotate={arrow.rotate} className="h-12 w-12" />
          <div className="min-w-0">
            <p className="font-display text-2xl leading-tight" lang={lang} dir="auto">{farOff ? phraseIn("reroute", lang) : toTurnM !== null ? distanceIn(toTurnM, lang) : "Finding you…"}</p>
            {farOff ? (
              <p className="text-ivory/90">Planning again from where you are now</p>
            ) : (
              <p className="text-ivory/90" lang={lang} dir="auto">
                {line?.text}
                {line?.road && <span className="block text-sm" lang="en" dir="ltr">{line.road}</span>}
              </p>
            )}
          </div>
        </div>
      )}
      {turnBack && !arrived && <p className="font-semibold text-saffron-300" lang={lang} dir="auto">{phraseIn("turn back", lang)}</p>}
      {gpsError && mode === "live" && <p className="text-sm text-saffron-300">{gpsError}</p>}
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="mr-auto text-ivory/80">
          {mode === "preview" ? "Preview · " : ""}
          {remainingKm < 10 ? remainingKm.toFixed(1) : Math.round(remainingKm)} km · about {fmtMin(remainingMin)} left
        </span>
        <select
          value={lang}
          onChange={(e) => {
            voiceLanguage.set(e.target.value);
            spoken.current = null; // say the next turn again in the new language
          }}
          aria-label="Language for directions"
          translate="no"
          className="min-h-11 max-w-32 rounded-lg bg-white/10 px-2 font-semibold hover:bg-white/20"
        >
          {LANGUAGES.map((l) => (
            <option key={l.code} value={l.code} lang={l.code} className="bg-white text-black">
              {l.native}
            </option>
          ))}
        </select>
        <button type="button" onClick={() => setVoice((v) => !v)} aria-pressed={voice} className="min-h-10 rounded-lg bg-white/10 px-3 font-semibold hover:bg-white/20">
          <Icon name={voice ? "sound" : "mute"} /> {voice ? "Voice on" : "Voice off"}
        </button>
        <button type="button" onClick={stop} className="min-h-10 rounded-lg bg-white px-4 font-bold text-navy-900">
          End
        </button>
      </div>
    </div>
  );
}
