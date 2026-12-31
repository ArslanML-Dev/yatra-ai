// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Metadata } from "next";
import { UsageDashboard } from "@/features/usage/UsageDashboard";
import { allLucknowPlaces } from "@/lib/data";
import { FOUNDER_FIFTY } from "@/lib/data/founder-fifty";

export const metadata: Metadata = { title: "Dashboard — Yatranama", robots: { index: false, follow: false } };

export default function DashboardPage() {
  const names = new Map(allLucknowPlaces.map((p) => [p.id, p.name]));
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <UsageDashboard fifty={FOUNDER_FIFTY.map((id) => ({ id, name: names.get(id) ?? id }))} />
    </div>
  );
}
