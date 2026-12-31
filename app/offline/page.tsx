import type { Metadata } from "next";
import { EmergencyPanel } from "@/features/emergency/components/EmergencyPanel";

export const metadata: Metadata = { title: "You're offline — Yatranama" };

/**
 * Served by the service worker (public/sw.js) for any page opened without
 * a connection. By design only emergency tools work offline.
 */
export default function OfflinePage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <div role="status" className="rounded-2xl border border-sandstone-300 bg-sandstone-100 px-5 py-4">
        <h1 className="font-body text-lg font-semibold text-navy-900">You&rsquo;re offline</h1>
        <p className="mt-1 text-sm text-ink-soft">
          Plans and search need a connection. The emergency tools below still work, and so does <a href="/walk" className="font-semibold underline underline-offset-4">the day you saved for walking</a>.
        </p>
      </div>
      <div className="mt-8">
        <EmergencyPanel />
      </div>
    </div>
  );
}
