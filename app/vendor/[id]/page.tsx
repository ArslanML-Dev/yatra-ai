// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { cache } from "react";
import { PageHead } from "@/components/brand/PageHead";
import { isDeviceId as isId } from "@/lib/db/preferences-db";
import { site } from "@/lib/db/site-db";
import { readVendor } from "@/lib/db/vendors-db";
import { hasPayouts } from "@/lib/pay/razorpay";
import { RateVendor, VendorPay } from "@/features/vendors/VendorPay";
import { kindLabel } from "@/features/vendors/vendor";

const read = cache(async (id: string) => (isId(id) ? readVendor(id) : null));

export async function generateMetadata({ params }: PageProps<"/vendor/[id]">): Promise<Metadata> {
  const v = await read((await params).id).catch(() => null);
  return v ? { title: `${v.name}, ${v.city} — Yatranama`, description: v.about } : { title: "Local business — Yatranama", robots: { index: false } };
}

export default async function VendorPage({ params, searchParams }: PageProps<"/vendor/[id]">) {
  const [{ id }, q] = await Promise.all([params, searchParams]);
  const v = await read(id);
  if (!v) notFound();
  if (q.qr) after(() => site("vendor_scan", { p_id: id }).catch(() => {}));
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <PageHead title={v.name}>{v.about}</PageHead>
      <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3">
        {[1, 2, 3].map((n) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={n} src={`/api/vendors/photo?id=${id}&n=${n}`} alt={`${v.name}, photo ${n} of 3`} className={`aspect-[4/3] w-full rounded-xl bg-sandstone-200 object-cover ${n === 1 ? "col-span-2 md:col-span-1" : ""}`} />
        ))}
      </div>
      <div className="mt-8 grid gap-10 md:grid-cols-2">
        <dl className="grid h-fit grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-lg">
          <dt className="text-ink-soft">What</dt><dd className="text-ink">{kindLabel(v.category)}</dd>
          <dt className="text-ink-soft">Where</dt><dd className="text-ink">{v.city}</dd>
          <dt className="text-ink-soft">Open</dt><dd className="text-ink">{v.hours}</dd>
          <dt className="text-ink-soft">UPI ID</dt><dd translate="no" className="break-all text-ink">{v.vpa}</dd>
          <dt className="text-ink-soft">Stars</dt><dd className="text-ink">{v.stars ? `${v.stars} of 5, from ${v.rated} who paid here` : "None yet"}</dd>
          <dt className="text-ink-soft">Verified</dt><dd className="text-ink">The owner confirmed ₹1 to this UPI ID from their own phone{v.since ? ` on ${new Date(v.since).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}` : ""}.</dd>
        </dl>
        <section aria-labelledby="pay">
          <h2 id="pay" className="mb-3 text-3xl text-navy-900">Pay by UPI</h2>
          <VendorPay id={id} name={v.name} vpa={v.vpa} through={hasPayouts()} />
          {isId(q.paid) && <RateVendor payment={q.paid} />}
        </section>
      </div>
    </div>
  );
}
