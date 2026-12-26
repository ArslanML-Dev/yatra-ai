"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useId, useState, type FormEvent } from "react";

/** The six-digit code (or a backup code) of two-step sign-in. `onCode` returns an error, or null when it worked. */
export function CodeForm({ onCode, action = "Continue" }: { onCode: (code: string) => Promise<string | null>; action?: string }) {
  const id = useId();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(await onCode(code));
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="mt-3 flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium">The 6-digit code from your authenticator app, or a backup code</label>
      <input
        id={id}
        value={code}
        onChange={(e) => setCode(e.target.value)}
        autoComplete="one-time-code"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={16}
        required
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`min-h-12 rounded-xl border bg-ivory px-4 text-lg tracking-widest text-ink outline-none focus:border-saffron-500 ${error ? "border-red-700" : "border-sandstone-300"}`}
      />
      {error && <p id={`${id}-error`} role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
      <button type="submit" disabled={busy} className="min-h-12 rounded-xl bg-board px-5 font-semibold text-board-ink disabled:opacity-60">
        {busy ? "Checking…" : action}
      </button>
    </form>
  );
}
