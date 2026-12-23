"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import type { Coordinates } from "@/types/place";
import type { TravelMode } from "@/features/transport/lib/osrm";
import type { Route } from "./route";
import { ARRIVED_M, OFF_ROUTE_M, REMIND_M, bearing, inDistance, metres, spokenStep, stepTextHi, turnArrow, type NavVoiceLang } from "./navigation";
import { angleBetween, buildTrack, locate, nextStep, pointAt, routeBearing, type Position, type Track } from "./track";
import { askForCompass, watchCompass } from "./compass";
import { primeSpeech, speakText, stopSpeaking } from "@/features/audio-guide/lib/speak-text";
import { speakLocalized } from "@/features/audio-guide/lib/speak-localized";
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
const PREVIEW_TICK_MS = 700;
/** Within this distance of the route, the arrow is drawn on the road itself. */
const SNAP_M = 35;
/** Movement shorter than this is GPS noise, too small to read a direction from. */
const MOVE_M = 5;
/** A fix less certain than this never triggers a new route. */
const GOOD_FIX_M = 50;
/** So little route left that you're there, even if the pin is inside the compound. */
const ROUTE_LEFT_M = 20;

/** Speaks one short instruction in the header's voice language. Hindi is built in;
 * other languages are translated by Gemini. The device's voice goes first, because
 * a turn can't wait for a download, then Yatra's narrator, then English with a note. */
function say(english: string, hindi: string, on: boolean, lang: string) {
  if (!on) return;
  if (lang.startsWith("en")) void speakText(english, "en-IN", { quick: true });
  else void speakLocalized(english, lang, lang === "hi-IN" ? hindi : null, { quick: true });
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
  // Hindi turn text is built in; other languages are spoken from the English.
  const voiceLang: NavVoiceLang = lang === "hi-IN" ? "hi" : "en";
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

    if (metres(p, destination) <= ARRIVED_M || (onRoute && track.total - pos.along <= ROUTE_LEFT_M)) setArrived(true);
    if (!live || accuracy > GOOD_FIX_M) return;

    offCount.current = pos.offM > OFF_ROUTE_M[by] + accuracy / 2 ? offCount.current + 1 : 0;
    // Navigation may start away from the route's first point: then plan from here at once.
    const lost = offCount.current >= 2 || (offCount.current === 1 && !prev);
    const drivingAway = by === "drive" && wrongWay.current >= 4;
    const now = Date.now();
    if ((lost || drivingAway) && now - lastReroute.current > REROUTE_GAP_MS) {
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
    const id = navigator.geolocation.watchPosition(
      (pos) => {
        setGpsError(null);
        const h = pos.coords.heading;
        handle({ lat: pos.coords.latitude, lng: pos.coords.longitude }, h !== null && !Number.isNaN(h) && (pos.coords.speed ?? 0) > 1.5 ? h : null, pos.coords.accuracy, true);
      },
      (err) => setGpsError(err.code === err.PERMISSION_DENIED ? "Location is blocked. Allow it in your browser settings to navigate." : "Waiting for a GPS signal…"),
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 15000 },
    );
    // Keep the screen awake while navigating, where the browser allows it.
    let lock: { release: () => Promise<void> } | null = null;
    const wl = (navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } }).wakeLock;
    wl?.request("screen").then((l) => (lock = l)).catch(() => {});
    return () => {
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
    const stride = Math.min(60, Math.max(by === "walk" ? 10 : 25, track.total / 200));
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
  const toTurnM = pos ? Math.max(0, track.stepAt[stepIdx] - pos.along) : null;
  const left = pos ? 1 - pos.along / Math.max(track.total, 1) : 1;
  const remainingKm = route.km * left;
  const remainingMin = Math.max(1, Math.round(route.minutes * left));

  const speak = useEffectEvent((english: string, hindi: string) => say(english, hindi, voice, lang));

  // Speak each turn when it comes up, then again as a reminder just before it.
  useEffect(() => {
    if (mode === "off" || arrived || !step || toTurnM === null) return;
    const before = spoken.current?.track === track && spoken.current.step === stepIdx ? spoken.current : null;
    const reminder = before && REMIND_M[by].find((m) => toTurnM <= m && before.at > m * 1.8);
    if (before && !reminder) return;
    spoken.current = { track, step: stepIdx, at: toTurnM };
    const now = reminder === REMIND_M[by][0];
    speak(spokenStep(step, toTurnM, "en", now), spokenStep(step, toTurnM, "hi", now));
  }, [mode, by, track, stepIdx, arrived, step, toTurnM, lang]);

  useEffect(() => {
    if (arrived) speak("You have arrived.", "आप पहुँच गए हैं।");
  }, [arrived]);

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
      <div className="flex flex-col gap-2 sm:flex-row">
        <button type="button" onClick={() => start("live")} className="min-h-12 flex-1 rounded-xl bg-saffron-600 px-5 text-base font-bold text-white hover:bg-saffron-700">
          <Icon name="compass" /> Start live navigation
        </button>
        <button type="button" onClick={() => start("preview")} className="min-h-12 rounded-xl border border-navy-900/20 px-5 font-semibold text-navy-900 hover:bg-sandstone-100">
          Preview the route
        </button>
      </div>
    );
  }

  const arrow = turnArrow(step);
  return (
    <div className="sticky top-20 z-20 flex flex-col gap-3 rounded-2xl bg-navy-900 p-4 text-ivory shadow-lift" aria-live="polite">
      {arrived ? (
        <p className="flex items-center gap-3 font-display text-2xl">
          <Icon name="flag" className="h-9 w-9" /> You have arrived
        </p>
      ) : (
        <div className="flex items-center gap-4">
          <Icon name={arrow.icon} rotate={arrow.rotate} className="h-12 w-12" />
          <div className="min-w-0">
            <p className="font-display text-2xl leading-tight">{toTurnM !== null ? inDistance(toTurnM) : "Finding you…"}</p>
            <p className="text-ivory/90" lang={voiceLang === "hi" ? "hi" : undefined}>{step ? (voiceLang === "hi" ? stepTextHi(step) : step.text) : null}</p>
          </div>
        </div>
      )}
      {turnBack && !arrived && <p className="font-semibold text-saffron-300">You&rsquo;re going the wrong way. Turn around when it&rsquo;s safe.</p>}
      {gpsError && mode === "live" && <p className="text-sm text-saffron-300">{gpsError}</p>}
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="mr-auto text-ivory/80">
          {mode === "preview" ? "Preview · " : ""}
          {remainingKm < 10 ? remainingKm.toFixed(1) : Math.round(remainingKm)} km · about {remainingMin} min left
        </span>
        <button
          type="button"
          onClick={() => {
            voiceLanguage.set(lang.startsWith("en") ? "hi-IN" : "en-IN");
            spoken.current = null; // say the next turn again in the new language
          }}
          aria-label={lang.startsWith("en") ? "Switch voice to Hindi" : "Switch voice to English"}
          className="min-h-10 rounded-full bg-white/10 px-3 font-semibold hover:bg-white/20"
        >
          {lang.startsWith("en") ? "EN" : voiceLang === "hi" ? "हिं" : lang.split("-")[0].toUpperCase()}
        </button>
        <button type="button" onClick={() => setVoice((v) => !v)} aria-pressed={voice} className="min-h-10 rounded-full bg-white/10 px-3 font-semibold hover:bg-white/20">
          <Icon name={voice ? "sound" : "mute"} /> {voice ? "Voice on" : "Voice off"}
        </button>
        <button type="button" onClick={stop} className="min-h-10 rounded-full bg-white px-4 font-bold text-navy-900">
          End
        </button>
      </div>
    </div>
  );
}
