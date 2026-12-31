"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { useState, type FormEvent } from "react";

const FIELDS = [
  { id: "name", label: "Festival or fair", max: 60, hint: "" },
  { id: "place", label: "Where", max: 60, hint: "Village, town or district" },
  { id: "dates", label: "When", max: 60, hint: "A date, or the usual month" },
  { id: "about", label: "What happens there (if you like)", max: 200, hint: "" },
];

/** Travellers suggest a festival we don't list. */
export function FestivalIdea() {
  const [state, setState] = useState<"open" | "busy" | "done">("open");
  const [wrong, setWrong] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = JSON.stringify(Object.fromEntries(new FormData(e.currentTarget)));
    setState("busy");
    setWrong("");
    const res = await fetch("/api/festivals", { method: "POST", headers: { "Content-Type": "application/json" }, body }).catch(() => null);
    if (res?.ok) return setState("done");
    setWrong(((await res?.json().catch(() => null)) as { error?: string } | null)?.error ?? "You seem to be offline. Try again when you have signal.");
    setState("open");
  }
  if (state === "done") return <p role="status" className="mt-4 text-lg text-ink">Shukriya. We check the dates before it joins the calendar.</p>;
  return (
    <form onSubmit={(e) => void submit(e)} className="mt-4 grid gap-4 sm:grid-cols-2">
      {FIELDS.map((f) => (
        <label key={f.id} className="font-semibold text-navy-900">
          {f.label}
          <input name={f.id} maxLength={f.max} required={f.id !== "about"} placeholder={f.hint} autoComplete="off" className="mt-1 min-h-12 w-full rounded-xl border border-sandstone-300 bg-white px-4 font-normal text-ink" />
        </label>
      ))}
      <div className="sm:col-span-2">
        {wrong && <p role="alert" className="mb-3 font-semibold text-red-700">{wrong}</p>}
        <button type="submit" disabled={state === "busy"} className="min-h-12 rounded-xl bg-navy-900 px-6 text-lg font-semibold text-ivory disabled:opacity-60">{state === "busy" ? "Sending…" : "Suggest it"}</button>
      </div>
    </form>
  );
}
