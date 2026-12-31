// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/brand/PageHead";
import { VendorForm } from "@/features/vendors/VendorForm";
import { kindLabel } from "@/features/vendors/vendor";
import { listVendors } from "@/lib/db/vendors-db";

export const metadata: Metadata = {
  title: "Local businesses — Yatranama",
  description: "Stalls, workshops, homestays, guides and drivers you can pay by UPI. List yours free in two minutes.",
};
export const dynamic = "force-dynamic";

export default async function VendorsPage() {
  const vendors = await listVendors();
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <PageHead title="Local businesses" hi="अपने शहर के कारोबार">Stalls, workshops, homestays, guides and drivers. Each one confirmed a ₹1 payment to its own UPI ID before it was shown.</PageHead>
      {vendors && vendors.length > 0 ? (
        <ul className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {vendors.map((v) => (
            <li key={v.id}>
              <Link href={`/vendor/${v.id}`} className="group block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/vendors/photo?id=${v.id}&n=1`} alt="" loading="lazy" className="aspect-[4/3] w-full rounded-xl bg-sandstone-200 object-cover" />
                <h2 className="mt-3 break-words text-2xl leading-tight text-navy-900 underline-offset-4 group-hover:underline">{v.name}</h2>
                <p className="mt-1 text-ink-soft">{kindLabel(v.category)}, {v.city}{v.stars ? `. ${v.stars} stars` : ""}</p>
                <p className="mt-1 text-lg leading-snug text-ink">{v.about}</p>
              </Link>
            </li>
          ))}
        </ul>
      ) : <p className="mt-10 text-xl text-navy-900">No business is listed yet. Yours can be the first.</p>}
      <section aria-labelledby="list" className="mt-16 scroll-mt-28 border-t-2 border-navy-900 pt-5">
        <h2 id="list" className="text-3xl text-navy-900">List your business</h2>
        {vendors ? <VendorForm /> : <p className="mt-3 text-lg text-ink">New listings can&rsquo;t be saved right now. Please come back in a while.</p>}
      </section>
    </div>
  );
}
