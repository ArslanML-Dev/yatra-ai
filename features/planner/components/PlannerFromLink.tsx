"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { useSearchParams } from "next/navigation";
import type { Place, PlaceCategory } from "@/types/place";
import { PlannerForm } from "./PlannerForm";

const MOODS: PlaceCategory[] = ["heritage", "food", "shopping", "parks", "riverfront_evening", "culture"];

/** The planner, with the sentence or the kind of day the link carries: /plan?q=… or /plan?mood=… */
export function PlannerFromLink({ places }: { places: Place[] }) {
  const link = useSearchParams();
  const text = link.get("q")?.slice(0, 1000);
  const mood = MOODS.find((m) => m === link.get("mood"));
  return <PlannerForm places={places} initialText={text} initialMood={mood} />;
}
