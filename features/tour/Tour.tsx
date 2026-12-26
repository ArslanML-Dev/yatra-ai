"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-paths";

const OPEN = "yatra:tour";
/** Opens the tour from anywhere: the footer, or search. */
export const openTour = () => window.dispatchEvent(new Event(OPEN));

const STEPS: { icon: IconName; title: string; text: string; href: string; go: string }[] = [
  { icon: "calendar", title: "Say what you want from the day", text: "Type it, speak it or tap the answers. You get a day in order, with opening hours, food and short rides already worked out. Change any stop later.", href: "/plan", go: "Plan a day" },
  { icon: "compass", title: "See the city before you go", text: "Every place has photos, its story read aloud, the best hour to visit and what to eat near it. Tap the heart to keep it.", href: "/explore", go: "Explore Lucknow" },
  { icon: "auto", title: "Know the fair price", text: "Check auto, cab and metro fares before you get in. Trains and flights show live times when they are available.", href: "/transport", go: "See fares" },
  { icon: "siren", title: "Help is one tap away", text: "SOS calls 112 and sends your live location to people you choose. Add them now, while you are calm.", href: "/sos", go: "Add contacts" },
];

/** Four short cards. It never opens by itself. */
export function Tour() {
  const [step, setStep] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const open = step !== null;

  useEffect(() => {
    const start = () => setStep(0);
    window.addEventListener(OPEN, start);
    return () => window.removeEventListener(OPEN, start);
  }, []);
  useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);

  if (step === null) return null;
  const s = STEPS[step];
  const last = step === STEPS.length - 1;
  return (
    <dialog ref={dialog} onClose={() => setStep(null)} aria-labelledby="tour-title" className="unroll m-auto w-[min(26rem,calc(100vw-2rem))] rounded-2xl bg-ivory p-6 text-ink shadow-2xl backdrop:bg-navy-950/60">
      <div aria-live="polite">
        <Icon name={s.icon} className="h-10 w-10 text-saffron-600" />
        <h2 id="tour-title" className="mt-4 font-display text-h3 leading-tight text-navy-900">{s.title}</h2>
        <p className="mt-2 min-h-24 text-lg text-ink-soft">{s.text}</p>
      </div>
      <button
        type="button"
        onClick={() => {
          dialog.current?.close();
          router.push(s.href);
        }}
        className="min-h-11 font-semibold text-saffron-600 underline underline-offset-4"
      >
        {s.go}
      </button>
      <div className="mt-5 flex items-center justify-between gap-3">
        <button type="button" onClick={() => (step === 0 ? dialog.current?.close() : setStep(step - 1))} className="min-h-12 rounded-lg px-3 font-semibold text-ink-soft">{step === 0 ? "Not now" : "Back"}</button>
        <span className="text-ink-soft">{step + 1} of {STEPS.length}</span>
        <button type="button" autoFocus onClick={() => (last ? dialog.current?.close() : setStep(step + 1))} className="min-h-12 rounded-lg bg-navy-900 px-5 font-semibold text-ivory">{last ? "Done" : "Next"}</button>
      </div>
    </dialog>
  );
}
