import Link from "next/link";
import { SearchPanel } from "@/features/search/components/SearchPanel";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 sm:py-24">
      <p className="font-display text-[clamp(5rem,22vw,9rem)] leading-none text-saffron-500/80" aria-hidden="true">
        404
      </p>
      <h1 className="no-ornament mt-2 font-display text-h2 text-navy-900">This lane doesn&rsquo;t lead anywhere</h1>
      <p className="mt-3 text-body-lg text-ink-soft">
        Even Bhool Bhulaiya has a way out. Search for what you wanted, or head back home.
      </p>
      <div className="mt-8">
        <SearchPanel />
      </div>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/" className="flex min-h-12 items-center rounded-full bg-navy-900 px-6 font-semibold text-ivory">
          Back to home
        </Link>
        <Link href="/explore" className="flex min-h-12 items-center rounded-full border-2 border-navy-900/20 px-6 font-semibold text-navy-900">
          Explore Lucknow
        </Link>
      </div>
    </div>
  );
}
