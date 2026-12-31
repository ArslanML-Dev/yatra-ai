// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Metadata } from "next";
import { PageHead } from "@/components/brand/PageHead";
import { WalkDay } from "@/features/walk/WalkDay";

export const metadata: Metadata = { title: "Walk with me — Yatranama", description: "Your day on a map, with the next stop and an SOS text. It opens with no signal once saved." };

export default function WalkPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <PageHead title="Walk with me" hi="साथ चलिए" />
      <WalkDay />
    </div>
  );
}
