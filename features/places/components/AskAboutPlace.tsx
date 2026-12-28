"use client";

import { useState, type FormEvent } from "react";
import { getStory, postAi } from "@/lib/ai/client";
import { AudioGuideControls } from "./AudioGuideControls";
import { AiStatusBadge } from "@/components/ai/AiStatusBadge";
import { LANGUAGES, languageFor } from "@/lib/i18n/languages";
import { useVoiceLanguage, voiceLanguage } from "@/lib/i18n/voice-language";
import { MicButton } from "@/components/ui/MicButton";
import { Icon } from "@/components/ui/Icon";

interface Turn {
  question: string;
  answer: string;
  inData: boolean;
  followUps?: string[];
}

interface Story {
  en: string;
  hi: string | null;
  local?: string;
  fallback?: boolean;
}

const RECENT_TURNS = 6;
const STARTERS = ["Best time to visit?", "How do I get there?", "Good for kids?", "What's nearby to eat?", "How long should I spend?"];

/** A chat with a local guide about this place, grounded in our data, plus a short story. */
export function AskAboutPlace({ placeId, placeName }: { placeId: string; placeName: string }) {
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [asking, setAsking] = useState(false);
  // The header's voice language; changing it here changes it everywhere.
  const lang = useVoiceLanguage();
  const setLang = voiceLanguage.set;
  const [story, setStory] = useState<Story | null>(null);
  const [storyLang, setStoryLang] = useState<"en" | "hi" | "local">("en");
  const [loadingStory, setLoadingStory] = useState(false);
  const [storyFailed, setStoryFailed] = useState(false);

  async function ask(text: string) {
    const q = text.trim();
    if (!q || asking) return;
    setAsking(true);
    setQuestion("");
    setTurns((prev) => [...prev, { question: q, answer: "", inData: true }]);
    const history = turns.slice(-RECENT_TURNS).map((t) => ({ q: t.question, a: t.answer }));
    const res = await postAi<{ answer: string; inData: boolean; followUps?: string[] }>("/api/ai/place", { placeId, question: q, history, lang });
    setTurns((prev) => [
      ...prev.slice(0, -1),
      {
        question: q,
        answer: res?.answer ?? (navigator.onLine ? "The guide is busy just now. Ask again in a minute. Timings, history and how to get there are on this page meanwhile." : "You're offline. Ask again when you have internet."),
        inData: res?.inData ?? false,
        followUps: res?.followUps,
      },
    ]);
    setAsking(false);
  }

  function handleAsk(e: FormEvent) {
    e.preventDefault();
    void ask(question);
  }

  async function handleStory() {
    setLoadingStory(true);
    const result = await getStory<Story>(placeId, lang);
    setStory(result);
    setStoryLang(result?.local ? "local" : lang === "hi-IN" ? "hi" : "en");
    setStoryFailed(!result);
    setLoadingStory(false);
  }

  const last = turns[turns.length - 1];
  const chips = !turns.length ? STARTERS : !asking && last?.followUps?.length ? last.followUps : [];
  const storyText = story && (storyLang === "hi" ? story.hi : storyLang === "local" ? (story.local ?? null) : story.en);
  const storySpeechLang = storyLang === "hi" ? "hi" : storyLang === "local" ? lang.split("-")[0] : "en";

  return (
    <section className="rounded-2xl border border-sandstone-200/70 bg-white p-6">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="font-display text-xl text-navy-900">Ask about {placeName}</h2>
        <AiStatusBadge />
      </div>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-ink-soft">
          Chat with a local guide. Facts come only from our data; if we don&rsquo;t know, the guide says so.
        </p>
        <label className="flex items-center gap-1 text-xs font-semibold text-ink-soft">
          <Icon name="globe" className="h-4 w-4" />
          <span className="sr-only">Guide language</span>
          <select value={lang} onChange={(e) => setLang(e.target.value)} className="min-h-11 rounded-xl border border-sandstone-300 bg-transparent px-3">
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.native}
              </option>
            ))}
          </select>
        </label>
      </div>

      {turns.length > 0 && (
        <ul className="mt-4 flex max-h-[28rem] flex-col gap-3 overflow-y-auto text-sm" aria-live="polite">
          {turns.slice(-RECENT_TURNS).map((turn, i) => (
            <li key={i} className="flex flex-col gap-2">
              <p className="max-w-[85%] self-end rounded-2xl rounded-br-sm bg-navy-900 px-4 py-2 text-ivory">{turn.question}</p>
              <p className={`max-w-[90%] self-start rounded-2xl rounded-bl-sm bg-sandstone-100 px-4 py-2.5 ${turn.inData ? "text-ink" : "text-ink-soft italic"}`}>
                {turn.answer || <span className="animate-pulse">Typing…</span>}
              </p>
            </li>
          ))}
        </ul>
      )}

      {chips.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {chips.map((c) => (
            <button key={c} type="button" onClick={() => void ask(c)} className="min-h-11 rounded-xl border border-sandstone-300 px-3.5 text-sm font-semibold text-navy-900 hover:bg-sandstone-100">
              {c}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={handleAsk} className="mt-4 flex gap-2">
        <label htmlFor="place-question" className="sr-only">
          Your question about {placeName}
        </label>
        <input
          id="place-question"
          type="text"
          autoComplete="off"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask anything… कब जाना सबसे अच्छा है?"
          className="min-w-0 flex-1 min-h-11 rounded-xl border border-sandstone-300 px-4 py-2.5 text-sm outline-none focus-visible:border-saffron-500"
        />
        <MicButton label="Ask by voice" onText={setQuestion} />
        <button
          type="submit"
          disabled={asking}
          className="min-h-11 shrink-0 rounded-xl bg-navy-900 px-5 text-sm font-medium text-ivory transition-colors hover:bg-navy-800 disabled:cursor-wait disabled:opacity-60"
        >
          {asking ? "Asking…" : "Ask"}
        </button>
      </form>

      <div className="mt-6 border-t border-sandstone-100 pt-5">
        {!story ? (
          <button
            type="button"
            onClick={handleStory}
            disabled={loadingStory}
            className="min-h-11 rounded-xl border border-navy-900/20 px-4 py-2 text-sm font-medium text-navy-900 transition-colors hover:bg-sandstone-100 disabled:cursor-wait disabled:opacity-60"
          >
            {loadingStory ? "Getting its story…" : `Read or listen to its story${lang !== "en-IN" && lang !== "hi-IN" ? ` / ${languageFor(lang).native}` : ""}`}
          </button>
        ) : null}
        {!story && storyFailed && (
          <p className="mt-2 text-xs text-ink-soft">The story isn&rsquo;t ready just now. Please try again in a minute.</p>
        )}
        {story && (
          <div>
            <div role="group" aria-label="Story language" className="flex gap-2">
              {(story.local ? (["en", "hi", "local"] as const) : (["en", "hi"] as const)).map((l) => (
                <button
                  key={l}
                  type="button"
                  aria-pressed={storyLang === l}
                  onClick={() => setStoryLang(l)}
                  className={`min-h-11 rounded-xl px-4 text-sm font-medium transition-colors ${
                    storyLang === l ? "bg-navy-900 text-ivory" : "bg-sandstone-100 text-ink-soft hover:bg-sandstone-200"
                  }`}
                >
                  {l === "en" ? "English" : l === "hi" ? "हिन्दी" : languageFor(lang).native}
                </button>
              ))}
            </div>
            <p lang={storySpeechLang} className="mt-3 max-w-prose text-ink-soft">
              {storyText ?? "The Hindi version needs the AI guide, which isn't available right now."}
            </p>
            {storyText && <AudioGuideControls text={storyText} lang={storySpeechLang} english={story?.en} />}
            {story.fallback && (
              <p className="mt-2 text-xs text-ink-soft">The AI guide is busy, so this isn&rsquo;t available in {languageFor(lang).native} right now.</p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
