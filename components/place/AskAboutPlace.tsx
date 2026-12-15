"use client";

import { useState, type FormEvent } from "react";
import { postAi } from "@/lib/ai/client";
import { AudioGuideControls } from "./AudioGuideControls";
import { AiStatusBadge } from "@/components/ai/AiStatusBadge";

interface Turn {
  question: string;
  answer: string;
  inData: boolean;
}

interface Story {
  en: string;
  hi: string | null;
  fallback?: boolean;
}

const RECENT_TURNS = 4;

/** Q&A and a short story, both grounded only in this place's stored data. */
export function AskAboutPlace({ placeId, placeName }: { placeId: string; placeName: string }) {
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [asking, setAsking] = useState(false);
  const [story, setStory] = useState<Story | null>(null);
  const [storyLang, setStoryLang] = useState<"en" | "hi">("en");
  const [loadingStory, setLoadingStory] = useState(false);
  const [storyFailed, setStoryFailed] = useState(false);

  async function handleAsk(e: FormEvent) {
    e.preventDefault();
    const q = question.trim();
    if (!q || asking) return;
    setAsking(true);
    const res = await postAi<{ answer: string; inData: boolean }>("/api/ai/place", { placeId, question: q });
    setTurns((prev) => [
      ...prev,
      { question: q, answer: res?.answer ?? "Couldn't reach the guide — check your connection and try again.", inData: res?.inData ?? false },
    ]);
    setQuestion("");
    setAsking(false);
  }

  async function handleStory() {
    setLoadingStory(true);
    const result = await postAi<Story>("/api/ai/place", { placeId, story: true });
    setStory(result);
    setStoryFailed(!result);
    setLoadingStory(false);
  }

  const storyText = story && (storyLang === "hi" ? story.hi : story.en);

  return (
    <section className="rounded-2xl border border-sandstone-200/70 bg-white p-6">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="font-display text-xl text-navy-900">Ask about {placeName}</h2>
        <AiStatusBadge />
      </div>
      <p className="mt-1 text-sm text-ink-soft">
        Answers use only what we know about this place. If our data doesn&rsquo;t cover it, the guide says so.
      </p>

      <form onSubmit={handleAsk} className="mt-4 flex gap-2">
        <label htmlFor="place-question" className="sr-only">
          Your question about {placeName}
        </label>
        <input
          id="place-question"
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Is it good for kids? कब जाना सबसे अच्छा है?"
          className="min-w-0 flex-1 rounded-full border border-sandstone-200 px-4 py-2.5 text-sm outline-none focus-visible:border-saffron-500"
        />
        <button
          type="submit"
          disabled={asking}
          className="shrink-0 rounded-full bg-navy-900 px-5 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-navy-800 disabled:cursor-wait disabled:opacity-60"
        >
          {asking ? "Asking…" : "Ask"}
        </button>
      </form>

      {turns.length > 0 && (
        <ul className="mt-4 flex flex-col gap-3 text-sm" aria-live="polite">
          {turns.slice(-RECENT_TURNS).map((turn, i) => (
            <li key={i} className="rounded-xl bg-sandstone-100 px-4 py-3">
              <p className="font-medium text-navy-900">{turn.question}</p>
              <p className={`mt-1 ${turn.inData ? "text-ink-soft" : "text-ink-soft/80 italic"}`}>{turn.answer}</p>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-6 border-t border-sandstone-100 pt-5">
        {!story ? (
          <button
            type="button"
            onClick={handleStory}
            disabled={loadingStory}
            className="rounded-full border border-navy-900/20 px-4 py-2 text-sm font-medium text-navy-900 transition-colors hover:bg-sandstone-100 disabled:cursor-wait disabled:opacity-60"
          >
            {loadingStory ? "Writing its story…" : "Read or listen to its story — English / हिन्दी"}
          </button>
        ) : null}
        {!story && storyFailed && (
          <p className="mt-2 text-xs text-ink-soft">Couldn&rsquo;t load the story — check your connection and try again.</p>
        )}
        {story && (
          <div>
            <div role="group" aria-label="Story language" className="flex gap-2">
              {(["en", "hi"] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  aria-pressed={storyLang === lang}
                  onClick={() => setStoryLang(lang)}
                  className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
                    storyLang === lang ? "bg-navy-900 text-ivory" : "bg-sandstone-100 text-ink-soft hover:bg-sandstone-200"
                  }`}
                >
                  {lang === "en" ? "English" : "हिन्दी"}
                </button>
              ))}
            </div>
            <p lang={storyLang} className="mt-3 max-w-prose text-ink-soft">
              {storyText ?? "The Hindi version needs the AI guide, which isn't available right now."}
            </p>
            {storyText && <AudioGuideControls text={storyText} lang={storyLang} />}
            {story.fallback && (
              <p className="mt-2 text-xs text-ink-soft/70">Shown from our stored history — the AI guide is unavailable.</p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
