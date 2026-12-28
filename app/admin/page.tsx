// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Metadata } from "next";
import { UsageDashboard } from "@/features/usage/UsageDashboard";

export const metadata: Metadata = { title: "Usage — Yatranama", robots: { index: false, follow: false } };

export default function AdminPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <UsageDashboard />
    </div>
  );
}
