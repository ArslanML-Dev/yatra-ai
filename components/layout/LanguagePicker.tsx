"use client";

import { useEffect, useId, useRef, useState } from "react";
import { LANGUAGES, hasTwoVoices, languageFor } from "@/lib/i18n/languages";
import { VOICE_FALLBACK_EVENT, useVoiceKind, useVoiceLanguage, voiceKind, voiceLanguage } from "@/lib/i18n/voice-language";
import { primeSpeech } from "@/features/audio-guide/lib/speak-text";
import { greet, warmGreetings } from "@/features/audio-guide/lib/recorded";
import { Icon } from "@/components/ui/Icon";
import { SITE_TEXT_UNAVAILABLE_EVENT, siteText, startSiteTranslation, useSiteText } from "@/lib/i18n/site-text";

/** Answers a choice of voice by saying hello in it. Runs inside the tap, which lets the browser play sound. */
function sayHello(lang: string) {
  primeSpeech();
  void greet(lang).then(async (said) => {
    if (said) return;
    const [{ phraseIn }, { speakLocalized }] = await Promise.all([import("@/features/transport/directions/navigation"), import("@/features/audio-guide/lib/speak-localized")]);
    if (voiceLanguage.get() === lang) void speakLocalized(phraseIn("hello", "en-IN"), lang, phraseIn("hello", lang), { quick: true });
  });
}

/**
 * The button shows letters, never a microphone: people tapped the old mic
 * icon here expecting to speak.
 *
 * Header picker for the voice language. Place stories, the 3D tour guide
 * and navigation speak in the chosen language. Site text stays in English
 * unless the visitor also turns on "Show site text in this language too".
 * Shows a short note when a voice had to fall back to English.
 */
export function LanguagePicker() {
  const lang = useVoiceLanguage();
  const showSiteText = useSiteText();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const english = lang.startsWith("en");
  const native = languageFor(lang).native;

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const show = (text: string) => {
      setNote(text);
      clearTimeout(timer);
      timer = setTimeout(() => setNote(null), 6000);
    };
    const onFallback = (e: Event) => show(`No ${(e as CustomEvent<string>).detail} voice is available right now, so this is read in English.`);
    const onUnavailable = () => show("Site text can't be translated right now, so the rest stays in English.");
    window.addEventListener(VOICE_FALLBACK_EVENT, onFallback);
    window.addEventListener(SITE_TEXT_UNAVAILABLE_EVENT, onUnavailable);
    return () => {
      window.removeEventListener(VOICE_FALLBACK_EVENT, onFallback);
      window.removeEventListener(SITE_TEXT_UNAVAILABLE_EVENT, onUnavailable);
      clearTimeout(timer);
    };
  }, []);

  // Translate the page only when the visitor opted in and picked a non-English language.
  useEffect(() => {
    if (!showSiteText || english) return;
    return startSiteTranslation(lang);
  }, [showSiteText, english, lang]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (open) warmGreetings(lang);
  }, [open, lang]);

  const kind = useVoiceKind();
  const short = lang.split("-")[0].toUpperCase();

  return (
    <div ref={boxRef} className="relative" translate="no">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        title="Language"
        className="relative flex h-11 min-w-11 items-center justify-center gap-1 rounded-lg px-2 text-sm font-semibold text-navy-900 transition-colors hover:bg-sandstone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron-500"
      >
        <span aria-hidden="true" className="whitespace-nowrap">{english ? <>A <span lang="hi">अ</span></> : short}</span>
        <span className="sr-only">Language: {languageFor(lang).name}</span>
        {showSiteText && !english && <span className="absolute right-1 top-1.5 h-2 w-2 rounded-full bg-saffron-500" aria-hidden="true" />}
      </button>

      {open && (
        <div
          id={panelId}
          className="fixed inset-x-4 top-[4.25rem] z-20 rounded-2xl border border-sandstone-200 bg-ivory p-4 text-left text-navy-900 shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-80"
        >
          <label className="block text-xs font-bold text-ink-soft" htmlFor={`${panelId}-voice`}>
            Voice language
          </label>
          <select
            id={`${panelId}-voice`}
            value={lang}
            onChange={(e) => {
              voiceLanguage.set(e.target.value);
              sayHello(e.target.value);
            }}
            className="mt-1.5 h-11 w-full rounded-xl border border-sandstone-300 bg-transparent px-3 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-saffron-500"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code} lang={l.code}>
                {l.native}
                {l.native !== l.name ? ` · ${l.name}` : ""}
              </option>
            ))}
          </select>

          {hasTwoVoices(lang) ? (
            <div role="group" aria-label="Voice" className="mt-3 flex gap-2">
              {(["woman", "man"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={kind === k}
                  onClick={() => {
                    voiceKind.set(k);
                    sayHello(lang);
                  }}
                  className={`min-h-11 flex-1 rounded-xl px-3 text-sm font-semibold ${kind === k ? "bg-navy-900 text-ivory" : "bg-sandstone-100 text-navy-900 hover:bg-sandstone-200"}`}
                >
                  {k === "woman" ? "Woman's voice" : "Man's voice"}
                </button>
              ))}
            </div>
          ) : (
            <button type="button" onClick={() => sayHello(lang)} className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-sandstone-100 px-3 text-sm font-semibold text-navy-900 hover:bg-sandstone-200">
              <Icon name="sound" /> Voice
            </button>
          )}

          <button
            type="button"
            role="switch"
            aria-checked={showSiteText && !english}
            disabled={english}
            onClick={() => siteText.set(!showSiteText)}
            className="mt-4 flex min-h-11 w-full items-center justify-between gap-3 rounded-xl text-left text-sm font-medium disabled:cursor-not-allowed disabled:opacity-55"
          >
            <span>
              Show site text in {english ? "this language" : native} too
              <span className="mt-0.5 block text-xs font-normal text-ink-soft">
                {english ? "Pick another language above first." : "Off by default. Voices use it either way."}
              </span>
            </span>
            <span
              aria-hidden="true"
              className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${showSiteText && !english ? "bg-saffron-500" : "bg-sandstone-300"}`}
            >
              <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${showSiteText && !english ? "translate-x-5.5" : "translate-x-0.5"}`} />
            </span>
          </button>
        </div>
      )}

      {note && !open && (
        <p role="status" className="absolute right-0 top-12 z-10 w-56 rounded-xl bg-navy-900 px-3 py-2 text-xs text-ivory shadow-lg">
          {note}
        </p>
      )}
    </div>
  );
}
