// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { api } from "@/lib/server/api";
import { createLiveToken, userKeyFrom } from "@/lib/ai/gemini";
import { guardApiRequest } from "@/lib/security/api-guard";
import { languageFor } from "@/lib/i18n/languages";

const MODEL = "models/gemini-3.5-transcribe-live";

/** Lucknow words a general speech model tends to miss. */
const VOCABULARY = [
  "Lucknow", "Awadhi", "Nawabi", "Imambara", "Bara Imambara", "Chhota Imambara", "Bhool Bhulaiya", "Rumi Darwaza", "Hazratganj", "Aminabad", "Chowk",
  "Gomti Nagar", "Gomti Riverfront", "Charbagh", "Alambagh", "Kaiserbagh", "Janeshwar Mishra Park", "Ambedkar Park", "Dilkusha Kothi", "La Martiniere",
  "The Residency", "Tunday Kababi", "galouti", "kebab", "biryani", "kulcha nihari", "basket chaat", "Prakash Kulfi", "makhan malai", "chikankari",
];

/**
 * POST { lang } -> { token, setup }. A one-use pass with which the browser
 * sends the microphone straight to Gemini's live transcription, and the first
 * message to send there. The mic falls back to /api/ai/transcribe without it.
 */
export const POST = api("ai/listen", async (request: Request) => {
  const blocked = await guardApiRequest(request);
  if (blocked) return blocked;
  const body = (await request.json().catch(() => null)) as { lang?: unknown } | null;
  const lang = languageFor(typeof body?.lang === "string" ? body.lang : null).code;
  const setup = {
    model: MODEL,
    generationConfig: { responseModalities: ["TEXT"] },
    // People mix languages here, so English and Hindi are always possible.
    inputAudioTranscription: { languageCodes: [...new Set([lang, "en-IN", "hi-IN"])], customVocabulary: VOCABULARY },
  };
  const result = await createLiveToken(userKeyFrom(request), setup);
  if (!result.ok) return Response.json({ error: "Live words unavailable" }, { status: result.reason === "no-key" ? 503 : 502 });
  return Response.json({ token: result.data, setup }, { headers: { "Cache-Control": "no-store" } });
});
