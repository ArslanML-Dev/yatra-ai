// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import Link from "next/link";

const STEPS = [
  { title: "Say it", text: "How many days, who is coming, what you like. English, Hindi or Hinglish." },
  { title: "We join the stops", text: "Places near each other go on the same day, with a hotel, the route and the cost." },
  { title: "Change anything", text: "Swap a stop, slow a day down, or start again. It is your trip." },
];

/** How a plan is made, on real Lucknow chikankari: one thread joins the steps as you scroll. */
export function StitchedPlan() {
  return (
    <section aria-labelledby="stitch-title" className="mt-20 md:mt-28">
      <div className="grid lg:grid-cols-[1.1fr_1fr]">
        <div className="chikan min-h-[17rem] lg:min-h-[44rem]" role="img" aria-label="Close view of old chikankari from Lucknow: white flowers stitched on fine muslin" />
        <div className="px-4 py-12 sm:px-6 lg:px-16 lg:py-20">
          <h2 id="stitch-title" className="home-title">A plan is stitched, not listed</h2>
          <div className="relative mt-10 pl-16">
            <svg data-thread viewBox="0 0 48 400" preserveAspectRatio="none" className="absolute bottom-0 left-0 top-2 h-full w-12" fill="none" aria-hidden="true">
              <mask id="thread-pull" maskUnits="userSpaceOnUse" x="0" y="0" width="48" height="400">
                <path data-thread-pull pathLength={1} d={THREAD} stroke="#fff" strokeWidth="12" strokeDasharray="1" />
              </mask>
              <path mask="url(#thread-pull)" d={THREAD} stroke="var(--color-saffron-600)" strokeWidth="2.500" strokeDasharray="9 6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            </svg>
            <ol className="flex flex-col gap-10">
              {STEPS.map((s) => (
                <li key={s.title}>
                  <h3 className="text-2xl leading-tight text-navy-900 md:text-3xl">{s.title}</h3>
                  <p className="mt-2 max-w-md text-lg text-ink-soft">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
          <Link href="/plan" className="mt-10 inline-flex min-h-14 items-center rounded-xl bg-navy-900 px-8 text-lg font-bold text-ivory hover:bg-navy-800">Start my plan</Link>
        </div>
      </div>
    </section>
  );
}

const THREAD = "M24 4C44 40 4 70 24 110S44 170 24 210 4 290 24 320 40 370 14 396";
