// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/brand/PageHead";
import { site } from "@/lib/db/site-db";
import { getPlaceProvider } from "@/lib/providers/provider-registry";

export const metadata: Metadata = { title: "About — Yatranama", description: "What Yatranama is, who makes it, how it is doing right now and how to complain." };
export const revalidate = 600;

interface Numbers { uptime: number | null; checks: number; last: boolean | null; picks: number; trips: number; vendors: number }

export default async function AboutPage() {
  const [n, places] = await Promise.all([
    site<Numbers>("about_numbers", {}, 4000).catch(() => null),
    getPlaceProvider("lucknow").getAllPlaces("lucknow"),
  ]);
  const rows: [string, string | number][] = [
    ["Places", places.length + (n?.picks ?? 0)],
    ...(n ? ([["Trips made in one sentence", n.trips], ["Local businesses", n.vendors], ["Site up, last 30 days", n.uptime === null ? "Counting" : `${n.uptime}%`]] as [string, string | number][]) : []),
  ];
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <PageHead title="About Yatranama" hi="यात्रानामा के बारे में">A personalised AI travel companion for India, starting from Lucknow. Designed and built by Arslan Khan, with help from AI tools.</PageHead>
      <section aria-labelledby="now" className="mt-10">
        <h2 id="now" className="text-3xl text-navy-900">Right now</h2>
        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-4">
          {rows.map(([k, v]) => <div key={k} className="border-t-2 border-navy-900 pt-3"><dt className="text-ink-soft">{k}</dt><dd className="mt-1 text-3xl text-navy-900">{typeof v === "number" ? v.toLocaleString("en-IN") : v}</dd></div>)}
        </dl>
        {n?.last === false && <p role="status" className="mt-4 text-lg text-ink">The last check failed, so parts of the site may be slow.</p>}
        {n && n.checks > 0 && <p className="mt-4 text-ink-soft">The site is checked every 10 minutes.</p>}
      </section>
      <section aria-labelledby="why" className="mt-12 max-w-2xl text-lg leading-relaxed text-ink">
        <h2 id="why" className="text-3xl text-navy-900">What it is for</h2>
        <p className="mt-3">Most guides send everyone to the same ten sights. Yatranama starts with the people who keep a city alive: the embroiderer, the kebab cook, the family tea stall. Then it fits the great monuments around them.</p>
        <p className="mt-3">Travellers add places and back each other&rsquo;s. Small businesses can <Link href="/vendor" className="underline">list themselves</Link> free.</p>
      </section>
      <section id="complaints" aria-labelledby="complain" className="mt-12 max-w-2xl scroll-mt-28 text-lg leading-relaxed text-ink">
        <h2 id="complain" className="text-3xl text-navy-900">Complaints and takedowns</h2>
        <p className="mt-3">Places, photos, reviews and business listings are written by the people who add them. Yatranama hosts them and doesn&rsquo;t write them. If something is wrong, unlawful or about you, tap Report on its page or <a href="https://github.com/ArslanML-Dev/yatra-ai/issues" target="_blank" rel="noopener noreferrer" className="underline">write to us</a>. Arslan Khan, who runs Yatranama, is the grievance officer. Every complaint is read, and anything unlawful is taken down within 36 hours.</p>
        <p className="mt-3">Read the <Link href="/privacy" className="underline">privacy policy</Link> and the <Link href="/terms" className="underline">terms</Link>.</p>
      </section>
    </div>
  );
}
