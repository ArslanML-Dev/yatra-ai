import type { Metadata } from "next";
import { EmergencyPanel } from "@/features/emergency/components/EmergencyPanel";
import { WorldHead } from "@/components/world/WorldHead";

export const metadata: Metadata = {
  title: "Emergency SOS — Yatranama",
  description: "Tell us what is happening: alert your family with a live-location link and call the right emergency service. Works offline.",
};

export default function SosPage() {
  return (
    <>
      <WorldHead world="sos" title="Get help now" hi="आपातकाल">
        Stay calm. Tap what&rsquo;s happening and we&rsquo;ll help you alert your people and the right service.
      </WorldHead>
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <div>
          <EmergencyPanel />
        </div>
      </div>
    </>
  );
}
