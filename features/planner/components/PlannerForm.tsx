"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Place } from "@/types/place";
import type { UserPreferences } from "@/types/user-preferences";
import { getAIProvider } from "@/lib/providers/provider-registry";
import type { TripPlan } from "@/lib/providers/ai-provider";
import { matchNamedPlaces } from "@/features/planner/nlu/named-place-matcher";
import { useProfile } from "@/features/profile/lib/use-profile";
import { useTrip } from "@/features/itinerary/trip/use-trip";
import { wrapItineraryAsTrip } from "@/features/itinerary/trip/wrap-itinerary";
import { buildItineraryQueryString } from "@/features/itinerary/trip/itinerary-query";
import { FreeTextInput } from "./FreeTextInput";
import { PreferencesSummary } from "./PreferencesSummary";
import { StructuredFallbackForm } from "./StructuredFallbackForm";
import { Button } from "@/components/ui/Button";

const DEFAULT_PREFERENCES: UserPreferences = {
  destinationId: "lucknow",
  days: 3,
  group: "family",
  interests: [],
  pace: "moderate",
  budget: null,
  confidence: "low",
  unresolvedFields: ["days", "group", "interests"],
};

export function PlannerForm({ places, initialText }: { places: Place[]; initialText?: string }) {
  const router = useRouter();
  const { profile, hydrated: profileHydrated } = useProfile();
  const [rawText, setRawText] = useState(initialText ?? "");
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [lockedPlaces, setLockedPlaces] = useState<Place[]>([]);
  const [appliedProfileDefaults, setAppliedProfileDefaults] = useState(false);
  const [interestsError, setInterestsError] = useState<string | undefined>(undefined);
  // The full plan from free text; dropped as soon as the user edits the
  // preferences by hand, so Generate never opens a stale plan.
  const [aiPlan, setAiPlan] = useState<TripPlan | null>(null);
  const [planning, setPlanning] = useState(false);
  const { startTrip } = useTrip();

  // Pre-fills known preferences from a saved local profile, once, the
  // first render after the profile store finishes hydrating — never
  // overwrites the trip itself (no Trip exists yet at this point) and
  // never re-applies after that, so it can't clobber an in-progress
  // edit. Adjusted during render (React's sanctioned pattern for
  // reacting to a dependency becoming ready) rather than in an effect.
  if (profileHydrated && !appliedProfileDefaults) {
    setAppliedProfileDefaults(true);
    if (profile) {
      const p = profile.preferences;
      setPreferences((prev) => ({
        ...prev,
        ...(p.group ? { group: p.group } : {}),
        ...(p.pace ? { pace: p.pace } : {}),
        ...(p.interests && p.interests.length > 0 ? { interests: p.interests } : {}),
        ...(p.walkingTolerance ? { walkingTolerance: p.walkingTolerance } : {}),
        ...(p.foodPreferences ? { foodPreferences: p.foodPreferences } : {}),
      }));
    }
  }

  async function handleParse() {
    if (!rawText.trim() || planning) return;
    setPlanning(true);
    const plan = await getAIProvider().planTrip(rawText, places);
    setPlanning(false);
    if (plan.preferences.interests.length > 0) setInterestsError(undefined);
    setPreferences(plan.preferences);
    setAiPlan(plan);
    setLockedPlaces(matchNamedPlaces(rawText, places));
  }

  // Arriving from the homepage box with ?q=: read the sentence back at once.
  const autoParsed = useRef(false);
  useEffect(() => {
    if (!initialText || autoParsed.current) return;
    autoParsed.current = true;
    void handleParse();
    // handleParse reads the current rawText, which starts as initialText.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialText]);

  function handleGenerate() {
    if (aiPlan) {
      startTrip(wrapItineraryAsTrip(aiPlan.itinerary));
      router.push("/plan/itinerary");
      return;
    }
    if (preferences.interests.length === 0) {
      setInterestsError("Please select at least one interest so we know what to plan around.");
      return;
    }
    setInterestsError(undefined);
    const lockedPlaceIds = lockedPlaces.map((p) => p.id);
    router.push(`/plan/itinerary?${buildItineraryQueryString(preferences, lockedPlaceIds)}`);
  }

  return (
    <div className="flex flex-col gap-6">
      <FreeTextInput value={rawText} onChange={setRawText} onParse={handleParse} pending={planning} />
      <PreferencesSummary preferences={preferences} />
      {aiPlan?.understoodAs && (
        <p className="text-sm text-ink-soft">
          <span className="font-medium text-navy-900">Understood as:</span> {aiPlan.understoodAs}
        </p>
      )}
      {aiPlan?.itinerary.plannedBy === "gemini" && (
        <p className="rounded-2xl bg-saffron-600/10 p-4 text-sm text-navy-900">
          ✨ Gemini drafted a full {aiPlan.itinerary.days.length}-day plan from your words. Changing
          anything below re-plans it with our standard engine instead.
        </p>
      )}
      {lockedPlaces.length > 0 && (
        <div className="rounded-2xl bg-leaf-600/10 p-4 text-sm text-navy-900">
          <p className="font-medium">We&rsquo;ll make sure these are in your trip:</p>
          <p className="mt-1 text-ink-soft">{lockedPlaces.map((p) => p.name).join(", ")}</p>
        </div>
      )}
      <StructuredFallbackForm
        preferences={preferences}
        onChange={(next) => {
          if (next.interests.length > 0) setInterestsError(undefined);
          setPreferences(next);
          setAiPlan(null);
        }}
        interestsError={interestsError}
      />
      <Button onClick={handleGenerate} variant="primary" className="self-start">
        Generate my itinerary
      </Button>
    </div>
  );
}
