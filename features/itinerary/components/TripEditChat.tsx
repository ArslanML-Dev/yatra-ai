"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.


import { useState, type FormEvent } from "react";
import type { Place } from "@/types/place";
import { useTravelAgent } from "@/features/planner/agent/use-travel-agent";
import { EDIT_COMMAND_EXAMPLES } from "@/features/planner/nlu/parse-edit-command";
import { MicButton } from "@/components/ui/MicButton";
import { AiStatusBadge } from "@/components/ai/AiStatusBadge";

const RECENT_TURNS_SHOWN = 10;

/**
 * Page-scoped edit surface. Migrated from directly calling
 * parseEditCommand/executeEditIntent to the shared useTravelAgent hook,
 * which runs the verified routeMessage/executeAgentIntent pipeline and
 * reads/writes the global ConversationState.
 */
export function TripEditChat({ allPlaces }: { allPlaces: Place[] }) {
  const { turns, submit } = useTravelAgent(allPlaces);
  const [text, setText] = useState("");
  /** The request being worked on, shown at once. */
  const [pending, setPending] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (pending || !text.trim()) return;
    setPending(text.trim());
    setText("");
    await submit(text);
    setPending(null);
  }

  const recentTurns = turns.slice(-RECENT_TURNS_SHOWN);

  return (
    <div className="rounded-card border border-sandstone-200/70 bg-white p-4 shadow-soft sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-h4 font-display text-navy-900">Adapt my trip</h2>
        <AiStatusBadge />
      </div>
      <p className="mt-1 text-body-sm text-ink-soft">
        Tell it what to change, in English or Hindi. Try &ldquo;swap day 2 lunch for something veg&rdquo; or &ldquo;
        {EDIT_COMMAND_EXAMPLES[3]}&rdquo;.
      </p>
      <form onSubmit={handleSubmit} className="mt-4 flex flex-wrap gap-2 sm:flex-nowrap">
        <label htmlFor="trip-edit-input" className="sr-only">
          Describe a change to your trip
        </label>
        <input
          id="trip-edit-input"
          type="text"
          autoComplete="off"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="What should change?"
          className="min-h-11 w-full min-w-0 rounded-lg border border-sandstone-200 px-4 sm:w-auto sm:flex-1 py-2.5 text-sm outline-none focus-visible:border-saffron-500"
        />
        <MicButton label="Say what to change" onText={setText} />
        <button
          type="submit"
          disabled={pending !== null}
          className="min-h-11 flex-1 rounded-lg bg-navy-900 px-5 sm:flex-none py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-navy-800 disabled:cursor-wait disabled:opacity-60"
        >
          {pending ? "Working…" : "Apply"}
        </button>
      </form>

      {(recentTurns.length > 0 || pending) && (
        <ul className="mt-4 flex flex-col gap-2 text-sm" aria-live="polite">
          {recentTurns.map((turn, i) => (
            <li
              key={i}
              className={
                turn.role === "user"
                  ? "rounded-xl bg-sandstone-100 px-4 py-2.5 text-ink-soft"
                  : "rounded-xl bg-sandstone-100 px-4 py-2.5 text-navy-900"
              }
            >
              {turn.role === "user" ? `“${turn.text}”` : turn.text}
            </li>
          ))}
          {pending && (
            <>
              <li className="rounded-xl bg-sandstone-100 px-4 py-2.5 text-ink-soft">{`“${pending}”`}</li>
              <li className="rounded-xl bg-sandstone-100 px-4 py-2.5 text-navy-900">Changing your trip…</li>
            </>
          )}
        </ul>
      )}
    </div>
  );
}
