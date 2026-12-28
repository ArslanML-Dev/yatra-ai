// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Metadata } from "next";
import { PageHead } from "@/components/brand/PageHead";
import { PickForm } from "@/features/picks/components/PickForm";

export const metadata: Metadata = {
  title: "Add a place you liked — Yatranama",
  description: "Share a food stall, shop, stay or sight with other travellers. One photo and a few words.",
};

export default function AddPickPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-10 sm:px-6">
      <PageHead title="Add a place you liked" hi="अपनी पसंद जोड़ें" />
      <PickForm />
    </div>
  );
}
