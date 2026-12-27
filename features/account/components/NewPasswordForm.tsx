"use client";

import { useState, type FormEvent } from "react";

/** Shown after opening a password reset link. `onSave` returns what went wrong, or null. */
export function NewPasswordForm({ email, onSave }: { email: string; onSave: (password: string) => Promise<string | null> }) {
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(await onSave(password));
    setBusy(false);
  }

  return (
    <>
      <h1 className="font-display text-h3 text-navy-900">Choose a new password</h1>
      <p className="mt-2 break-words text-ink-soft">For {email}. Your other devices will be signed out.</p>
      <form onSubmit={submit} className="mt-5 flex flex-col gap-3 text-left">
        <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
        <label className="flex flex-col gap-1 text-sm font-medium text-ink">
          New password
          <input
            type={show ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            required
            aria-invalid={!!error || undefined}
            aria-describedby={error ? "new-password-error" : undefined}
            className={`min-h-12 w-full rounded-xl border bg-ivory px-4 font-normal ${error ? "border-red-700" : "border-sandstone-300"}`}
          />
        </label>
        <label className="flex min-h-11 items-center gap-2 text-sm text-ink">
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show password
        </label>
        {error && (
          <p id="new-password-error" role="alert" className="text-sm font-semibold text-red-700">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className="min-h-12 rounded-xl bg-navy-900 font-semibold text-ivory disabled:opacity-60">
          {busy ? "Please wait…" : "Save and log in"}
        </button>
      </form>
    </>
  );
}
