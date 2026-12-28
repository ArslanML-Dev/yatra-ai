"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import type { Coordinates } from "@/types/place";
import type { TravelMode } from "@/features/transport/lib/osrm";
import type { Route } from "./route";
import { ARRIVED_M, OFF_ROUTE_M, bearing, calmDistance, distanceIn, metres, phraseIn, spokenIn, stepIn } from "./navigation";
import { nowM, previewSpeed, promptDue, voiceQueue } from "./nav-voice";
import { angleBetween, buildTrack, locate, nextStep, pointAt, routeBearing, slice, type Position, type Track } from "./track";
import { TurnList } from "./TurnList";
import { TurnSign } from "./TurnSign";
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
  /** How close the map looks: closer near a turn, wider on a long stretch. */
  zoom?: number;
  /** The road through the next turn, for the arrow drawn on the map. */
  turnLine?: [number, number][];
  /** The part of the route already behind you. */
  passed?: [number, number][];
  /** Kilometres an hour, when the device measures it. */
  kmh?: number | null;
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
const PREVIEW_TICK_MS = 500;
/** "Next turn" in the preview jumps to this far before it. */
const PREVIEW_LEAD_M = { walk: 45, drive: 170 } as const;
/** The arrow on the map starts and ends this far from the turn. */
const TURN_ARROW_M = { walk: 14, drive: 32 } as const;
/** A turn this soon after the next one is shown along with it. */
const THEN_M = { walk: 60, drive: 250 } as const;
/** Within this distance of the route, the arrow is drawn on the road itself. */
const SNAP_M = 35;
/** Movement shorter than this is GPS noise, too small to read a direction from. */
const MOVE_M = 5;
/** A fix less certain than this must be well clear of the route before a new one is planned. */
const GOOD_FIX_M = 50;
/** So little route left that you're there, even if the pin is inside the compound. */
const ROUTE_LEFT_M = 20;

/** One instruction: the recordings that make it up, and the same line as text. */
interface Line {
  phrases: string[];
  english: string;
  local: string;
  lang: string;
}

/** Speaks one instruction to its end. Indian languages are recordings that come with the app, so they need
 * no speech service; the device's voice covers for them and reads the other languages. */
async function speakLine({ phrases, english, local, lang }: Line) {
  if (!(await speakPhrases(phrases, lang))) await speakLocalized(english, lang, local, { quick: true });
}

/** Closer near a turn; wider on a long straight, to see what is ahead. */
function zoomFor(by: TravelMode, toTurnM: number): number {
  if (by === "walk") return 17.8;
  return toTurnM > 1500 ? 15.4 : toTurnM > 500 ? 16.2 : 17.2;
}

/** The time of day `minutes` from now, kept right while you stand still. */
function useClock(on: boolean, minutes: number): string {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!on) return;
    const tick = () => setNow(Date.now());
    queueMicrotask(tick);
    const timer = setInterval(tick, 15_000);
    return () => clearInterval(timer);
  }, [on]);
  return now ? new Date(now + minutes * 60_000).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }) : "";
}

/**
 * Turn-by-turn navigation on Yatranama's own map. Follows live GPS, moves the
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
  const [listed, setListed] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const latest = useRef<{ match: Match | null; fix: NavFix | null }>({ match: null, fix: null });
  /** Where the current direction of movement is measured from. */
  const anchor = useRef<Coordinates | null>(null);
  const course = useRef<number | null>(null);
  const offCount = useRef(0);
  const wrongWay = useRef(0);
  const lastReroute = useRef(0);
  /** One voice for the whole journey: a new instruction never cuts off the one being said. */
  const [talk] = useState(() => voiceQueue<Line>(speakLine));
  /** What the voice reads when its turn comes. */
  const say = useRef<{ voice: boolean; lang: string; turn: () => Line | null }>({ voice: true, lang, turn: () => null });
  const speed = useRef<number | null>(null);
  const previewAlong = useRef(0);
  /** The last turn spoken and how far away it was then. */
  const spoken = useRef<{ track: Track; step: number; at: number } | null>(null);

  function publish(fix: NavFix) {
    latest.current.fix = fix;
    onFix(fix);
  }

  function countWrongWay(direction: number, pos: Position) {
    wrongWay.current = pos.offM <= SNAP_M && angleBetween(direction, routeBearing(track, pos.along)) > 120 ? wrongWay.current + 1 : 0;
  }

  const sayPhrase = (id: string) =>
    talk.say(() => {
      const { voice, lang } = say.current;
      return voice ? { phrases: [id], english: phraseIn(id, "en-IN"), local: phraseIn(id, lang), lang } : null;
    });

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
    const turnAt = nextStep(track, pos.along);
    const toTurn = track.stepAt[turnAt] - pos.along;
    publish({
      coordinates: onRoute ? pos.point : p,
      heading,
      facing: latest.current.fix?.facing ?? null,
      zoom: zoomFor(by, toTurn),
      turnLine: turnAt < track.stepAt.length - 1 ? slice(track, track.stepAt[turnAt] - TURN_ARROW_M[by], track.doneAt[turnAt] + TURN_ARROW_M[by]) : [],
      // The arrow glides to each new position, so the grey part ends where it set off from.
      passed: slice(track, 0, prev?.track === track ? Math.min(prev.pos.along, pos.along) : pos.along),
      kmh: live && speed.current !== null ? Math.round(speed.current * 3.6) : null,
    });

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
      speed.current = pos.coords.speed;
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

  // Preview: travel along the route on screen, slowing down for each turn so its sign and voice can be followed.
  useEffect(() => {
    if (mode !== "preview") return;
    const timer = setInterval(() => {
      const along = previewAlong.current;
      const turnAt = nextStep(track, along);
      speed.current = previewSpeed(by, track.total, track.stepAt[turnAt] - along, along - track.doneAt[turnAt - 1], talk.busy());
      handle(pointAt(track, along), null, 0, false);
      if (along >= track.total) clearInterval(timer);
      previewAlong.current = along + (speed.current * PREVIEW_TICK_MS) / 1000;
    }, PREVIEW_TICK_MS);
    return () => clearInterval(timer);
  }, [mode, by, track, talk]);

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
  const arriveAt = useClock(mode === "live", remainingMin);

  const quiet = mode === "off" || arrived || farOff || !step || toTurnM === null;
  useEffect(() => {
    say.current = {
      voice,
      lang,
      turn: () => {
        if (quiet || !voice) return null;
        spoken.current = { track, step: stepIdx, at: toTurnM };
        const now = toTurnM <= nowM(by, speed.current) * 1.1;
        return { phrases: stepPhrases(step, toTurnM, now), english: spokenIn(step, toTurnM, "en-IN", now), local: spokenIn(step, toTurnM, lang, now), lang };
      },
    };
  });

  // Speak each turn when it comes up, then again as reminders before it.
  useEffect(() => {
    if (quiet) return;
    const saidAt = spoken.current?.track === track && spoken.current.step === stepIdx ? spoken.current.at : null;
    if (!promptDue(saidAt, toTurnM, by, speed.current)) return;
    spoken.current = { track, step: stepIdx, at: toTurnM };
    talk.say(() => say.current.turn());
  }, [quiet, by, track, stepIdx, toTurnM, lang, talk]);

  const sayNow = useEffectEvent(sayPhrase);
  useEffect(() => {
    if (arrived) sayNow("arrived");
  }, [arrived]);
  useEffect(() => {
    if (turnBack) sayNow("turn back");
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
    speed.current = null;
    previewAlong.current = 0;
    talk.clear();
    setListed(false);
    setMode(next);
    if (next === "live" && by === "walk") askForCompass();
    // Unlock speech inside the tap (Safari/iOS).
    if (voice) primeSpeech();
  }

  function stop() {
    setMode("off");
    setMatch(null);
    onFix(null);
    hush();
  }

  function hush() {
    talk.clear();
    stopSpeaking();
  }

  function toNextTurn() {
    hush();
    const lead = PREVIEW_LEAD_M[by];
    // The turn being looked at has had its moment: go on to the one after it.
    const target = toTurnM !== null && toTurnM <= lead + 5 ? stepIdx + 1 : stepIdx;
    const last = track.stepAt.length - 1;
    previewAlong.current = Math.max(previewAlong.current, target > last ? track.total : track.stepAt[target] - lead, track.doneAt[Math.min(target, last) - 1]);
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
        <details className="rounded-xl border border-sandstone-200 px-4">
          <summary className="min-h-11 cursor-pointer content-center font-semibold text-navy-900">All {route.steps.length - 1} turns</summary>
          <TurnList steps={route.steps} lang={lang} />
        </details>
        {navText(lang)?.reviewed === false && (
          <p className="text-sm text-ink-soft">
            {languageFor(lang).name} directions are new and no native speaker has checked them yet. Follow the arrow and the road signs too.
          </p>
        )}
      </div>
    );
  }

  const line = step && stepIn(step, lang);
  const then = route.steps[stepIdx + 1];
  const showThen = !arrived && !farOff && then && toTurnM !== null && toTurnM < 1000 && track.stepAt[stepIdx + 1] - track.doneAt[stepIdx] <= THEN_M[by];
  const road = route.steps[stepIdx - 1]?.name;
  const button = "flex min-h-11 items-center gap-2 rounded-lg bg-sandstone-100 px-3 font-semibold text-navy-900 hover:bg-sandstone-200";
  return (
    <>
      <div className="z-20 lg:sticky lg:top-20" aria-live="polite">
        {/* Made like the green boards over India's highways. */}
        <div className="rounded-xl bg-[#0a5a3c] p-1 text-[#fff] shadow-lift">
          <div className="flex items-center gap-4 rounded-lg border-2 border-[#fff]/80 px-3 py-2.5">
            {arrived ? (
              <>
                <Icon name="flag" className="h-14 w-14" />
                <p className="text-2xl font-bold" lang={lang} dir="auto">{phraseIn("arrived", lang)}</p>
              </>
            ) : (
              <>
                {farOff || !step ? <Icon name="compass" className="h-14 w-14" /> : <TurnSign step={step} className="h-16 w-16" />}
                <div className="min-w-0">
                  <p className="text-3xl font-bold leading-tight tabular-nums" lang={lang} dir="auto">
                    {farOff ? phraseIn("reroute", lang) : toTurnM === null ? "Finding you…" : toTurnM < 5 ? phraseIn("now", lang).replace(/[,،]$/, "") : distanceIn(calmDistance(toTurnM), lang)}
                  </p>
                  {farOff ? (
                    <p>Planning again from where you are now</p>
                  ) : (
                    <p className="leading-snug" lang={lang} dir="auto">
                      {line?.text}
                      {line?.road && <span className="block" lang="en" dir="ltr">{line.road}</span>}
                    </p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
        {showThen && (
          <p className="ml-4 flex w-fit items-center gap-2 rounded-b-lg bg-[#07432c] px-3 py-1 font-semibold text-[#fff]">
            Then <TurnSign step={then} className="h-7 w-7" />
            <span className="sr-only">{then.text}</span>
          </p>
        )}
        {turnBack && !arrived && <p className="mt-2 rounded-lg bg-[#b3132d] px-3 py-2 font-semibold text-[#fff]" lang={lang} dir="auto">{phraseIn("turn back", lang)}</p>}
        {gpsError && mode === "live" && <p className="mt-2 rounded-lg bg-saffron-500 px-3 py-2 text-sm text-board-ink">{gpsError}</p>}
      </div>

      <div className="order-last flex flex-col gap-2 rounded-xl border border-sandstone-200 bg-white p-3 text-ink lg:order-none">
        {listed && !arrived && (
          <div className="max-h-[30vh] overflow-y-auto overscroll-contain lg:max-h-[45vh]" data-lenis-prevent>
            <TurnList steps={route.steps} lang={lang} next={stepIdx} />
          </div>
        )}
        <div className="flex items-center gap-3">
          <div className="mr-auto min-w-0">
            <p className="text-xl font-bold leading-tight tabular-nums text-navy-900">{fmtMin(remainingMin)}</p>
            <p className="tabular-nums text-ink-soft">
              {remainingKm < 10 ? remainingKm.toFixed(1) : Math.round(remainingKm)} km · {mode === "preview" ? "preview" : `arrive ${arriveAt}`}
            </p>
            {road && !arrived && <p className="truncate text-sm text-ink-soft">On {road}</p>}
          </div>
          {mode === "preview" && !arrived && (
            <button type="button" onClick={toNextTurn} className={`${button} shrink-0`}>
              Next
              <span className="sr-only">turn</span>
              <Icon name="up" rotate={90} />
            </button>
          )}
          <button type="button" onClick={stop} className="min-h-11 shrink-0 rounded-lg bg-[#b3132d] px-5 font-bold text-[#fff] hover:bg-[#94102a]">
            End
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <select
            value={lang}
            onChange={(e) => {
              voiceLanguage.set(e.target.value);
              hush();
              spoken.current = null; // say the next turn again in the new language
            }}
            aria-label="Language for directions"
            translate="no"
            className="min-h-11 max-w-28 rounded-lg bg-sandstone-100 px-2 font-semibold text-navy-900 hover:bg-sandstone-200"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code} lang={l.code} className="bg-white text-ink">
                {l.native}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              if (voice) hush();
              setVoice(!voice);
            }}
            aria-pressed={voice}
            aria-label="Voice"
            className={button}
          >
            <Icon name={voice ? "sound" : "mute"} /> {voice ? "On" : "Off"}
          </button>
          <button type="button" onClick={() => setListed(!listed)} aria-expanded={listed} className={button}>
            <Icon name="list" /> Turns
          </button>
        </div>
      </div>
    </>
  );
}
