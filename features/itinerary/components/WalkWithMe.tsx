"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { Place } from "@/types/place";
import type { Trip } from "@/types/trip";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { toast } from "@/components/ui/Toasts";
import { getStory } from "@/lib/ai/client";
import { haversineDistanceKm } from "@/lib/geo/distance";
import { formatDistanceKm } from "@/lib/geo/format-distance";
import { voiceLanguage } from "@/lib/i18n/voice-language";
import { speakLocalized } from "@/features/audio-guide/lib/speak-localized";
import { primeSpeech, stopSpeaking } from "@/features/audio-guide/lib/speak-text";
import { PlaceImage } from "@/features/places/components/PlaceImage";
import { useTrip } from "@/features/itinerary/trip/use-trip";
import { useWalk, type WalkFix } from "@/features/itinerary/trip/use-walk";
import { arrivedAt, dayToWalk, isPending, todayHere, walkSound, walkStore } from "@/features/itinerary/trip/walk";
import { WalkDayButton } from "@/features/walk/WalkDayButton";
import { DirectionsButton } from "./DirectionsButton";

interface Story {
  en: string;
  spoken?: string | null;
}

const quiet = "min-h-12 rounded-lg border border-sandstone-300 px-5 text-base font-bold text-navy-900 hover:bg-sandstone-100";

/** The story in the chosen voice language, or our own note when it can't be loaded. */
async function storyOf(place: Place, lang: string): Promise<Story> {
  const s = await getStory<{ en?: string; hi?: string | null; local?: string }>(place.id, lang.startsWith("en") ? undefined : lang, 8000);
  return s?.en ? { en: s.en, spoken: lang === "hi-IN" ? s.hi : s.local } : { en: place.historicalContext ?? place.description };
}

/**
 * The day, one stop at a time: how far the next one is and, on reaching it,
 * its story read aloud. Works by GPS, or by tapping "I'm here".
 */
export function WalkWithMe({ trip, placesById }: { trip: Trip; placesById: Map<string, Place> }) {
  const { markVisited, markSkipped, replaceTrip } = useTrip();
  const saved = useSyncExternalStore(walkStore.subscribe, walkStore.get, walkStore.getServer);
  const sound = useSyncExternalStore(walkSound.subscribe, walkSound.get, walkSound.getServer);
  const days = trip.itinerary.days;
  const walk = saved && saved.tripId === trip.id && saved.date === todayHere() && days.some((d) => d.dayNumber === saved.day) ? saved : null;
  const [chosen, setChosen] = useState<number | null>(null);
  const dayNumber = walk?.day ?? chosen ?? dayToWalk(days, trip.startDate, todayHere());
  const slots = useMemo(
    () => (days.find((d) => d.dayNumber === dayNumber)?.slots ?? []).flatMap((slot) => {
      const place = placesById.get(slot.placeId);
      return place ? [{ slot, place }] : [];
    }),
    [days, dayNumber, placesById],
  );

  const [fix, setFix] = useState<WalkFix | null>(null);
  const [here, setHere] = useState<{ place: Place; story: Story | null } | null>(null);
  const [talking, setTalking] = useState(false);
  const stories = useRef(new Map<string, Promise<Story>>());
  const run = useRef(0);

  function story(place: Place): Promise<Story> {
    const lang = voiceLanguage.get();
    const key = `${lang}|${place.id}`;
    let pending = stories.current.get(key);
    if (!pending) stories.current.set(key, (pending = storyOf(place, lang)));
    return pending;
  }

  function hush() {
    run.current += 1;
    stopSpeaking();
    setTalking(false);
  }

  async function tell(place: Place, aloud: boolean) {
    hush();
    const id = run.current;
    setHere({ place, story: null });
    const s = await story(place);
    if (id !== run.current) return;
    setHere({ place, story: s });
    if (!aloud) return;
    setTalking(true);
    await speakLocalized(`${place.name}. ${s.en}`, voiceLanguage.get(), s.spoken);
    if (id === run.current) setTalking(false);
  }

  function reach(slotId: string) {
    const found = slots.find((s) => s.slot.id === slotId);
    if (!found) return;
    markVisited(slotId);
    navigator.vibrate?.(200);
    void tell(found.place, sound);
  }

  const error = useWalk(Boolean(walk), (next) => {
    setFix(next);
    const slotId = arrivedAt(slots.map(({ slot, place }) => ({ slotId: slot.id, coordinates: place.coordinates, pending: isPending(slot) })), next.at, next.accuracyM);
    if (slotId) reach(slotId);
  });

  useEffect(() => () => {
    run.current += 1;
    stopSpeaking();
  }, []);

  const next = slots.find(({ slot }) => isPending(slot));
  const seen = slots.filter(({ slot }) => slot.visited).length;

  function start(day: number) {
    // Inside the tap: phones only let a voice speak later if a tap allowed it.
    primeSpeech();
    setHere(null);
    walkStore.set({ tripId: trip.id, day, date: todayHere() });
  }

  function end() {
    hush();
    setHere(null);
    setFix(null);
    walkStore.set(null);
  }

  function skip(slotId: string, name: string) {
    markSkipped(slotId);
    toast(`${name} skipped`, { undo: () => replaceTrip(trip) });
  }

  if (slots.length === 0) return null;

  if (!walk) {
    return (
      <section aria-labelledby="walk-title" className="walk">
        <h2 id="walk-title" className="text-h3 text-navy-900">Walk with me</h2>
        <p className="mt-1 max-w-xl text-ink-soft">
          Start this when you go out. It shows the next stop and how far it is, and tells you the story of each place when you reach it.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button onClick={() => start(dayNumber)}>Start day {dayNumber}</Button>
          <WalkDayButton className={quiet} pack={{ title: `Lucknow, day ${dayNumber} (${trip.id.slice(0, 4)})`, stops: slots.map(({ slot, place }) => ({ name: place.name, time: "", note: slot.reason ?? place.whyVisit ?? "", ...place.coordinates })) }}>Save it for no signal</WalkDayButton>
          {days.length > 1 && (
            <label className="flex items-center gap-2 text-ink-soft">
              Another day
              <select value={dayNumber} onChange={(e) => setChosen(Number(e.target.value))} className="min-h-12 rounded-lg border border-sandstone-300 bg-white px-3 text-navy-900">
                {days.map((d) => <option key={d.dayNumber} value={d.dayNumber}>Day {d.dayNumber}</option>)}
              </select>
            </label>
          )}
        </div>
      </section>
    );
  }

  const nextDay = days.find((d) => d.dayNumber > dayNumber && d.slots.some(isPending));
  const away = next && fix ? haversineDistanceKm(fix.at, next.place.coordinates) : null;

  return (
    <section aria-labelledby="walk-title" className="walk">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h2 id="walk-title" className="text-h4 text-navy-900">Day {dayNumber}, {seen} of {slots.length} seen</h2>
        <span className="flex gap-4">
          <button
            type="button"
            aria-pressed={sound}
            onClick={() => {
              if (sound) hush();
              walkSound.set(!sound);
            }}
            className="flex min-h-11 items-center gap-2 font-semibold text-navy-900 underline-offset-4 hover:underline"
          >
            <Icon name={sound ? "sound" : "mute"} /> {sound ? "Sound on" : "Sound off"}
          </button>
          <button type="button" onClick={end} className="min-h-11 font-semibold text-saffron-600 underline underline-offset-4">End walk</button>
        </span>
      </div>

      {here && (
        <div className="mt-4 flex gap-4 sm:gap-7" role="status">
          <div className="trip-day-arch">
            <PlaceImage place={here.place} sizes="(min-width: 640px) 9rem, 6rem" iconSize="sm" className="object-cover" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-saffron-600">You&rsquo;re here</p>
            <p className="font-display text-2xl leading-tight text-navy-900">{here.place.name}</p>
            <p className="mt-2 leading-relaxed text-ink">{here.story?.en ?? "Getting its story…"}</p>
            {here.story && (
              <button
                type="button"
                onClick={() => {
                  if (talking) return hush();
                  primeSpeech();
                  void tell(here.place, true);
                }}
                className="mt-2 flex min-h-11 items-center gap-2 font-semibold text-navy-900 underline underline-offset-4"
              >
                <Icon name={talking ? "stop" : "play"} /> {talking ? "Stop the story" : "Hear the story"}
              </button>
            )}
          </div>
        </div>
      )}

      {next ? (
        <div className={here ? "mt-6 border-t border-sandstone-200 pt-5" : "mt-3"}>
          <p className="font-semibold text-saffron-600">Next stop{away !== null && <span className="tabular-nums">, {formatDistanceKm(away)} away in a straight line</span>}</p>
          <p className="font-display text-2xl leading-tight text-navy-900">{next.place.name}</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <DirectionsButton to={next.place} />
            <button
              type="button"
              onClick={() => {
                primeSpeech();
                reach(next.slot.id);
                toast(`${next.place.name} marked as seen`, { undo: () => {
                  end();
                  replaceTrip(trip);
                } });
              }}
              className={quiet}
            >
              I&rsquo;m here
            </button>
            <button type="button" onClick={() => skip(next.slot.id, next.place.name)} className="min-h-12 pr-2 font-semibold text-ink-soft underline underline-offset-4">Skip it</button>
          </div>
          <p className="mt-3 text-sm text-ink-soft" role={error ? "alert" : undefined}>
            {error ?? "Keep this page open: phones stop GPS when the screen is off. Your location stays on this phone."}
          </p>
        </div>
      ) : (
        <div className={here ? "mt-6 border-t border-sandstone-200 pt-5" : "mt-3"}>
          <p className="font-display text-2xl text-navy-900">That was day {dayNumber}.</p>
          <p className="mt-1 text-ink-soft">You saw {seen} of its {slots.length} {slots.length === 1 ? "stop" : "stops"}.</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <Button onClick={end}>Finish</Button>
            {nextDay && <button type="button" onClick={() => start(nextDay.dayNumber)} className={quiet}>Go on to day {nextDay.dayNumber}</button>}
          </div>
        </div>
      )}
    </section>
  );
}
