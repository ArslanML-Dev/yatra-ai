"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Coordinates } from "@/types/place";
import type { Route } from "./route";
import { ARRIVED_M, OFF_ROUTE_M, bearing, distanceToLineM, inDistance, metres, nextStepIndex, samplePath, spokenStep, stepTextHi, turnArrow, type NavVoiceLang } from "./navigation";
import { primeSpeech, speakText, stopSpeaking } from "@/features/audio-guide/lib/speak-text";
import { speakLocalized } from "@/features/audio-guide/lib/speak-localized";
import { useVoiceLanguage, voiceLanguage } from "@/lib/i18n/voice-language";

export type NavFix = { coordinates: Coordinates; heading: number | null };

const REROUTE_GAP_MS = 15_000;
const PREVIEW_STEP_M = 25;
const PREVIEW_TICK_MS = 700;

/** Speaks one short instruction in the header's voice language. Hindi is built in;
 * other languages are translated by Gemini. The browser's voice goes first, then
 * Yatra's AI narrator, then English with a note. */
function say(english: string, hindi: string, on: boolean, lang: string) {
  if (!on) return;
  if (lang.startsWith("en")) void speakText(english, "en-IN");
  else void speakLocalized(english, lang, lang === "hi-IN" ? hindi : null);
}

/**
 * Turn-by-turn navigation on Yatra's own map. Follows live GPS, moves the
 * arrow, shows the next turn with its distance, speaks it, and re-plans
 * the route if you go off it. "Preview" drives the route on screen, for
 * trying it before you leave (or demoing it indoors).
 */
export function LiveNavigation({
  route,
  destination,
  onFix,
  onReroute,
}: {
  route: Route;
  destination: Coordinates;
  onFix: (fix: NavFix | null) => void;
  onReroute: (from: Coordinates) => void;
}) {
  const [mode, setMode] = useState<"off" | "live" | "preview">("off");
  const [fix, setFix] = useState<NavFix | null>(null);
  const [stepIdx, setStepIdx] = useState(1);
  const [voice, setVoice] = useState(true);
  const lang = useVoiceLanguage();
  // Hindi turn text is built in; other languages are spoken from the English.
  const voiceLang: NavVoiceLang = lang === "hi-IN" ? "hi" : "en";
  const [arrived, setArrived] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const last = useRef<Coordinates | null>(null);
  const offCount = useRef(0);
  const lastReroute = useRef(0);
  const spoken = useRef(-1);
  const lastHeading = useRef<number | null>(null);

  /** One new position: update arrow, step, arrival and off-route checks. */
  const handle = useEffectEvent((p: Coordinates, gpsHeading: number | null, live: boolean) => {
    const prev = last.current;
    const moved = prev ? metres(prev, p) : 0;
    // Keep the last known heading while standing still, so the arrow doesn't snap back to north.
    const heading = gpsHeading ?? (prev && moved > 4 ? bearing(prev, p) : lastHeading.current);
    lastHeading.current = heading;
    if (!prev || moved > 2) last.current = p;
    const next: NavFix = { coordinates: p, heading };
    setFix(next);
    onFix(next);
    setStepIdx((cur) => nextStepIndex(p, route.steps, cur));
    if (metres(p, destination) <= ARRIVED_M) setArrived(true);
    if (!live || route.estimated) return;
    offCount.current = distanceToLineM(p, route.line) > OFF_ROUTE_M ? offCount.current + 1 : 0;
    const now = Date.now();
    if (offCount.current >= 2 && now - lastReroute.current > REROUTE_GAP_MS) {
      lastReroute.current = now;
      offCount.current = 0;
      onReroute(p);
    }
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
        handle({ lat: pos.coords.latitude, lng: pos.coords.longitude }, h !== null && !Number.isNaN(h) && (pos.coords.speed ?? 0) > 0.5 ? h : null, true);
      },
      (err) => setGpsError(err.code === err.PERMISSION_DENIED ? "Location is blocked. Allow it in your browser settings to navigate." : "Waiting for a GPS signal…"),
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 15000 },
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

  // Preview: drive along the route on screen.
  useEffect(() => {
    if (mode !== "preview") return;
    const path = samplePath(route.line, PREVIEW_STEP_M);
    let i = 0;
    const timer = setInterval(() => {
      if (i >= path.length) {
        clearInterval(timer);
        return;
      }
      handle(path[i++], null, false);
    }, PREVIEW_TICK_MS);
    return () => clearInterval(timer);
    // The preview runs over the route it started with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const step = route.steps[stepIdx];
  const toTurnM = fix && step?.at ? metres(fix.coordinates, { lat: step.at[1], lng: step.at[0] }) : null;
  const remainingKm = toTurnM !== null ? toTurnM / 1000 + route.steps.slice(stepIdx).reduce((s, x) => s + x.km, 0) : route.km;
  const remainingMin = Math.max(1, Math.round((remainingKm / Math.max(route.km, 0.1)) * route.minutes));

  // Speak each new turn once, and the arrival.
  useEffect(() => {
    if (mode === "off" || !step) return;
    if (arrived) {
      if (spoken.current !== -2) say("You have arrived.", "आप पहुँच गए हैं।", voice, lang);
      spoken.current = -2;
      return;
    }
    if (spoken.current === stepIdx || toTurnM === null) return;
    spoken.current = stepIdx;
    say(spokenStep(step, toTurnM, "en"), spokenStep(step, toTurnM, "hi"), voice, lang);
  }, [mode, stepIdx, arrived, step, toTurnM, voice, lang]);

  function start(next: "live" | "preview") {
    setArrived(false);
    setStepIdx(1);
    spoken.current = -1;
    last.current = null;
    lastHeading.current = null;
    setFix(null);
    setMode(next);
    // Unlock speech inside the tap (Safari/iOS).
    if (voice) primeSpeech();
  }

  function stop() {
    setMode("off");
    setFix(null);
    onFix(null);
    stopSpeaking();
  }

  if (route.steps.length < 2) return null;

  if (mode === "off") {
    return (
      <div className="flex flex-col gap-2 sm:flex-row">
        <button type="button" onClick={() => start("live")} className="min-h-12 flex-1 rounded-xl bg-saffron-600 px-5 text-base font-bold text-white hover:bg-saffron-700">
          ▶ Start live navigation
        </button>
        <button type="button" onClick={() => start("preview")} className="min-h-12 rounded-xl border border-navy-900/20 px-5 font-semibold text-navy-900 hover:bg-sandstone-100">
          Preview the route
        </button>
      </div>
    );
  }

  return (
    <div className="sticky top-20 z-20 flex flex-col gap-3 rounded-2xl bg-navy-900 p-4 text-ivory shadow-lift" aria-live="polite">
      {arrived ? (
        <p className="flex items-center gap-3 font-display text-2xl">
          <span aria-hidden="true" className="text-4xl">🏁</span> You have arrived
        </p>
      ) : (
        <div className="flex items-center gap-4">
          <span aria-hidden="true" className="text-5xl leading-none">{turnArrow(step)}</span>
          <div className="min-w-0">
            <p className="font-display text-2xl leading-tight">{toTurnM !== null ? inDistance(toTurnM) : "Finding you…"}</p>
            <p className="text-ivory/90" lang={voiceLang === "hi" ? "hi" : undefined}>{step ? (voiceLang === "hi" ? stepTextHi(step) : step.text) : null}</p>
          </div>
        </div>
      )}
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
            spoken.current = -1; // say the next turn again in the new language
          }}
          aria-label={lang.startsWith("en") ? "Switch voice to Hindi" : "Switch voice to English"}
          className="min-h-10 rounded-full bg-white/10 px-3 font-semibold hover:bg-white/20"
        >
          {lang.startsWith("en") ? "EN" : voiceLang === "hi" ? "हिं" : lang.split("-")[0].toUpperCase()}
        </button>
        <button type="button" onClick={() => setVoice((v) => !v)} aria-pressed={voice} className="min-h-10 rounded-full bg-white/10 px-3 font-semibold hover:bg-white/20">
          {voice ? "🔊 Voice on" : "🔇 Voice off"}
        </button>
        <button type="button" onClick={stop} className="min-h-10 rounded-full bg-white px-4 font-bold text-navy-900">
          End
        </button>
      </div>
    </div>
  );
}
