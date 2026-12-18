import type { Metadata } from "next";
import { EmergencyPanel } from "@/features/emergency/components/EmergencyPanel";

export const metadata: Metadata = {
  title: "Emergency SOS — Yatra AI",
  description: "Call 112, share your live location with trusted contacts and find helplines. Works offline.",
};

export default function SosPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <p className="text-caption font-semibold uppercase text-red-700">Emergency · आपातकाल</p>
      <h1 className="no-ornament mt-2 font-display text-h2 text-navy-900">Get help now</h1>
      <p className="mt-2 text-ink-soft">This page works even without internet once you have opened it.</p>
      <div className="mt-8">
        <EmergencyPanel />
      </div>
    </div>
  );
}
