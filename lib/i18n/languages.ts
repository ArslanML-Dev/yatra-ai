// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

/** Languages for voice search, the place guide and its stories. */
export interface AppLanguage {
  /** BCP 47 code used for speech recognition and the browser voice. */
  code: string;
  /** English name, for prompts. */
  name: string;
  /** Name in its own script, for the picker. */
  native: string;
}

export const LANGUAGES: AppLanguage[] = [
  { code: "en-IN", name: "English", native: "English" },
  { code: "hi-IN", name: "Hindi", native: "हिन्दी" },
  { code: "ur-IN", name: "Urdu", native: "اردو" },
  { code: "bn-IN", name: "Bengali", native: "বাংলা" },
  { code: "pa-IN", name: "Punjabi", native: "ਪੰਜਾਬੀ" },
  { code: "mr-IN", name: "Marathi", native: "मराठी" },
  { code: "gu-IN", name: "Gujarati", native: "ગુજરાતી" },
  { code: "ta-IN", name: "Tamil", native: "தமிழ்" },
  { code: "te-IN", name: "Telugu", native: "తెలుగు" },
  { code: "kn-IN", name: "Kannada", native: "ಕನ್ನಡ" },
  { code: "ml-IN", name: "Malayalam", native: "മലയാളം" },
  { code: "or-IN", name: "Odia", native: "ଓଡ଼ିଆ" },
  { code: "fr-FR", name: "French", native: "Français" },
  { code: "de-DE", name: "German", native: "Deutsch" },
  { code: "es-ES", name: "Spanish", native: "Español" },
  { code: "ja-JP", name: "Japanese", native: "日本語" },
  { code: "ar-SA", name: "Arabic", native: "العربية" },
];

/** Languages whose directions are recorded: public/voice/nav-*.json, made by scripts/voice (record_indic.py makes the last eight). */
export const PHRASE_LANGUAGES = ["en", "hi", "bn", "pa", "mr", "gu", "ta", "te", "kn", "ml"];

/** Languages with a real woman's and a real man's recording, so a visitor can choose. The model's
 * Telugu "man" has a woman's pitch, so Telugu has one voice. Urdu uses the Hindi recordings. */
const TWO_VOICES = new Set([...PHRASE_LANGUAGES.filter((l) => l !== "te"), "ur"]);
export const hasTwoVoices = (lang: string) => TWO_VOICES.has(lang.split("-")[0]);

export const LANGUAGE_CODES = new Set(LANGUAGES.map((l) => l.code));

/** The language for a code, English when unknown. */
export function languageFor(code: string | undefined | null): AppLanguage {
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
}
