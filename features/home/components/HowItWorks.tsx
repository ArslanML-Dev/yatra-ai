// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import Link from "next/link";

const STEPS = [
  { title: "Tell us in a sentence", text: "How many days you have, who is coming and what you enjoy. English, Hindi or a mix of both." },
  { title: "We arrange the days", text: "Places close to each other share a day, with a hotel, the route and the cost worked out." },
  { title: "Make it yours", text: "Swap a stop, slow a day down or start again, as often as you like." },
];

/** How a plan is made, beside the long corridor of Bara Imambara. */
export function HowItWorks() {
  return (
    <section aria-labelledby="how-title" className="grid lg:min-h-[46rem] lg:grid-cols-2">
      <div className="relative h-[24rem] overflow-hidden sm:h-[32rem] lg:h-auto">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img data-parallax src="/lucknow/bhool-bhulaiya.webp" loading="lazy" alt="A long white corridor of arches inside Bara Imambara" className="corridor absolute inset-0 h-full w-full object-cover" />
      </div>
      <div className="flex flex-col justify-center px-4 py-16 sm:px-6 lg:px-20 lg:py-24">
        <h2 id="how-title" className="home-title">Your days, arranged for you</h2>
        <ol className="mt-10">
          {STEPS.map((s) => (
            <li key={s.title} className="border-t border-sandstone-300 py-6">
              <h3 className="text-2xl leading-tight text-navy-900">{s.title}</h3>
              <p className="mt-2 max-w-md text-lg text-ink-soft">{s.text}</p>
            </li>
          ))}
        </ol>
        <Link href="/plan" className="solid-button mt-4 self-start">Plan my trip</Link>
      </div>
    </section>
  );
}
