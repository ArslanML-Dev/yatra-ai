// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { readLoves } from "@/lib/db/picks-db";
import { getPlaceProvider } from "@/lib/providers/provider-registry";
import { PlaceDetail } from "@/features/places/components/PlaceDetail";
import { NearbySuggestions } from "@/features/places/components/NearbySuggestions";

type PlacePageProps = {
  params: Promise<{ id: string }>;
};

export async function generateStaticParams() {
  const places = await getPlaceProvider("lucknow").getTripPlaces("lucknow");
  return places.map((place) => ({ id: place.id }));
}

export async function generateMetadata({ params }: PlacePageProps): Promise<Metadata> {
  const { id } = await params;
  const provider = getPlaceProvider("lucknow");
  const place = await provider.getPlaceById(id);
  if (!place) return {};
  return {
    title: `${place.name} — Yatranama`,
    description: place.description,
  };
}

export default async function PlacePage({ params }: PlacePageProps) {
  const { id } = await params;
  const provider = getPlaceProvider("lucknow");
  const place = await provider.getPlaceById(id);

  if (!place) notFound();

  const [nearby, allPlaces] = await Promise.all([
    provider.getNearby(id),
    provider.getAllPlaces("lucknow"),
  ]);

  return (
    <div>
      <PlaceDetail place={place} allPlaces={allPlaces} loves={(await readLoves())[place.id]} />
      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <NearbySuggestions
          origin={place}
          curatedNearby={nearby}
          allPlaces={allPlaces}
          framing="around-this-place"
        />
      </div>
    </div>
  );
}
