"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const subscribeNever = () => () => {};
const isStandalone = () => window.matchMedia("(display-mode: standalone)").matches;
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);

/**
 * A website can only work offline after it has been opened once with
 * signal. Installing it puts SOS on the home screen, ready with no
 * internet, so we ask early instead of when it's too late.
 */
export function InstallAppCard() {
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const standalone = useSyncExternalStore(subscribeNever, isStandalone, () => false);
  const ios = useSyncExternalStore(subscribeNever, isIos, () => false);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallPromptEvent);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (standalone || installed) {
    return (
      <p className="rounded-2xl border border-leaf-600/30 bg-leaf-600/10 p-4 text-sm font-semibold text-leaf-600">
        ✓ Yatra AI is installed. SOS opens from your home screen even with no internet.
      </p>
    );
  }

  return (
    <section aria-labelledby="install-app" className="rounded-2xl border border-sandstone-200 bg-white p-5">
      <h2 id="install-app" className="font-display text-h4 text-navy-900">
        Keep SOS on your home screen
      </h2>
      <p className="mt-1 text-sm text-ink-soft">
        Install Yatra AI now, while you have signal. This page then opens instantly with no internet, the moment you need it.
      </p>
      {prompt ? (
        <button
          type="button"
          onClick={async () => {
            await prompt.prompt();
            if ((await prompt.userChoice).outcome === "accepted") setInstalled(true);
            setPrompt(null);
          }}
          className="mt-3 min-h-12 rounded-xl bg-navy-900 px-6 font-semibold text-ivory"
        >
          Install app (free, 1 tap)
        </button>
      ) : (
        <p className="mt-3 rounded-xl bg-sandstone-100 p-3 text-sm text-ink">
          {ios ? "In Safari, tap Share, then “Add to Home Screen”." : "Open your browser menu (⋮) and tap “Install app” or “Add to Home screen”."}
        </p>
      )}
    </section>
  );
}
