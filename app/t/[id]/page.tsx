// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TripSheet } from "@/features/ask/TripSheet";
import { TripGroup } from "@/features/shared/TripGroup";
import { readTrip } from "@/lib/db/shared-db";
import { SITE_URL } from "@/lib/geo/directions-url";

/** Shared by link only: search engines stay out. */
export async function generateMetadata({ params }: PageProps<"/t/[id]">): Promise<Metadata> {
  const trip = await readTrip((await params).id).catch(() => null);
  const title = trip ? `${trip.plan.title} — Yatranama` : "A shared trip — Yatranama";
  return { title, description: trip ? `${trip.plan.days.length} days in ${trip.plan.cities.join(", ")}. Say if you're coming.` : undefined, robots: { index: false } };
}

export default async function SharedTripPage({ params }: PageProps<"/t/[id]">) {
  const { id } = await params;
  const trip = await readTrip(id);
  if (!trip) notFound();
  const link = `${SITE_URL}/t/${id}`;
  const button = "inline-flex min-h-12 items-center rounded-xl border-2 border-navy-900 px-5 text-lg font-semibold text-navy-900";
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <TripSheet trip={trip.plan} />
      <div className="mt-8 flex flex-wrap gap-3 print:hidden">
        <a href={`https://wa.me/?text=${encodeURIComponent(`${trip.plan.title}. Are you coming? ${link}`)}`} target="_blank" rel="noopener noreferrer" className={button}>Send to friends</a>
        <a href={`/t/${id}/pdf`} className={button}>Open the PDF</a>
        <Link href="/ask" className={button}>Make my own</Link>
      </div>
      <TripGroup trip={trip} link={link} />
    </div>
  );
}
