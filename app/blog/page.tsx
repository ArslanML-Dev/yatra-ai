// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/brand/PageHead";
import { articles, longDay } from "@/lib/blog/topics";
import { todayInIndia } from "@/lib/data/festivals";

export const metadata: Metadata = { title: "Stories — Yatranama", description: "Short guides to Lucknow and India's festivals. A new one every Monday, from places with a source." };
export const revalidate = 3600;

export default function BlogPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <PageHead title="Stories" hi="क़िस्से">Short guides, made from places we have a source for. A new one comes out every Monday.</PageHead>
      <ul className="mt-8 divide-y divide-sandstone-300 border-t-2 border-navy-900">
        {articles(todayInIndia()).map((a) => (
          <li key={a.slug} className="py-6">
            <h2 className="text-3xl leading-tight text-navy-900"><Link href={`/blog/${a.slug}`} className="underline-offset-4 hover:underline">{a.title}</Link></h2>
            <p className="mt-2 max-w-2xl text-lg leading-snug text-ink">{a.intro}</p>
            <time dateTime={a.on} className="mt-2 block text-ink-soft">{longDay(a.on)}</time>
          </li>
        ))}
      </ul>
    </div>
  );
}
