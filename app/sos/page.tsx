import type { Metadata } from "next";
import { EmergencyPanel } from "@/features/emergency/components/EmergencyPanel";
import { PageHead } from "@/components/brand/PageHead";

export const metadata: Metadata = {
  title: "Emergency SOS — Yatra AI",
  description: "Tell us what is happening: alert your family with a live-location link and call the right emergency service. Works offline.",
};

export default function SosPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <PageHead title="Get help now" hi="आपातकाल" tone="red">
        Stay calm. Tap what&rsquo;s happening and we&rsquo;ll help you alert your people and the right service.
      </PageHead>
      <div className="mt-8">
        <EmergencyPanel />
      </div>
    </div>
  );
}
