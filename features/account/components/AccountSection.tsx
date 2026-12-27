"use client";

import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { accountStore, authenticate, signOut, type SignInFailure } from "../lib/account";
import { emailAuth, googleSignInEnabled, sendResetLink, signInWithGoogle } from "../lib/supabase-auth";
import { AccountSecurity } from "./AccountSecurity";
import { CodeForm } from "./CodeForm";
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
  const [failed, setFailed] = useState<SignInFailure | null>(null);
  const [codeStep, setCodeStep] = useState(false);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  // Google appears only once it is switched on for the project, so nobody hits a raw error page.
  // Null while we ask: the form must not fold away under someone already typing.
  const [google, setGoogle] = useState<boolean | null>(null);
  const [formOpen, setFormOpen] = useState(!compact);
  useEffect(() => {
    let live = true;
    void googleSignInEnabled().then((on) => live && setGoogle(on));
    return () => {
      live = false;
    };
  }, []);

  async function enter(code = ""): Promise<string | null> {
    const result = method === "email" ? await emailAuth(mode, username.trim(), password, code) : await authenticate(mode, username, password, code);
    if (result?.needsCode) setCodeStep(true);
    setNotice(result && "notice" in result ? (result.notice ?? null) : null);
    setFailed(result?.error && !result.needsCode ? { ...result, error: result.error } : null);
    return result?.error ?? null;
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    await enter();
    setBusy(false);
  }

  async function forgot() {
    setNotice(null);
    if (!/^\S+@\S+\.\S+$/.test(username.trim())) {
      setFailed({ error: "Type your email above first, then tap Forgot password.", field: "username" });
      return;
    }
    setBusy(true);
    const { error, notice } = await sendResetLink(username.trim());
    setBusy(false);
    setFailed(error ? { error } : null);
    setNotice(notice ?? null);
  }

  if (account) {
    return (
      <section aria-label="Your account" className="rounded-2xl bg-navy-900 p-5 text-ivory">
        <p className="text-sm text-ivory/70">Signed in</p>
        <p className="mt-1 break-all font-display text-h4">{account.username.includes("@") || account.username.includes(" ") ? account.username : `@${account.username}`}</p>
        <p className="mt-2 text-body-sm text-ivory/85">
          Your trip, saved places and preferences save to your account as you go. Log in on any phone to pick up where you left off.
        </p>
        <AccountSecurity />
        <button type="button" onClick={() => void signOut()} className="mt-4 min-h-11 rounded-lg border border-ivory/40 px-5 text-sm font-semibold hover:bg-ivory/10">
          Sign out
        </button>
      </section>
    );
  }

  if (codeStep) {
    return (
      <section aria-label="Second step" className={compact ? "mt-4" : "rounded-2xl border border-sandstone-200 bg-white p-5"}>
        <h3 className="font-display text-h4 text-navy-900">One more step</h3>
        <CodeForm onCode={enter} />
        <button type="button" onClick={() => setCodeStep(false)} className="mt-2 min-h-11 text-sm font-semibold text-saffron-600 underline-offset-2 hover:underline">
          Use another account
        </button>
      </section>
    );
  }

  const signup = mode === "signup";
  const field = "min-h-12 w-full rounded-xl border bg-ivory px-4 font-normal outline-none focus:border-saffron-500";
  const edge = (name: SignInFailure["field"]) => (failed?.field === name ? "border-red-700" : "border-sandstone-300");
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
        className={`mt-4 flex w-full items-center justify-center gap-3 rounded-xl border border-sandstone-300 bg-white font-semibold text-ink transition-colors hover:bg-sandstone-100 ${compact ? "min-h-14 text-lg shadow-soft" : "min-h-12"}`}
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
      {formOpen || google === false ? (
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
              setFailed(null);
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
            aria-invalid={failed?.field === "username" || undefined}
            aria-describedby={failed ? "sign-in-error" : undefined}
            className={`${field} ${edge("username")}`}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-ink">
          Password
          <span className="relative">
          <input
            type={show ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={signup ? "new-password" : "current-password"}
            minLength={8}
            maxLength={72}
            required
            placeholder="At least 8 characters"
            aria-invalid={failed?.field === "password" || undefined}
            aria-describedby={failed ? "sign-in-error" : undefined}
            className={`${field} pr-20 ${edge("password")}`}
          />
            <button type="button" aria-pressed={show} aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow((v) => !v)} className="absolute inset-y-0 right-1 px-3 text-sm font-semibold text-saffron-600">
              {show ? "Hide" : "Show"}
            </button>
          </span>
        </label>
        {notice && (
          <p role="status" className="rounded-xl bg-leaf-600/10 p-3 text-sm font-semibold text-leaf-600">
            {notice}
          </p>
        )}
        {failed && (
          <p id="sign-in-error" ref={(el) => el?.scrollIntoView({ block: "nearest" })} role="alert" className="text-sm font-semibold text-red-700">
            {failed.error}
          </p>
        )}
        <button type="submit" disabled={busy} className="min-h-12 rounded-xl bg-navy-900 font-semibold text-ivory disabled:opacity-60">
          {busy ? "Please wait…" : signup ? "Create account" : "Log in"}
        </button>
        {!signup && method === "email" && (
          <button type="button" disabled={busy} onClick={() => void forgot()} className="min-h-11 text-sm font-semibold text-saffron-600 underline-offset-2 hover:underline">
            Forgot password?
          </button>
        )}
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
          setFailed(null);
        }}
        className="mt-3 text-sm font-semibold text-saffron-600 underline-offset-2 hover:underline"
      >
        {signup ? "Already have an account? Log in" : "New here? Create an account"}
      </button>
    </section>
  );
}
