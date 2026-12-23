"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useEffect, useRef, useSyncExternalStore } from "react";
import { accountStore } from "../lib/account";
import { useProfileUI } from "@/features/profile/components/ProfilePanel";
import { AccountSection } from "./AccountSection";
import { Icon } from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-paths";

const PERKS: { icon: IconName; text: string }[] = [
  { icon: "luggage", text: "Your trip and saved places on every device" },
  { icon: "food", text: "Food, pace and budget preferences remembered" },
  { icon: "siren", text: "SOS contacts ready wherever you sign in" },
];

let open = false;
let reason = "";
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Opens the quick sign-in sheet from anywhere, with an optional line saying why. */
export function openSignIn(why = ""): void {
  open = true;
  reason = why;
  emit();
}
function closeSignIn(): void {
  open = false;
  emit();
}

/**
 * One-tap sign-in: a sheet that slides up over the page with "Continue
 * with Google" first and email folded away, instead of a separate account
 * page. Closes on Esc, on the backdrop and as soon as you are signed in.
 */
export function SignInModal() {
  const isOpen = useSyncExternalStore(subscribe, () => open, () => false);
  const account = useSyncExternalStore(accountStore.subscribe, accountStore.get, accountStore.getServer);
  const box = useRef<HTMLDivElement>(null);
  const { open: panelOpen, togglePanel } = useProfileUI();

  useEffect(() => {
    if (isOpen && account) closeSignIn();
  }, [isOpen, account]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeSignIn();
    window.addEventListener("keydown", onKey);
    box.current?.querySelector<HTMLElement>("button")?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen]);

  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center" role="presentation">
      <button type="button" aria-label="Close sign in" onClick={closeSignIn} className="absolute inset-0 bg-navy-950/60 backdrop-blur-sm" />
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-label="Sign in to Yatra AI"
        className="animate-rise relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-sandstone-200 bg-white p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-2xl sm:max-w-md sm:rounded-3xl"
      >
        <button type="button" onClick={closeSignIn} aria-label="Close" className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full text-xl text-white hover:bg-white/15">
          ×
        </button>
        <div className="-mx-6 -mt-6 rounded-t-3xl bg-[linear-gradient(135deg,#0b1626_0%,#1d3557_55%,#e8803a_140%)] px-6 pb-6 pt-7 text-white">
          <p className="font-display text-3xl">यात्रा</p>
          <p className="mt-1 font-display text-xl">Your personalised AI travel companion</p>
          <ul className="mt-4 flex flex-col gap-2 text-sm text-white/90">
            {PERKS.map((p) => (
              <li key={p.text} className="flex items-center gap-2">
                <span aria-hidden="true" className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15"><Icon name={p.icon} className="h-4 w-4" /></span>
                {p.text}
              </li>
            ))}
          </ul>
        </div>
        {reason && <p className="mt-4 rounded-xl bg-saffron-400/10 p-3 text-sm font-semibold text-navy-900">{reason}</p>}
        <AccountSection compact />
        <button
          type="button"
          onClick={() => {
            closeSignIn();
            if (!panelOpen) togglePanel();
          }}
          className="mt-4 w-full text-center text-sm font-semibold text-saffron-600 underline-offset-2 hover:underline"
        >
          Not now: just set my travel preferences
        </button>
        <p className="mt-4 text-center text-xs text-ink-soft">
          By continuing you agree to the <a href="/terms" className="underline">Terms</a> and <a href="/privacy" className="underline">Privacy Policy</a>.
        </p>
      </div>
    </div>
  );
}
