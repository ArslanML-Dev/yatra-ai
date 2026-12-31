// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHead } from "@/components/brand/PageHead";
import { PlaceImage } from "@/features/places/components/PlaceImage";
import { articles, festivalsOf, longDay } from "@/lib/blog/topics";
import { festivalDates, todayInIndia } from "@/lib/data/festivals";
import { SITE_URL } from "@/lib/geo/directions-url";
import { getPlaceProvider } from "@/lib/providers/provider-registry";

/** Rebuilt hourly, so an article opens on its Monday. */
export const revalidate = 3600;
export const generateStaticParams = () => articles(todayInIndia()).map(({ slug }) => ({ slug }));
const find = (slug: string) => articles(todayInIndia()).find((a) => a.slug === slug);

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const a = find((await params).slug);
  return a ? { title: `${a.title} — Yatranama`, description: a.intro, alternates: { canonical: `/blog/${a.slug}` } } : {};
}

export default async function ArticlePage({ params }: PageProps<"/blog/[slug]">) {
  const a = find((await params).slug);
  if (!a) notFound();
  const all = new Map((await getPlaceProvider("lucknow").getAllPlaces("lucknow")).map((p) => [p.id, p]));
  const places = a.places.flatMap((id) => all.get(id) ?? []);
  const data = { "@context": "https://schema.org", "@type": "Article", headline: a.title, description: a.intro, datePublished: a.on, author: { "@type": "Person", name: "Arslan Khan" }, mainEntityOfPage: `${SITE_URL}/blog/${a.slug}` };
  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
      <PageHead title={a.title}><time dateTime={a.on}>{longDay(a.on)}</time></PageHead>
      <p className="mt-8 text-xl leading-relaxed text-ink">{a.intro}</p>
      {places.map((p) => (
        <section key={p.id} className="mt-10">
          {p.images.length > 0 && <div className="relative mb-4 aspect-[16/9] overflow-hidden rounded-xl"><PlaceImage place={p} sizes="(min-width: 768px) 45rem, 92vw" className="object-cover" /></div>}
          <h2 className="text-3xl leading-tight text-navy-900"><Link href={`/place/${p.id}`} className="underline underline-offset-4">{p.name}</Link></h2>
          <p className="mt-2 text-lg leading-relaxed text-ink">{p.description}</p>
          <p className="mt-1 text-lg leading-relaxed text-ink">{p.whyVisit}</p>
          {p.openingHours && <p className="mt-1 text-ink-soft">{p.openingHours.weekdayText.join(", ")}{p.openingHours.status === "reported" ? ", as reported. Call before you go" : ""}.</p>}
        </section>
      ))}
      {a.month && festivalsOf(a.month).map((f) => (
        <section key={f.name} className="mt-10">
          <h2 className="text-3xl leading-tight text-navy-900">{f.name}</h2>
          <p className="mt-1 font-semibold text-saffron-600">{festivalDates(f)}{f.moves && !f.when ? ", may move" : ""}. {f.place}</p>
          <p className="mt-2 text-lg leading-relaxed text-ink">{f.text}</p>
        </section>
      ))}
      <p className="mt-10 border-l-4 border-saffron-600 pl-4 text-lg leading-relaxed text-navy-900">{a.end}</p>
      <Link href={a.month ? "/festivals" : "/plan"} className="mt-8 inline-flex min-h-12 items-center rounded-xl bg-navy-900 px-6 text-lg font-semibold text-ivory">{a.month ? "See the whole year" : "Plan a day in Lucknow"}</Link>
    </article>
  );
}
