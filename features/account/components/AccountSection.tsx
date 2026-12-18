"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import { accountStore, authenticate, signOut } from "../lib/account";

/** Sign up / log in at the top of the account panel. */
export function AccountSection() {
  const account = useSyncExternalStore(accountStore.subscribe, accountStore.get, accountStore.getServer);
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(await authenticate(mode, username, password));
    setBusy(false);
  }

  if (account) {
    return (
      <section aria-label="Your account" className="rounded-2xl bg-navy-900 p-5 text-ivory">
        <p className="text-caption uppercase text-ivory/70">Signed in</p>
        <p className="mt-1 font-display text-h4">@{account.username}</p>
        <p className="mt-2 text-body-sm text-ivory/85">
          Your trip, saved places and preferences save to your account as you go. Log in on any phone to pick up where you left off.
        </p>
        <button type="button" onClick={signOut} className="mt-4 min-h-11 rounded-full border border-ivory/40 px-5 text-sm font-semibold hover:bg-ivory/10">
          Sign out
        </button>
      </section>
    );
  }

  const signup = mode === "signup";
  return (
    <section aria-label="Account" className="rounded-2xl border border-sandstone-200 bg-white p-5">
      <h3 className="font-display text-h4 text-navy-900">{signup ? "Create your free account" : "Welcome back"}</h3>
      <p className="mt-1 text-body-sm text-ink-soft">
        {signup ? "Keep your trip and choices safe and continue on any device." : "Log in to continue where you left off."}
      </p>
      <form onSubmit={submit} className="mt-4 flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm font-medium text-ink">
          Username
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value.toLowerCase())}
            autoComplete="username"
            autoCapitalize="none"
            maxLength={24}
            required
            placeholder="e.g. arslan_travels"
            className="min-h-12 rounded-xl border border-sandstone-300 bg-ivory px-4 font-normal outline-none focus:border-saffron-500"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-ink">
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={signup ? "new-password" : "current-password"}
            minLength={8}
            maxLength={72}
            required
            placeholder="At least 8 characters"
            className="min-h-12 rounded-xl border border-sandstone-300 bg-ivory px-4 font-normal outline-none focus:border-saffron-500"
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className="min-h-12 rounded-xl bg-navy-900 font-semibold text-ivory disabled:opacity-60">
          {busy ? "Please wait…" : signup ? "Create account" : "Log in"}
        </button>
      </form>
      <button
        type="button"
        onClick={() => {
          setMode(signup ? "login" : "signup");
          setError(null);
        }}
        className="mt-3 text-sm font-semibold text-saffron-600 underline-offset-2 hover:underline"
      >
        {signup ? "Already have an account? Log in" : "New here? Create an account"}
      </button>
    </section>
  );
}
