"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { useId, useState } from "react";
import { MAX_WORDS } from "./words";

const CHOICE = "min-h-11 rounded-lg border border-sandstone-300 bg-white px-4 font-semibold text-navy-900";

/** One question with two answers. A no asks for a few words, since that is what fixes things. */
export function Feedback({ about, question, yes, no, ask }: { about: string; question: string; yes?: string; no: string; ask: string }) {
  const [state, setState] = useState<"ask" | "words" | "sending-yes" | "sending-no" | "done">("ask");
  const [words, setWords] = useState("");
  const [problem, setProblem] = useState("");
  const id = useId();

  async function send(good: boolean) {
    setProblem("");
    setState(good ? "sending-yes" : "sending-no");
    try {
      const res = await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ about, good, words: good ? "" : words }) });
      if (res.ok) return setState("done");
      setProblem(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? "That wasn't saved. Try again in a minute.");
    } catch {
      setProblem("You seem to be offline. Try again when you have signal.");
    }
    setState(good ? "ask" : "words");
  }

  return (
    <section aria-labelledby={id} className="mt-5 max-w-2xl">
      <h2 id={id} className="font-body text-base font-semibold text-ink">{question}</h2>
      {state === "done" ? (
        <p role="status" className="mt-1 text-ink-soft">Thank you. We read every answer.</p>
      ) : state === "words" || state === "sending-no" ? (
        <form
          className="mt-2"
          onSubmit={(e) => {
            e.preventDefault();
            void send(false);
          }}
        >
          <label htmlFor={`${id}-words`} className="text-ink-soft">{ask}</label>
          <textarea id={`${id}-words`} value={words} onChange={(e) => setWords(e.target.value)} maxLength={MAX_WORDS} rows={2} className="mt-1 w-full rounded-lg border border-sandstone-300 bg-white px-3 py-2 text-ink" />
          <button type="submit" disabled={state === "sending-no"} className="mt-2 min-h-11 rounded-lg bg-navy-900 px-5 font-semibold text-ivory disabled:opacity-60">
            {state === "sending-no" ? "Sending" : "Send"}
          </button>
        </form>
      ) : (
        <div className="mt-2 flex flex-wrap gap-3">
          {yes && <button type="button" disabled={state === "sending-yes"} onClick={() => void send(true)} className={CHOICE}>{yes}</button>}
          <button type="button" disabled={state === "sending-yes"} onClick={() => setState("words")} className={CHOICE}>{no}</button>
        </div>
      )}
      {problem && <p role="alert" className="mt-2 text-red-700">{problem}</p>}
    </section>
  );
}
