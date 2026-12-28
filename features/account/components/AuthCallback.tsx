"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { linkAccount } from "../lib/account";
import { emailFromToken, finishAdminSignIn, setNewPassword } from "../lib/supabase-auth";
import { CodeForm } from "./CodeForm";
import { NewPasswordForm } from "./NewPasswordForm";

/** Where Google sign-in, email confirmation and password reset links land. */
export function AuthCallback() {
  const [error, setError] = useState<string | null>(null);
  /** Held while the account asks for its second step; never stored. */
  const [waiting, setWaiting] = useState<string | null>(null);
  /** The token from a password reset link, until the new password is saved. */
  const [resetting, setResetting] = useState<string | null>(null);
  const [wasReset, setWasReset] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    const token = params.get("access_token");
    const failure = params.get("error_description") ?? new URLSearchParams(window.location.search).get("error_description");
    if (!token) {
      queueMicrotask(() => setError(failure ?? "This sign-in link has expired. Please try again."));
      return;
    }
    history.replaceState(null, "", window.location.pathname);
    if (params.get("type") === "recovery") {
      queueMicrotask(() => setResetting(token));
      return;
    }
    if (finishAdminSignIn(token)) return;
    void linkAccount(token, emailFromToken(token)).then((e) => {
      if (e?.needsCode) setWaiting(token);
      else if (e) setError(e.error);
    });
  }, []);

  async function saveNewPassword(token: string, password: string): Promise<string | null> {
    const problem = await setNewPassword(token, password);
    if (problem) return problem;
    setWasReset(true);
    setResetting(null);
    const e = await linkAccount(token, emailFromToken(token), "", true);
    if (e?.needsCode) setWaiting(token);
    else if (e) setError("Your new password is saved. Go back and log in with it.");
    return null;
  }

  if (resetting) return <NewPasswordForm email={emailFromToken(resetting)} onSave={(password) => saveNewPassword(resetting, password)} />;
  if (waiting) {
    return (
      <>
        <h1 className="font-display text-h3 text-navy-900">One more step</h1>
        <div className="mt-4 text-left">
          <CodeForm onCode={async (code) => (await linkAccount(waiting, emailFromToken(waiting), code, wasReset))?.error ?? null} />
        </div>
      </>
    );
  }
  if (error) {
    return (
      <>
        <h1 className="font-display text-h3 text-navy-900">Sign-in didn&rsquo;t finish</h1>
        <p className="mt-3 text-ink-soft">{error}</p>
        <Link href="/" className="mt-6 inline-flex min-h-12 items-center rounded-xl bg-navy-900 px-6 font-semibold text-ivory">Back to Yatranama</Link>
      </>
    );
  }
  return (
    <>
      <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-saffron-500 border-t-transparent" aria-hidden="true" />
      <h1 className="mt-6 font-display text-h3 text-navy-900">Signing you in…</h1>
      <p className="mt-2 text-ink-soft">Loading your trips and saved places.</p>
    </>
  );
}
