import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/brand/PageHead";
import { SearchPanel } from "@/features/search/components/SearchPanel";

export const metadata: Metadata = { title: "Page not found — Yatranama" };

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 sm:py-24">
      <PageHead title="You’ve lost your way" hi="रास्ता नहीं मिला">
        This page doesn&rsquo;t exist. The Bhool Bhulaiya would be proud. Search for what you wanted, or head back home.
      </PageHead>
      <div className="mt-8">
        <SearchPanel />
      </div>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/" className="flex min-h-12 items-center rounded-lg bg-navy-900 px-6 font-semibold text-ivory">
          Back to home
        </Link>
        <Link href="/explore" className="flex min-h-12 items-center rounded-lg border-2 border-navy-900/20 px-6 font-semibold text-navy-900">
          Explore Lucknow
        </Link>
      </div>
    </div>
  );
}
