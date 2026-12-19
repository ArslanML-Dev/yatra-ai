"use client";

import { useSyncExternalStore } from "react";
import { accountStore } from "@/features/account/lib/account";
import { openSignIn } from "@/features/account/components/SignInModal";
import { useProfileUI } from "./ProfilePanel";

/** The account button in the header: a person icon, or your initial once signed in. */
export function ProfileTrigger() {
  const { togglePanel } = useProfileUI();
  const account = useSyncExternalStore(accountStore.subscribe, accountStore.get, accountStore.getServer);
  return (
    <button
      type="button"
      onClick={account ? togglePanel : () => openSignIn()}
      aria-label={account ? `Account: ${account.username}` : "Sign in or create an account"}
      title={account ? `@${account.username}` : "Account"}
      className={
        account
          ? "flex h-9 w-9 items-center justify-center rounded-full bg-saffron-600 font-display text-base font-semibold uppercase text-white transition-transform hover:scale-105"
          : "flex h-9 w-9 items-center justify-center rounded-full border border-navy-900/20 text-navy-900 transition-colors hover:bg-sandstone-100"
      }
    >
      {account ? (
        account.username.charAt(0)
      ) : (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
        </svg>
      )}
    </button>
  );
}
