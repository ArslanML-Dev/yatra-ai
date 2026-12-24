// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { Metadata } from "next";
import { UsageDashboard } from "@/features/usage/UsageDashboard";

export const metadata: Metadata = { title: "Usage — Yatra AI", robots: { index: false, follow: false } };

export default function AdminPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <UsageDashboard />
    </div>
  );
}
