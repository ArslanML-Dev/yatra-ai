import type { Metadata } from "next";
import { InstallAppCard } from "@/components/pwa/InstallAppCard";

export const metadata: Metadata = {
  title: "Get the app — Yatra AI",
  description: "Install Yatra AI on your phone, tablet or laptop, or download the Android app.",
};

// Signed with the release key; rebuilt by .github/workflows/android.yml.
const APK_URL = "/downloads/yatra-ai.apk";

export default function AppPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <p className="text-sm font-semibold uppercase tracking-widest text-saffron-600">Get the app</p>
      <h1 className="mt-3 font-display text-[clamp(2.25rem,7vw,3.25rem)] leading-[1.05] text-navy-900">Yatra AI, on every screen</h1>
      <p className="mt-4 text-lg text-ink-soft">
        Your personalised AI travel companion works in any browser, and installs like an app on phones, tablets and laptops. Sign in and your trip follows you everywhere.
      </p>
      <div className="mt-10 flex flex-col gap-5">
        <InstallAppCard variant="app" />
        <section aria-labelledby="android" className="rounded-2xl bg-navy-900 p-6 text-ivory">
          <h2 id="android" className="font-display text-h4">Android app</h2>
          <p className="mt-2 text-ivory/85">
            Prefer a regular app? Download the Android app directly. If your phone asks, allow installing apps from your browser for this one download.
          </p>
          <a href={APK_URL} className="mt-4 inline-flex min-h-12 items-center rounded-xl bg-saffron-600 px-6 font-semibold text-white">
            Download for Android (APK)
          </a>
          <p className="mt-3 text-sm text-ivory/70">Google Play listing coming soon.</p>
        </section>
      </div>
    </div>
  );
}
