// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { lucknowCuratedProvider } from "./lucknow-curated-provider";
import { leafletMapProvider } from "./leaflet-map-provider";
import { geminiAIProvider } from "./gemini-ai-provider";
import { fallbackEssentialsProvider } from "./fallback-essentials-provider";
import type { PlaceProvider } from "./place-provider";
import type { MapProvider } from "./map-provider";
import type { AIProvider } from "./ai-provider";
import type { EssentialsProvider } from "./essentials-provider";

/**
 * Single place callers ask for a provider. Today every destinationId
 * resolves to the same Lucknow-curated data, but this is the seam where
 * a future multi-city app would branch by destinationId instead.
 */
export function getPlaceProvider(_destinationId: string): PlaceProvider {
  return lucknowCuratedProvider;
}

export function getMapProvider(): MapProvider {
  return leafletMapProvider;
}

/** Gemini-backed, with rule-based fallback built in (see GeminiAIProvider). */
export function getAIProvider(): AIProvider {
  return geminiAIProvider;
}

export function getEssentialsProvider(): EssentialsProvider {
  return fallbackEssentialsProvider;
}
