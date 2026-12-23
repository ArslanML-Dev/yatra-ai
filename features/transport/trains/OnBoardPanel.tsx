"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { OFF_LINE_KM, minutesAt, type RouteStop } from "./journey";
import { useOnBoard, type BoardFix } from "./use-on-board";

/** The alarm rings this far before your station: about ten minutes on a fast train. */
const WAKE_KM = 12;

/** Three short notes, made on the phone so the alarm needs no download. */
function chime(audio: AudioContext) {
  [0, 0.35, 0.7].forEach((delay, i) => {
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    tone.frequency.value = [660, 880, 990][i];
    gain.gain.value = 0.35;
    tone.connect(gain).connect(audio.destination);
    tone.start(audio.currentTime + delay);
    tone.stop(audio.currentTime + delay + 0.28);
  });
}

/** "Where is my train", from inside it: the phone's GPS matched to the train's own line of stations. */
export function OnBoardPanel({ stops, onPlace }: { stops: RouteStop[]; onPlace: (last: number | null) => void }) {
  const [on, setOn] = useState(false);
  const [fix, setFix] = useState<BoardFix | null>(null);
  const [getOff, setGetOff] = useState(stops.length - 1);
  const [alarm, setAlarm] = useState<"off" | "set" | "ringing">("off");
  const audio = useRef<AudioContext | null>(null);

  const arrive = useCallback(
    (next: BoardFix) => {
      setFix(next);
      const aboard = next.offKm <= OFF_LINE_KM;
      onPlace(aboard ? next.last : null);
      const left = stops[getOff].km - next.km;
      if (aboard && left <= WAKE_KM) setAlarm((a) => (a === "set" ? "ringing" : a));
    },
    [getOff, onPlace, stops],
  );
  const error = useOnBoard(stops, on, arrive);

  useEffect(() => {
    if (alarm !== "ringing") return;
    const ring = () => {
      if (audio.current) chime(audio.current);
      navigator.vibrate?.([400, 200, 400]);
    };
    ring();
    const timer = setInterval(ring, 2500);
    return () => clearInterval(timer);
  }, [alarm]);
  useEffect(() => () => void audio.current?.close(), []);

  function stop() {
    setOn(false);
    setFix(null);
    setAlarm("off");
    onPlace(null);
  }

  function setWake(checked: boolean) {
    // Browsers only allow sound that starts from a tap: open the audio now, ring later.
    if (checked) audio.current ??= new AudioContext();
    void audio.current?.resume();
    setAlarm(checked ? "set" : "off");
  }

  if (!on) {
    return (
      <div className="rounded-xl border-l-[10px] border-board bg-white p-5">
        <h3 className="text-h4 text-navy-900">On this train right now?</h3>
        <p className="mt-1 text-ink-soft">Your phone&rsquo;s GPS shows the next station, your speed and when you&rsquo;ll get there. It works without internet, and your location stays on your phone.</p>
        <Button className="mt-4" onClick={() => setOn(true)}>
          <Icon name="pin" /> I&rsquo;m on this train
        </Button>
      </div>
    );
  }

  const aboard = fix !== null && fix.offKm <= OFF_LINE_KM;
  const next = aboard ? stops[fix.nextHalt] : null;
  const left = next && fix ? Math.max(0, next.km - fix.km) : 0;
  const mine = stops[getOff];
  const mineLeft = fix ? Math.max(0, mine.km - fix.km) : 0;
  const inTime = (km: number) => {
    const min = minutesAt(km, fix?.kmh ?? null);
    return min === null ? "" : min >= 60 ? `, about ${Math.floor(min / 60)} h ${min % 60} min at this speed` : `, about ${min} min at this speed`;
  };

  return (
    <div className="rounded-xl bg-board-ink p-5 text-white">
      {alarm === "ringing" && (
        <div role="alert" className="mb-4 rounded-lg bg-board p-4 text-board-ink">
          <p className="text-h4 font-bold">{mine.station.name} is near. Get your bags ready.</p>
          <button type="button" onClick={() => setAlarm("off")} className="mt-3 min-h-12 rounded-lg bg-board-ink px-5 text-lg font-bold text-white">
            I&rsquo;m awake
          </button>
        </div>
      )}
      {error && <p role="status" className="mb-3 text-white">{error}</p>}
      {!fix && !error && <p role="status">Finding you…</p>}
      {fix && !aboard && (
        <p role="status">
          You&rsquo;re {Math.round(fix.offKm)} km away from this train&rsquo;s line. Tracking starts by itself once you&rsquo;re on board.
        </p>
      )}
      {aboard && next && (
        <>
          <p className="text-[#c3c8cd]">Next stop</p>
          <p className="font-display text-h2 leading-tight text-board">{next.station.name}</p>
          <p className="mt-1 text-lg">
            {left < 1 ? "You're here" : `${Math.round(left)} km to go${inTime(left)}`}
          </p>
          <p className="mt-2 text-[#c3c8cd]">
            Just passed {stops[fix.last].station.name}. {fix.kmh === null ? "" : fix.kmh < 5 ? "Standing still." : `Moving at ${Math.round(fix.kmh)} km/h.`}
          </p>
          <div className="mt-4 border-t border-[#4a5157] pt-4">
            <label className="block font-semibold">
              I get off at
              <select
                value={getOff}
                onChange={(e) => {
                  setGetOff(Number(e.target.value));
                  if (alarm === "ringing") setAlarm("off");
                }}
                className="mt-1 block min-h-12 w-full max-w-sm rounded-lg bg-[#ffffff] px-3 text-[#14171a]"
              >
                {stops.map((s, i) => (s.halt && (i >= fix.next || i === getOff) ? <option key={i} value={i}>{s.station.name}</option> : null))}
              </select>
            </label>
            <p className="mt-2 text-[#c3c8cd]">{Math.round(mineLeft)} km left{inTime(mineLeft)}</p>
            <label className="mt-2 flex min-h-12 cursor-pointer items-center gap-3 font-semibold">
              <input type="checkbox" checked={alarm !== "off"} onChange={(e) => setWake(e.target.checked)} className="h-6 w-6 accent-[#ffc800]" />
              Ring when it&rsquo;s {WAKE_KM} km away
            </label>
          </div>
        </>
      )}
      <p className="mt-3 text-sm text-[#c3c8cd]">Keep this page open and the sound on: phones pause GPS and alarms when the browser is closed.</p>
      <button type="button" onClick={stop} className="mt-3 min-h-11 font-semibold underline underline-offset-4">
        Stop tracking
      </button>
    </div>
  );
}
