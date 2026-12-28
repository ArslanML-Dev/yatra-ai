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
            The same Yatranama, plus one-tap SOS: press once and it texts your people where you are, even without internet.
          </p>
          <a href={APK_URL} className="mt-4 inline-flex min-h-12 items-center rounded-xl bg-saffron-500 px-6 font-semibold text-board-ink">
            Download for Android (APK)
          </a>
          <h3 className="mt-6 font-semibold">Set it up once</h3>
          <ol className="mt-2 list-decimal space-y-2 pl-5 text-ivory/85">
            <li>Open the download. If your phone asks, allow installing apps from your browser. If you have the older app, this one replaces it.</li>
            <li>In the app, open SOS, add your people and press &ldquo;Turn on one-tap SOS&rdquo;. Check the names and allow texts and location.</li>
            <li>Put the red SOS button on your home screen: hold an empty spot, then Widgets, then Yatranama.</li>
          </ol>
          <details className="mt-3">
            <summary className="flex min-h-11 cursor-pointer items-center font-semibold">The phone won&rsquo;t let me allow texts</summary>
            <p className="text-ivory/85">
              Newer Android phones hold this back for apps from outside Google Play. Open your phone&rsquo;s Settings, Apps, Yatranama. Tap the three dots at the top, then &ldquo;Allow restricted settings&rdquo;. Go back to the app and press Allow again.
            </p>
          </details>
          <p className="mt-3 text-ivory/85">SOS texts use your SIM, so you need signal and SMS balance. The app never calls the police for you.</p>
        </section>
      </div>
    </div>
  );
}
