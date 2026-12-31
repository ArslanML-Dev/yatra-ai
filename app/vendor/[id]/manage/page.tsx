// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { Metadata } from "next";
import { PageHead } from "@/components/brand/PageHead";
import { VendorManage } from "@/features/vendors/VendorManage";

export const metadata: Metadata = { title: "Your business — Yatranama", robots: { index: false }, referrer: "no-referrer" };

export default async function ManagePage({ params }: PageProps<"/vendor/[id]/manage">) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="print:hidden"><PageHead title="Your business" hi="आपका कारोबार" /></div>
      <VendorManage id={(await params).id} />
    </div>
  );
}
