// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { useSpeechRecognition } from "@/lib/hooks/use-speech-recognition";
import { useVoiceLanguage } from "@/lib/i18n/voice-language";
import { languageFor } from "@/lib/i18n/languages";
import { FAR_HOLES, FAR_LAYER, MID_HOLES, MID_LAYER, NEAR_LAYER, SKYLINE_H, SKYLINE_W } from "./LucknowSkyline";

const EXAMPLES = [
  "2 days with family, monuments and chaat",
  "One evening of kebabs and Hazratganj",
  "3 din dosto ke saath, relaxed",
];

/** Fixed star field, so server and client render the same markup. */
const STARS = Array.from({ length: 46 }, (_, i) => ({
  x: (i * 37.3) % 100,
  y: ((i * 53.7) % 46) + 2,
  r: i % 7 === 0 ? 1.6 : i % 3 === 0 ? 1.1 : 0.7,
  d: (i % 5) * 0.8,
}));

/** Gold dust drifting up from the city. */
const DUST = Array.from({ length: 22 }, (_, i) => ({
  x: (i * 41.7) % 100,
  delay: (i % 11) * 0.9,
  dur: 9 + (i % 5) * 2.2,
  size: i % 4 === 0 ? 4 : 2.5,
}));

/** A patang (kite) with its tail, in one of the hero colours. */
function Kite({ color, className, delay, reduced }: { color: string; className: string; delay: number; reduced: boolean | null }) {
  return (
    <motion.svg
      viewBox="0 0 40 70"
      className={`absolute ${className}`}
      aria-hidden="true"
      animate={reduced ? undefined : { y: [0, -14, 4, 0], rotate: [-6, 5, -3, -6] }}
      transition={{ duration: 9, delay, repeat: Infinity, ease: "easeInOut" }}
    >
      <path d="M20 2 L37 22 L20 46 L3 22 Z" fill={color} />
      <path d="M20 2 L20 46 M3 22 L37 22" stroke="#fbf4e6" strokeOpacity="0.5" strokeWidth="0.8" />
      <path d="M20 46 C16 54 25 58 19 68" fill="none" stroke={color} strokeWidth="1.4" />
      <path d="M17 50 L23 53 L17 56Z" fill="#e7b54a" />
    </motion.svg>
  );
}

/** One silhouette layer, with its arches cut out through a mask. */
function Layer({ id, solid, holes, fill, y }: { id: string; solid: string; holes?: string; fill: string; y: MotionValue<string> | string }) {
  return (
    <motion.svg
      viewBox={`0 0 ${SKYLINE_W} ${SKYLINE_H}`}
      preserveAspectRatio="xMidYMax slice"
      className="absolute inset-x-0 bottom-0 h-full w-full"
      style={{ y }}
      aria-hidden="true"
    >
      {holes ? (
        <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width={SKYLINE_W} height={SKYLINE_H}>
          <rect width={SKYLINE_W} height={SKYLINE_H} fill="white" />
          <path d={holes} fill="black" />
        </mask>
      ) : null}
      <path d={solid} fill={fill} mask={holes ? `url(#${id})` : undefined} />
    </motion.svg>
  );
}

/**
 * The homepage opening: Lucknow at dusk. A peacock-to-kesar sky, the sun
 * setting behind Rumi Darwaza, three skyline layers that part as you scroll,
 * kites over the Gomti, and a box to type the trip straight away.
 */
export function CinematicHero() {
  const ref = useRef<HTMLElement>(null);
  const router = useRouter();
  const reduced = useReducedMotion();
  const [text, setText] = useState("");
  // The mic listens in the language picked in the header menu.
  const voiceLang = useVoiceLanguage();
  const voice = useSpeechRecognition(voiceLang);
  const [heard, setHeard] = useState("");
  // A finished voice capture fills the box; the person checks it, then plans.
  if (voice.status === "received" && voice.transcript && voice.transcript !== heard) {
    setHeard(voice.transcript);
    setText(voice.transcript.slice(0, 500));
  }
  const listening = voice.status === "listening";
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const still = !!reduced;
  const farY = useTransform(scrollYProgress, [0, 1], still ? ["0%", "0%"] : ["0%", "-6%"]);
  const midY = useTransform(scrollYProgress, [0, 1], still ? ["0%", "0%"] : ["0%", "8%"]);
  const nearY = useTransform(scrollYProgress, [0, 1], still ? ["0%", "0%"] : ["0%", "22%"]);
  const sunY = useTransform(scrollYProgress, [0, 1], still ? ["0%", "0%"] : ["0%", "40%"]);
  const copyY = useTransform(scrollYProgress, [0, 1], still ? ["0%", "0%"] : ["0%", "-30%"]);
  const copyFade = useTransform(scrollYProgress, [0, 0.7], [1, still ? 1 : 0]);

  function go(sentence: string) {
    const s = sentence.trim();
    router.push(s ? `/plan?q=${encodeURIComponent(s)}` : "/plan");
  }
  function onSubmit(e: FormEvent) {
    e.preventDefault();
    go(text);
  }

  const rise = (delay: number) => ({
    initial: still ? undefined : { opacity: 0, y: 28, filter: "blur(8px)" },
    animate: { opacity: 1, y: 0, filter: "blur(0px)" },
    transition: { duration: 1.1, delay, ease: [0.16, 1, 0.3, 1] as const },
  });

  return (
    <section
      ref={ref}
      className="relative isolate flex flex-col overflow-hidden text-ivory"
      style={{ background: "linear-gradient(180deg,#041a1e 0%,#082a2f 22%,#3a2a4a 46%,#a8435f 64%,#e0702a 80%,#f4a14f 92%)" }}
    >
      {/* Stars */}
      <svg className="absolute inset-0 h-full w-full" aria-hidden="true">
        {STARS.map((s, i) => (
          <circle key={i} cx={`${s.x}%`} cy={`${s.y}%`} r={s.r} fill="#fff6dc" className={still ? "" : "animate-twinkle"} style={{ animationDelay: `${s.d}s` }} />
        ))}
      </svg>

      {/* The sun, glowing behind the gateway */}
      <motion.div className="absolute bottom-[14%] left-1/2 -z-0 -translate-x-1/2" style={{ y: sunY }} aria-hidden="true">
        <div className="h-[22rem] w-[22rem] rounded-full bg-[radial-gradient(circle,#ffe6a8_0%,#f4a14f_32%,rgba(224,112,42,0.35)_55%,transparent_70%)] md:h-[34rem] md:w-[34rem]" />
      </motion.div>

      <Kite color="#c33f67" className="left-[3%] top-[22%] w-6 md:left-[8%] md:top-[18%] md:w-12" delay={0} reduced={reduced} />
      <Kite color="#e7b54a" className="right-[3%] top-[4%] w-6 md:right-[10%] md:top-[12%] md:w-10" delay={1.5} reduced={reduced} />
      <Kite color="#1f6a73" className="right-[26%] top-[30%] hidden w-6 md:block" delay={3} reduced={reduced} />

      {/* Skyline, three depths */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[clamp(14rem,34vw,26rem)]">
        <Layer id="sky-far" solid={FAR_LAYER} holes={FAR_HOLES} fill="#7a3550" y={farY} />
        <Layer id="sky-mid" solid={MID_LAYER} holes={MID_HOLES} fill="#3b1d2c" y={midY} />
        <Layer id="sky-near" solid={NEAR_LAYER} fill="#fbf4e6" y={nearY} />
      </div>

      {/* Soft fade from the skyline into the page, so the hero melts into the next section instead of ending on a hard edge. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-[clamp(5rem,12vw,9rem)] bg-[linear-gradient(180deg,transparent_0%,color-mix(in_srgb,var(--color-ivory)_55%,transparent)_55%,var(--color-ivory)_100%)]" aria-hidden="true" />

      {/* Gold dust */}
      {!still && (
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {DUST.map((d, i) => (
            <span
              key={i}
              className="animate-dust absolute bottom-0 rounded-full bg-gold-400"
              style={{ left: `${d.x}%`, width: d.size, height: d.size, animationDelay: `${d.delay}s`, animationDuration: `${d.dur}s` }}
            />
          ))}
        </div>
      )}

      {/* Words and the trip box */}
      <motion.div className="relative z-10 mx-auto w-full max-w-4xl px-6 pt-14 text-center md:pt-24" style={{ y: copyY, opacity: copyFade }}>
        <motion.p {...rise(0)} className="flex items-center justify-center gap-3 text-xs font-semibold uppercase tracking-[0.35em] text-gold-400 md:text-sm">
          <span aria-hidden="true">✦</span>
          <span lang="hi" className="font-display text-lg normal-case tracking-normal text-[#ffd9a0]">लखनऊ</span>
          Your personalised AI travel companion
          <span aria-hidden="true">✦</span>
        </motion.p>
        <h1 className="no-ornament mt-5 font-display text-[clamp(3.2rem,11vw,7.5rem)] leading-[0.92]">
          <motion.span {...rise(0.12)} className="text-gold-foil block">
            Pehle aap,
          </motion.span>
          <motion.span {...rise(0.26)} className="block text-ivory drop-shadow-[0_4px_30px_rgba(244,161,79,0.45)]">
            Lucknow.
          </motion.span>
        </h1>
        <motion.p {...rise(0.4)} className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-[#fbecd8] [text-shadow:0_1px_12px_rgba(8,42,47,0.7)] md:text-lg">
          Say your trip in one line, in English, Hindi or Hinglish. Watch it become a day-wise plan, flown over in 3D.
        </motion.p>

        <motion.form {...rise(0.55)} onSubmit={onSubmit} className="glass mx-auto mt-8 flex max-w-2xl items-center gap-2 rounded-full p-2 pl-5">
          <label htmlFor="hero-trip" className="sr-only">
            Describe your trip
          </label>
          <span aria-hidden="true" className="text-gold-400">
            ✦
          </span>
          <input
            id="hero-trip"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={listening ? `Listening in ${languageFor(voiceLang).native}… speak now` : voice.status === "transcribing" ? "Working out what you said…" : "2 days with friends, kebabs and old monuments…"}
            maxLength={500}
            className="min-w-0 flex-1 bg-transparent py-2 text-base text-ivory placeholder:text-[#fbecd8]/85 focus:outline-none"
          />
          {voice.status !== "unsupported" && (
            <button
              type="button"
              onClick={listening ? voice.stop : voice.start}
              aria-pressed={listening}
              aria-label={listening ? "Stop voice input" : `Describe your trip by voice, in ${languageFor(voiceLang).name}`}
              className={`shrink-0 rounded-full p-2.5 text-lg transition ${listening ? "animate-pulse bg-saffron-500 text-white" : "text-ivory hover:bg-white/10"}`}
            >
              <span aria-hidden="true">🎙️</span>
            </button>
          )}
          <button type="submit" className="shrink-0 rounded-full bg-gradient-to-br from-gold-400 to-saffron-500 px-5 py-3 text-sm font-bold text-navy-950 shadow-[0_8px_30px_rgba(231,181,74,0.45)] transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400">
            Plan it
          </button>
        </motion.form>
        {voice.errorMessage && !listening && (
          <p role="status" className="mt-2 text-center text-sm text-[#fbecd8]">{voice.errorMessage}</p>
        )}
        <motion.div {...rise(0.7)} className="mt-4 flex flex-wrap justify-center gap-2">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => go(ex)}
              className="rounded-full border border-[#ffd9a0]/35 bg-white/5 px-3 py-1.5 text-xs text-[#f3dfc6] backdrop-blur transition hover:border-gold-400 hover:bg-white/10 md:text-sm"
            >
              {ex}
            </button>
          ))}
        </motion.div>
      </motion.div>
      {/* Room for the skyline under the words. */}
      <div className="h-[clamp(13rem,32vw,24rem)]" aria-hidden="true" />
    </section>
  );
}
