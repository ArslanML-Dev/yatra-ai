"use client";

import { useSyncExternalStore } from "react";
import { installStore, isStandalone, promptInstall } from "@/lib/pwa/install";

const subscribeNever = () => () => {};

/** A small "Get the app" button for the header; shown when the browser can install and the header has room for it. */
export function InstallButton() {
  const { prompt } = useSyncExternalStore(installStore.subscribe, installStore.get, installStore.getServer);
  const standalone = useSyncExternalStore(subscribeNever, isStandalone, () => false);
  if (!prompt || standalone) return null;
  return (
    <button
      type="button"
      onClick={() => void promptInstall()}
      className="hidden min-h-11 items-center gap-1.5 rounded-lg border border-navy-900/20 px-4 text-sm font-semibold text-navy-900 transition-colors hover:bg-sandstone-100 2xl:inline-flex"
    >
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
      </svg>
      Get the app
    </button>
  );
}
