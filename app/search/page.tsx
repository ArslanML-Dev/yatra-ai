import type { Metadata } from "next";
import { SearchPanel } from "@/features/search/components/SearchPanel";
import { sanitizeSearchQuery } from "@/lib/security/input";
import { PageHead } from "@/components/brand/PageHead";

export const metadata: Metadata = {
  title: "Search — Yatranama",
  description: "Find any place, food spot, hospital, metro station or feature in Yatranama.",
};

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const { q } = await searchParams;
  const initialQuery = sanitizeSearchQuery(typeof q === "string" ? q : "");

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-14">
      <PageHead title="Search" hi="खोज">
        Places, dishes, petrol pumps, temples, or a whole question. Spelling mistakes are fine, and so is Hindi.
      </PageHead>
      <div className="mt-6">
        <SearchPanel autoFocus initialQuery={initialQuery} />
      </div>
    </div>
  );
}
