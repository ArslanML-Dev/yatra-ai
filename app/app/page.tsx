import type { Metadata } from "next";
import { InstallAppCard } from "@/components/pwa/InstallAppCard";
import { PageHead } from "@/components/brand/PageHead";

export const metadata: Metadata = {
  title: "Get the app — Yatranama",
  description: "Install Yatranama on your phone, tablet or laptop, or download the Android app.",
};

// Signed with the release key; rebuilt by .github/workflows/android.yml.
const APK_URL = "/downloads/yatra-ai.apk";

export default function AppPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-8 md:py-14">
      <PageHead title="Yatranama, on every screen" hi="यात्रानामा ऐप">
        Your personalised AI travel companion works in any browser, and installs like an app on phones, tablets and laptops. Sign in and your trip follows you everywhere.
      </PageHead>
      <div className="mt-10 flex flex-col gap-5">
        <InstallAppCard variant="app" />
        <section aria-labelledby="android" className="rounded-2xl bg-navy-900 p-6 text-ivory">
          <h2 id="android" className="font-display text-h4">Android app</h2>
          <p className="mt-2 text-ivory/85">
            Prefer a regular app? Download the Android app directly. If your phone asks, allow installing apps from your browser for this one download.
          </p>
          <a href={APK_URL} className="mt-4 inline-flex min-h-12 items-center rounded-xl bg-saffron-500 px-6 font-semibold text-board-ink">
            Download for Android (APK)
          </a>
          <p className="mt-3 text-sm text-ivory/70">Google Play listing coming soon.</p>
        </section>
      </div>
    </div>
  );
}
