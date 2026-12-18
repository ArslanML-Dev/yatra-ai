import type { Metadata } from "next";
import { SearchPanel } from "@/features/search/components/SearchPanel";
import { sanitizeSearchQuery } from "@/lib/security/input";

export const metadata: Metadata = {
  title: "Search — Yatra AI",
  description: "Find any place, food spot, hospital, metro station or feature in Yatra AI.",
};

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const { q } = await searchParams;
  const initialQuery = sanitizeSearchQuery(typeof q === "string" ? q : "");

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-14">
      <h1 className="no-ornament font-display text-h2 text-navy-900">Search</h1>
      <p className="mt-2 text-ink-soft">Type or speak. Spelling mistakes are fine, and so is Hindi.</p>
      <div className="mt-6">
        <SearchPanel autoFocus initialQuery={initialQuery} />
      </div>
    </div>
  );
}
