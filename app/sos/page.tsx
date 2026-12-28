import type { Metadata } from "next";
import { EmergencyPanel } from "@/features/emergency/components/EmergencyPanel";
import { WorldHead } from "@/components/world/WorldHead";

export const metadata: Metadata = {
  title: "Emergency SOS — Yatranama",
  description: "Text your family your location and call the right emergency service. Works offline.",
};

export default function SosPage() {
  return (
    <>
      <WorldHead world="sos" title="Get help now" hi="आपातकाल">
        The SOS button writes to your people. Call 112 for the police.
      </WorldHead>
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <div>
          <EmergencyPanel />
        </div>
      </div>
    </>
  );
}
