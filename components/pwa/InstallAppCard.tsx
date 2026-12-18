"use client";

import { useState, useSyncExternalStore } from "react";
import { installStore, isIos, isStandalone, promptInstall, shareApp } from "@/lib/pwa/install";

const subscribeNever = () => () => {};

/**
 * Install and share Yatra AI. On the SOS page it explains why: a website
 * only works offline after it has been opened once with signal, so having
 * the app on the home screen keeps SOS ready with no internet.
 */
export function InstallAppCard({ variant = "sos" }: { variant?: "sos" | "app" }) {
  const { prompt, installed } = useSyncExternalStore(installStore.subscribe, installStore.get, installStore.getServer);
  const standalone = useSyncExternalStore(subscribeNever, isStandalone, () => false);
  const ios = useSyncExternalStore(subscribeNever, isIos, () => false);
  const [shared, setShared] = useState<string | null>(null);

  const done = standalone || installed;
  const share = (
    <button
      type="button"
      onClick={async () => setShared((await shareApp()) === "copied" ? "Link copied" : null)}
      className="min-h-12 rounded-xl border-2 border-navy-900/20 px-5 font-semibold text-navy-900"
    >
      {shared ?? "Share the app"}
    </button>
  );

  if (done && variant === "sos") {
    return (
      <p className="rounded-2xl border border-leaf-600/30 bg-leaf-600/10 p-4 text-sm font-semibold text-leaf-600">
        ✓ Yatra AI is installed. SOS opens from your home screen even with no internet.
      </p>
    );
  }

  return (
    <section aria-labelledby={`install-${variant}`} className="rounded-2xl border border-sandstone-200 bg-white p-5">
      <h2 id={`install-${variant}`} className="font-display text-h4 text-navy-900">
        {variant === "sos" ? "Keep SOS on your home screen" : "Get the Yatra AI app"}
      </h2>
      <p className="mt-1 text-sm text-ink-soft">
        {variant === "sos"
          ? "Install Yatra AI now, while you have signal. This page then opens instantly with no internet, the moment you need it."
          : "Free, no app store needed. Works on Android, iPhone, iPad, Windows and Mac, opens full screen and keeps your trip with you."}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {done ? (
          <span className="flex min-h-12 items-center rounded-xl bg-leaf-600/10 px-5 font-semibold text-leaf-600">✓ Installed</span>
        ) : prompt ? (
          <button type="button" onClick={() => void promptInstall()} className="min-h-12 rounded-xl bg-navy-900 px-6 font-semibold text-ivory">
            Install app (free, 1 tap)
          </button>
        ) : null}
        {share}
      </div>
      {!done && !prompt && (
        <p className="mt-3 rounded-xl bg-sandstone-100 p-3 text-sm text-ink">
          {ios
            ? "On iPhone or iPad: in Safari, tap Share, then “Add to Home Screen”."
            : "Open your browser menu (⋮ or the install icon in the address bar) and choose “Install app” or “Add to Home screen”."}
        </p>
      )}
    </section>
  );
}
