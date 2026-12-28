import type { Metadata } from "next";
import { LiveTrack } from "@/features/emergency/components/LiveTrack";

export const metadata: Metadata = {
  title: "Live SOS location — Yatranama",
  robots: { index: false, follow: false },
};

export default async function TrackPage({ params }: PageProps<"/track/[id]">) {
  const { id } = await params;
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <LiveTrack id={id} />
    </div>
  );
}
