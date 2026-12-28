// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import Link from "next/link";

const PROMISES = [
  { title: "Nobody pays to be here", text: "Yatra takes no commission, so no hotel, shop or kebab place is shown higher because it paid." },
  { title: "Fares are estimates", text: "You see a fair range before you sit in an auto, so you know when a price is too high." },
  { title: "Photos are real", text: "Every place photo names its source. If we have no photo of a place, we say so with a plain tile.", href: "/credits", link: "See photo credits" },
  { title: "Your trips stay with you", text: "Plans and choices are saved on your device. No advertising cookies.", href: "/privacy", link: "Read the privacy page" },
];

/** What visitors can count on, in plain words. */
export function PlainTalk() {
  return (
    <section aria-labelledby="plain-title" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 md:py-28">
      <h2 id="plain-title" className="home-title">Saaf baat</h2>
      <p className="mt-3 text-lg text-ink-soft">Plain talk about what you see here.</p>
      <ul className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-10">
        {PROMISES.map((p) => (
          <li key={p.title} className="border-t-2 border-navy-900 pt-4">
            <h3 className="text-2xl leading-tight text-navy-900">{p.title}</h3>
            <p className="mt-2 text-lg leading-snug text-ink-soft">{p.text}</p>
            {p.href && <Link href={p.href} className="inline-flex min-h-11 items-center font-semibold text-saffron-600 underline underline-offset-4">{p.link}</Link>}
          </li>
        ))}
      </ul>
    </section>
  );
}
