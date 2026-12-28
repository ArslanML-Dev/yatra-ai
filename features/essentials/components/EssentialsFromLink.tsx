"use client";

// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { useSearchParams } from "next/navigation";
import { ESSENTIAL_CATEGORIES } from "@/types/essentials";
import { EssentialsExplorer } from "./EssentialsExplorer";

/** Nearby, opened on the kind of place the link names: /essentials?category=… */
export function EssentialsFromLink() {
  const asked = useSearchParams().get("category");
  const category = ESSENTIAL_CATEGORIES.find((c) => c === asked);
  return <EssentialsExplorer key={category ?? "none"} initialCategory={category} />;
}
