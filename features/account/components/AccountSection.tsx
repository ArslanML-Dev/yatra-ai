"use client";

import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { accountStore, authenticate, signOut } from "../lib/account";
import { emailAuth, googleSignInEnabled, signInWithGoogle } from "../lib/supabase-auth";
import { Icon } from "@/components/ui/Icon";

/** Sign up / log in at the top of the account panel. */
/** `compact` (the quick sign-in sheet): Google first, the email form folded behind one tap. */
export function AccountSection({ compact = false }: { compact?: boolean } = {}) {
  const account = useSyncExternalStore(accountStore.subscribe, accountStore.get, accountStore.getServer);
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [method, setMethod] = useState<"email" | "username">("email");
  const [notice, setNotice] = useState<string | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Google appears only once it is switched on for the project, so nobody hits a raw error page.
  const [google, setGoogle] = useState(false);
  const [formOpen, setFormOpen] = useState(!compact);
  useEffect(() => {
    let live = true;
    void googleSignInEnabled().then((on) => live && setGoogle(on));
    return () => {
      live = false;
    };
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    if (method === "email") {
      const result = await emailAuth(mode, username.trim(), password);
      setError(result?.error ?? null);
      setNotice(result?.notice ?? null);
    } else {
      setError(await authenticate(mode, username, password));
    }
    setBusy(false);
  }

  if (account) {
    return (
      <section aria-label="Your account" className="rounded-2xl bg-navy-900 p-5 text-ivory">
        <p className="text-sm text-ivory/70">Signed in</p>
        <p className="mt-1 break-all font-display text-h4">{account.username.includes("@") || account.username.includes(" ") ? account.username : `@${account.username}`}</p>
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
    <section aria-label="Account" className={compact ? "" : "rounded-2xl border border-sandstone-200 bg-white p-5"}>
      <h3 className="font-display text-h4 text-navy-900">{signup ? "Create your free account" : "Welcome back"}</h3>
      <p className="mt-1 text-body-sm text-ink-soft">
        {signup ? "Keep your trip and choices safe and continue on any device." : "Log in to continue where you left off."}
      </p>
      {google && (
        <>
      <button
        type="button"
        onClick={signInWithGoogle}
        className={`mt-4 flex w-full items-center justify-center gap-3 rounded-xl border-2 border-sandstone-300 bg-white font-semibold text-ink transition-colors hover:bg-sandstone-100 ${compact ? "min-h-14 text-lg shadow-soft" : "min-h-12"}`}
      >
        <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
          <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
          <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
          <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
          <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
        </svg>
        Continue with Google
      </button>
      <div className="mt-4 flex items-center gap-3 text-xs font-semibold text-ink-soft">
        <span className="h-px flex-1 bg-sandstone-200" />
        or with
        <span className="h-px flex-1 bg-sandstone-200" />
      </div>
        </>
      )}
      {formOpen || !google ? (
        <>
      <div role="group" aria-label="Sign in with" className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-sandstone-100 p-1">
        {(["email", "username"] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={method === m}
            onClick={() => {
              setMethod(m);
              setUsername("");
              setError(null);
              setNotice(null);
            }}
            className={`min-h-10 rounded-lg text-sm font-semibold ${method === m ? "bg-white text-navy-900 shadow-soft" : "text-ink-soft"}`}
          >
            {m === "email" ? "Email" : "Username"}
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="mt-3 flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm font-medium text-ink">
          {method === "email" ? "Email" : "Username"}
          <input
            type={method === "email" ? "email" : "text"}
            value={username}
            onChange={(e) => setUsername(method === "email" ? e.target.value : e.target.value.toLowerCase())}
            autoComplete={method === "email" ? "email" : "username"}
            autoCapitalize="none"
            maxLength={method === "email" ? 120 : 24}
            required
            placeholder={method === "email" ? "you@example.com" : "e.g. arslan_travels"}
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
        {notice && (
          <p role="status" className="rounded-xl bg-leaf-600/10 p-3 text-sm font-semibold text-leaf-600">
            {notice}
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className="min-h-12 rounded-xl bg-navy-900 font-semibold text-ivory disabled:opacity-60">
          {busy ? "Please wait…" : signup ? "Create account" : "Log in"}
        </button>
      </form>
        </>
      ) : (
        <button
          type="button"
          onClick={() => setFormOpen(true)}
          className="mt-3 min-h-12 w-full rounded-xl border border-navy-900/20 font-semibold text-navy-900 transition-colors hover:bg-sandstone-100"
        >
          <Icon name="mail" /> Continue with email or username
        </button>
      )}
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
