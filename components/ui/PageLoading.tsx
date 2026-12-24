// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/** Shown the moment a link is tapped, while the server prepares the page. */
export function PageLoading() {
  return (
    <div role="status" className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <span className="sr-only">Opening the page</span>
      <div aria-hidden="true" className="flex animate-pulse flex-col gap-4 motion-reduce:animate-none">
        <div className="h-12 w-2/3 rounded-lg bg-sandstone-200" />
        <div className="h-5 w-full rounded bg-sandstone-200" />
        <div className="h-5 w-4/5 rounded bg-sandstone-200" />
        <div className="mt-6 h-64 rounded-2xl bg-sandstone-200" />
      </div>
    </div>
  );
}
