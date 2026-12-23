"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import wikimediaLoader from "@/lib/images/wikimedia-loader";
import { MicButton } from "@/components/ui/MicButton";

const PHOTO = "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Rumi_Darwaza_-_DSC2797-01.jpg/1280px-Rumi_Darwaza_-_DSC2797-01.jpg";

const EXAMPLES = [
  "2 days with family, monuments and chaat",
  "One evening of kebabs and Hazratganj",
  "3 din dosto ke saath, relaxed",
];

/**
 * The homepage opening: you step off at Lucknow. The city's name board stands
 * on the platform in front of Rumi Darwaza, and the counter below takes the
 * trip in one typed or spoken line.
 */
export function StationHero() {
  const router = useRouter();
  const [text, setText] = useState("");

  function go(sentence: string) {
    const s = sentence.trim();
    router.push(s ? `/plan?q=${encodeURIComponent(s)}` : "/plan");
  }
  function onSubmit(e: FormEvent) {
    e.preventDefault();
    go(text);
  }

  return (
    <section className="bg-board-ink text-white">
      <div className="relative flex h-[clamp(16.5rem,42svh,34rem)] md:h-[clamp(19rem,52svh,34rem)] items-end overflow-hidden bg-[#8fa3bb]">
        <div data-parallax className="absolute inset-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={PHOTO}
          srcSet={[500, 960, 1280].map((w) => `${wikimediaLoader({ src: PHOTO, width: w })} ${w}w`).join(", ")}
          sizes="100vw"
          fetchPriority="high"
          alt="Rumi Darwaza, the old gateway of Lucknow, in evening light with buses and cyclists in front"
          className="absolute inset-0 h-full w-full object-cover object-[50%_58%]"
        />
        </div>
        <div className="hero-board relative mx-auto w-full max-w-7xl px-4 sm:px-6">
          <div className="hero-board-stand mx-auto w-fit md:mx-0">
            <div className="name-board px-8 py-4 text-center md:px-12 md:py-5">
              <h1 className="flex flex-col leading-none">
                <span lang="hi" className="text-[clamp(1.9rem,4.4vw,3.4rem)]">लखनऊ</span>
                <span className="mt-1 text-[clamp(2.9rem,7vw,5.6rem)] uppercase leading-[0.9]">Lucknow</span>
                <span lang="ur" dir="rtl" className="urdu mt-1 text-[clamp(1.5rem,3.2vw,2.5rem)]">لکھنؤ</span>
              </h1>
            </div>
          </div>
        </div>
      </div>
      <div className="platform-edge" aria-hidden="true" />

      <div className="mx-auto grid max-w-7xl gap-x-12 gap-y-5 px-4 py-8 sm:px-6 md:py-10 lg:grid-cols-[1fr_1.7fr] lg:items-start">
        <div>
          <p className="font-display text-[clamp(1.9rem,4vw,2.75rem)] leading-[1.02] text-board">Pehle aap.</p>
          <p className="mt-2 max-w-md text-lg leading-snug text-white/80">
            Tell us your trip in one line, in English, Hindi or Hinglish. Yatra picks the places, the hotel and each day&rsquo;s route.
          </p>
        </div>
        <div>
          <form onSubmit={onSubmit} className="flex flex-col gap-2 rounded-xl bg-white p-2 sm:flex-row sm:items-center">
            <label htmlFor="hero-trip" className="sr-only">
              Describe your trip
            </label>
            <div className="flex min-w-0 flex-1 items-center gap-1">
              <input
                id="hero-trip"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="2 days, kebabs, monuments"
                maxLength={500}
                className="min-h-12 min-w-0 flex-1 bg-transparent px-3 text-lg text-board-ink placeholder:text-[#5a6269] focus:outline-none"
              />
              <MicButton label="Describe your trip by voice" onText={(t) => setText(t.slice(0, 500))} className="text-board-ink" />
            </div>
            <button type="submit" className="min-h-12 shrink-0 rounded-lg bg-board px-7 text-lg font-bold text-board-ink hover:bg-saffron-400">
              Plan it
            </button>
          </form>
          <ul className="mt-3 flex flex-col items-start gap-x-6 sm:flex-row sm:flex-wrap" aria-label="Example trips">
            {EXAMPLES.map((ex) => (
              <li key={ex}>
                <button type="button" onClick={() => go(ex)} className="min-h-11 text-left text-base text-white/85 underline decoration-board/70 decoration-2 underline-offset-4 hover:text-board">
                  {ex}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
