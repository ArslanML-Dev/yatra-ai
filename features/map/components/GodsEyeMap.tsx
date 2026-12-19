// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { useCallback, useEffect, useRef, useState } from "react";
import type { GeoJSONSource, Map as MlMap, Marker } from "maplibre-gl";
import { getStory } from "@/lib/ai/client";
import { primeSpeech, stopSpeaking, warmSpeech } from "@/features/audio-guide/lib/speak-text";
import { speakLocalized } from "@/features/audio-guide/lib/speak-localized";
import { voiceLanguage } from "@/lib/i18n/voice-language";
import { arcBetween, bearingDeg, boundsOf, type LngLat } from "@/lib/geo/flyover";

/**
 * A god's-eye view of a trip: a tilted 3D city (OpenFreeMap vector
 * tiles, OpenStreetMap buildings extruded), a dusk sky, and a camera
 * that flies stop to stop while the route draws itself. An AI guide can
 * narrate each stop (Gemini, grounded in our place data) out loud.
 * No API key: OpenFreeMap is free and open. If WebGL or the tiles are
 * unavailable it falls back to a flat sketch of the same route.
 */

export interface FlyStop {
  id: string;
  name: string;
  lat: number;
  lng: number;
  /** Small label above the name, e.g. "Day 1" or "Hazratganj station". */
  tag?: string;
  /** One-line fact shown while the camera is here (from our data). */
  note?: string;
  /** Set when the stop is one of our places, so the AI guide can tell its story. */
  placeId?: string;
}

interface Props {
  stops: FlyStop[];
  /** Extra line to draw under the route, e.g. the metro line. */
  line?: { coords: LngLat[]; color: string; label: string };
  /** Start the flyover on its own when the map scrolls into view. */
  autoPlay?: boolean;
  /** Offer the spoken AI guide. */
  narration?: boolean;
  className?: string;
}

const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
const LOAD_TIMEOUT_MS = 12_000;

type Status = "idle" | "loading" | "ready" | "failed";

function webglAvailable(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Numbered pin: a saffron disc in a gold ring, with the stop's name. */
function pinElement(n: number, name: string): HTMLElement {
  const el = document.createElement("div");
  el.className = "gods-pin";
  el.tabIndex = 0;
  el.setAttribute("role", "button");
  el.setAttribute("aria-label", `Fly to stop ${n}: ${name}`);
  el.innerHTML = `<span class="gods-pin-dot">${n}</span><span class="gods-pin-label"></span>`;
  (el.querySelector(".gods-pin-label") as HTMLElement).textContent = name;
  return el;
}

/** Dusk sky, sandstone buildings, the route and any extra line. */
function decorate(map: MlMap, stops: FlyStop[], line: Props["line"]) {
  try {
    map.setSky({
      "sky-color": "#0e3a41",
      "horizon-color": "#f4a14f",
      "fog-color": "#f6e5cb",
      "sky-horizon-blend": 0.6,
      "horizon-fog-blend": 0.7,
      "fog-ground-blend": 0.35,
    });
  } catch {
    /* older styles without sky support */
  }
  if (map.getLayer("building-3d")) {
    map.setPaintProperty("building-3d", "fill-extrusion-color", ["interpolate", ["linear"], ["get", "render_height"], 0, "#ecd0a7", 30, "#d9ab74", 80, "#b0431a"]);
    map.setPaintProperty("building-3d", "fill-extrusion-opacity", 0.88);
  }
  if (line) {
    map.addSource("extra-line", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: line.coords } } });
    map.addLayer({ id: "extra-line-casing", type: "line", source: "extra-line", paint: { "line-color": "#fffaf0", "line-width": 9, "line-opacity": 0.9 }, layout: { "line-cap": "round", "line-join": "round" } });
    map.addLayer({ id: "extra-line", type: "line", source: "extra-line", paint: { "line-color": line.color, "line-width": 5 }, layout: { "line-cap": "round", "line-join": "round" } });
  }
  const full = stops.slice(1).flatMap((s, i) => arcBetween([stops[i].lng, stops[i].lat], [s.lng, s.lat]));
  map.addSource("route-ghost", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: full.length ? full : [[stops[0].lng, stops[0].lat]] } } });
  map.addLayer({ id: "route-ghost", type: "line", source: "route-ghost", paint: { "line-color": "#082a2f", "line-width": 2, "line-dasharray": [2, 2], "line-opacity": 0.45 } });
  map.addSource("route", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: [] } } });
  map.addLayer({ id: "route-glow", type: "line", source: "route", paint: { "line-color": "#e7b54a", "line-width": 14, "line-blur": 8, "line-opacity": 0.7 }, layout: { "line-cap": "round" } });
  map.addLayer({ id: "route", type: "line", source: "route", paint: { "line-color": "#e0702a", "line-width": 4.5 }, layout: { "line-cap": "round", "line-join": "round" } });
}

/** How long a stop waits for its AI story before using our own note. */
const STORY_WAIT_MS = 2500;

export function GodsEyeMap({ stops, line, autoPlay = false, narration = false, className = "" }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const markers = useRef<Marker[]>([]);
  const runId = useRef(0);
  const [status, setStatus] = useState<Status>("idle");
  const [inView, setInView] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [active, setActive] = useState(-1);
  const [guideOn, setGuideOn] = useState(false);
  // Read inside the running flight, so turning the guide on mid-flight
  // narrates the next stop instead of waiting for a new flight.
  const guideOnRef = useRef(false);
  const [guideError, setGuideError] = useState(false);
  const [story, setStory] = useState<{ text: string; ai: boolean } | null>(null);
  const reduced = useRef(false);
  // Tapping a pin starts the tour from that stop; set once the flight code exists.
  const jumpTo = useRef<(i: number) => void>(() => {});

  // Load the map only when it comes near the screen.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setInView(true), { rootMargin: "300px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!inView || !box.current || stops.length === 0) return;
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let cancelled = false;
    let map: MlMap | null = null;
    if (!webglAvailable()) {
      queueMicrotask(() => setStatus("failed"));
      return;
    }
    queueMicrotask(() => !cancelled && setStatus("loading"));
    const timer = setTimeout(() => !cancelled && mapRef.current === null && setStatus("failed"), LOAD_TIMEOUT_MS);

    import("maplibre-gl")
      .then(({ default: maplibregl }) => {
        if (cancelled || !box.current) return;
        const b = boundsOf(stops.map((s) => [s.lng, s.lat] as LngLat));
        map = new maplibregl.Map({
          container: box.current,
          style: STYLE_URL,
          bounds: b,
          fitBoundsOptions: { padding: 70 },
          pitch: 58,
          bearing: -18,
          maxPitch: 78,
          attributionControl: { compact: true },
        });
        map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");
        map.on("error", () => {
          if (!mapRef.current) setStatus("failed");
        });
        map.on("load", () => {
          if (cancelled || !map) return;
          clearTimeout(timer);
          mapRef.current = map;
          decorate(map, stops, line);
          stops.forEach((s, i) => {
            const el = pinElement(i + 1, s.name);
            el.addEventListener("click", () => jumpTo.current(i));
            el.addEventListener("keydown", (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                jumpTo.current(i);
              }
            });
            markers.current.push(new maplibregl.Marker({ element: el, anchor: "bottom" }).setLngLat([s.lng, s.lat]).addTo(map!));
          });
          setStatus("ready");
        });
      })
      .catch(() => !cancelled && setStatus("failed"));

    const runs = runId;
    return () => {
      cancelled = true;
      clearTimeout(timer);
      runs.current++;
      markers.current.forEach((m) => m.remove());
      markers.current = [];
      map?.remove();
      mapRef.current = null;
      stopSpeaking();
    };
    // Stops are fixed for one mount; callers key the component to change them.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView]);

  /** Grows the drawn route by one leg, over `ms`. */
  async function drawLeg(map: MlMap, drawn: LngLat[], from: LngLat, to: LngLat, ms: number, run: number) {
    const leg = arcBetween(from, to);
    const src = map.getSource("route") as GeoJSONSource | undefined;
    if (!src) return;
    const start = performance.now();
    await new Promise<void>((resolve) => {
      const step = (t: number) => {
        if (run !== runId.current) return resolve();
        const k = ms <= 0 ? 1 : Math.min(1, (t - start) / ms);
        const upto = Math.max(1, Math.round(k * (leg.length - 1)));
        src.setData({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: [...drawn, ...leg.slice(0, upto + 1)] } });
        if (k < 1) requestAnimationFrame(step);
        else resolve();
      };
      requestAnimationFrame(step);
    });
    drawn.push(...leg);
  }

  // AI stories for every stop, fetched in parallel as soon as the guide is
  // turned on, so each stop's story is usually ready before the camera arrives.
  // Keyed by language and place, in the header's voice language.
  type TourStory = { en?: string; hi?: string | null; local?: string; fallback?: boolean };
  const stories = useRef(new Map<string, Promise<TourStory | null>>());
  const prefetchStories = useCallback(() => {
    const lang = voiceLanguage.get();
    for (const s of stops) {
      const key = `${lang}|${s.placeId}`;
      if (s.placeId && !stories.current.has(key)) {
        stories.current.set(key, getStory<TourStory>(s.placeId, lang.startsWith("en") ? undefined : lang, 15_000));
      }
    }
  }, [stops]);

  /** The AI story for a stop if it is ready within a moment; otherwise our own note, at once. */
  // `text` is the English caption; `spoken` is the same story in the voice language, if ready.
  const storyFor = useCallback(async (s: FlyStop): Promise<{ text: string; ai: boolean; spoken?: string | null }> => {
    if (s.placeId) {
      const lang = voiceLanguage.get();
      if (!stories.current.has(`${lang}|${s.placeId}`)) prefetchStories();
      const pending = stories.current.get(`${lang}|${s.placeId}`);
      const r = pending ? await Promise.race([pending, wait(STORY_WAIT_MS).then(() => null)]) : null;
      if (r?.en) return { text: r.en, ai: !r.fallback, spoken: lang === "hi-IN" ? r.hi : r.local };
    }
    return { text: s.note ?? s.name, ai: false };
  }, [prefetchStories]);

  /** Gets a stop's story and its voice ready (while the camera flies), so it speaks on arrival. */
  const prepare = useCallback((s: FlyStop | undefined) => {
    if (!s) return null;
    const lang = voiceLanguage.get();
    const ready = storyFor(s);
    void ready.then((st) => {
      const say = lang.startsWith("en") ? st.text : st.spoken;
      if (say) void warmSpeech(say, lang.startsWith("en") ? "en-IN" : lang);
    });
    return ready;
  }, [storyFor]);

  async function speak(text: string, spoken?: string | null): Promise<void> {
    const result = await speakLocalized(text, voiceLanguage.get(), spoken);
    // No voice or speech blocked: leave the caption up long enough to read.
    if (result === "unsupported" || result === "failed") await wait(Math.min(12_000, 2500 + text.length * 45));
    if (result === "failed") setGuideError(true);
  }

  /** Flies the tour from stop `from`; `jump` (a tapped pin) gets there quickly. */
  const play = useCallback(async (from = 0, jump = false) => {
    const map = mapRef.current;
    if (!map || stops.length === 0) return;
    const run = ++runId.current;
    const fast = reduced.current;
    setPlaying(true);
    setStory(null);
    const src = map.getSource("route") as GeoJSONSource | undefined;
    src?.setData({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: [] } });
    const drawn: LngLat[] = [];
    let bearing = map.getBearing();

    for (let i = from; i < stops.length; i++) {
      if (run !== runId.current) return;
      const s = stops[i];
      const here: LngLat = [s.lng, s.lat];
      const upcoming = guideOnRef.current ? prepare(s) : null;
      if (i > from) {
        const prev: LngLat = [stops[i - 1].lng, stops[i - 1].lat];
        bearing = bearingDeg(prev, here);
        const legMs = fast ? 0 : 2600;
        map.flyTo({ center: here, zoom: 16.3, pitch: 64, bearing, duration: legMs + 400, essential: true, curve: 1.6 });
        await drawLeg(map, drawn, prev, here, legMs, run);
      } else {
        const ms = fast ? 0 : jump ? 1200 : 2800;
        map.flyTo({ center: here, zoom: 16.3, pitch: 64, bearing: bearing - 20, duration: ms, essential: true });
        await wait(ms);
      }
      if (run !== runId.current) return;
      setActive(i);
      markers.current.forEach((m, j) => m.getElement().classList.toggle("is-active", j === i));
      if (guideOnRef.current) {
        const st = await (upcoming ?? storyFor(s));
        if (run !== runId.current) return;
        setStory(st);
        void prepare(stops[i + 1]);
        await speak(st.text, st.spoken);
      } else {
        setStory(s.note ? { text: s.note, ai: false } : null);
        if (!fast) map.easeTo({ bearing: bearing + 25, duration: 2600, easing: (t) => t });
        await wait(fast ? 1200 : 2600);
      }
    }
    if (run !== runId.current) return;
    map.fitBounds(boundsOf(stops.map((s) => [s.lng, s.lat] as LngLat)), { padding: 70, pitch: 55, bearing: bearing - 30, duration: fast ? 0 : 3000 });
    setPlaying(false);
  }, [stops, storyFor, prepare]);

  // A tapped pin stops the current story and tells that stop's at once.
  useEffect(() => {
    jumpTo.current = (i: number) => {
      if (narration) {
        guideOnRef.current = true;
        setGuideOn(true);
        setGuideError(false);
        primeSpeech();
        prefetchStories();
      }
      stopSpeaking();
      void play(i, true);
    };
  }, [narration, play, prefetchStories]);

  function stop() {
    runId.current++;
    stopSpeaking();
    setPlaying(false);
  }

  // Autoplay once, quietly, when ready.
  const autoPlayed = useRef(false);
  useEffect(() => {
    if (status === "ready" && autoPlay && !autoPlayed.current && !reduced.current) {
      autoPlayed.current = true;
      void play();
    }
  }, [status, autoPlay, play]);

  const current = active >= 0 ? stops[active] : null;

  return (
    <div className={`relative overflow-hidden rounded-[2rem] bg-navy-950 shadow-[0_40px_80px_-30px_rgba(8,42,47,0.6)] ring-1 ring-gold-400/40 ${className}`}>
      <div ref={box} className="absolute inset-0 h-full w-full" aria-label="3D map of the route" role="region" />

      {status !== "ready" && status !== "failed" && (
        <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_50%_70%,#1f6a73,#082a2f)] text-ivory">
          <p className="ai-thinking text-sm tracking-widest uppercase">Rising above Lucknow…</p>
        </div>
      )}
      {status === "failed" && <FlatSketch stops={stops} />}

      {/* Caption card */}
      {current && status === "ready" && (
        <div className="pointer-events-none absolute bottom-4 left-4 right-4 max-w-md rounded-2xl bg-navy-950/85 p-4 text-ivory shadow-2xl ring-1 ring-gold-400/40 backdrop-blur md:right-auto" aria-live="polite">
          <p className="text-[0.7rem] font-semibold uppercase tracking-[0.25em] text-gold-400">
            Stop {active + 1} of {stops.length}
            {current.tag ? ` · ${current.tag}` : ""}
          </p>
          <p className="mt-1 font-display text-2xl leading-tight">{current.name}</p>
          {story && (
            <p className="mt-2 line-clamp-5 text-sm leading-relaxed text-[#f3dfc6]">
              {story.ai && <span className="mr-1 text-gold-400">✨ AI guide:</span>}
              {story.text}
            </p>
          )}
        </div>
      )}

      {/* Controls */}
      {status === "ready" && (
        <div className="absolute left-4 top-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              if (playing) return stop();
              if (guideOnRef.current) primeSpeech();
              void play();
            }}
            className="rounded-full bg-gradient-to-br from-gold-400 to-saffron-500 px-4 py-2 text-sm font-bold text-navy-950 shadow-lg transition hover:brightness-110"
          >
            {playing ? "■ Stop" : "▶ Fly over"}
          </button>
          {narration && (
            <button
              type="button"
              aria-pressed={guideOn}
              onClick={() => {
                const next = !guideOnRef.current;
                guideOnRef.current = next;
                setGuideOn(next);
                setGuideError(false);
                if (next) {
                  primeSpeech();
                  prefetchStories();
                } else stopSpeaking();
              }}
              aria-label={guideOn ? "AI guide on. Turn off" : "AI guide off. Turn on"}
              className={`rounded-full px-4 py-2 text-sm font-semibold backdrop-blur transition ${guideOn ? "bg-ivory text-navy-950 shadow-[0_0_0_3px_rgba(231,181,74,0.6)]" : "bg-navy-950/60 text-ivory/70 ring-1 ring-ivory/30"}`}
            >
              {guideOn ? "🔊 AI guide on" : "🔇 AI guide off"}
            </button>
          )}
          {guideError && (
            <span role="status" className="rounded-full bg-navy-950/70 px-3 py-2 text-xs text-ivory">
              This browser has no voice for the guide; read the captions instead.
            </span>
          )}
        </div>
      )}
      {status === "ready" && line && (
        <p className="absolute bottom-4 right-14 hidden rounded-full bg-navy-950/70 px-3 py-1 text-xs text-ivory md:block">
          <span className="mr-1 inline-block h-2 w-4 rounded-full align-middle" style={{ background: line.color }} />
          {line.label}
        </p>
      )}
    </div>
  );
}

/** No WebGL or no tiles: the same route as a tilted paper sketch. */
function FlatSketch({ stops }: { stops: FlyStop[] }) {
  const pts = stops.map((s) => [s.lng, s.lat] as LngLat);
  const [[w, s], [e, n]] = boundsOf(pts);
  const pad = 0.12;
  const sx = (lng: number) => 40 + ((lng - w) / (e - w || 1)) * 520 * (1 - pad) + 520 * pad * 0.5;
  const sy = (lat: number) => 40 + ((n - lat) / (n - s || 1)) * 320 * (1 - pad) + 320 * pad * 0.5;
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${sx(x).toFixed(1)} ${sy(y).toFixed(1)}`).join("");
  return (
    <div className="bg-jaali-light absolute inset-0 grid place-items-center bg-navy-900 [perspective:900px]">
      <svg viewBox="0 0 600 400" className="w-[92%] [transform:rotateX(38deg)]" aria-label="Route sketch">
        <rect x="10" y="10" width="580" height="380" rx="24" fill="#fbf4e6" opacity="0.95" />
        <path d={d} fill="none" stroke="#e0702a" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        {pts.map(([x, y], i) => (
          <g key={i}>
            <circle cx={sx(x)} cy={sy(y)} r="11" fill="#b0431a" stroke="#e7b54a" strokeWidth="3" />
            <text x={sx(x)} y={sy(y) + 4} textAnchor="middle" fontSize="11" fill="#fffaf0" fontWeight="700">
              {i + 1}
            </text>
          </g>
        ))}
      </svg>
      <p className="absolute bottom-3 text-xs text-ivory/80">3D view needs WebGL and a connection. Showing the route sketch.</p>
    </div>
  );
}
