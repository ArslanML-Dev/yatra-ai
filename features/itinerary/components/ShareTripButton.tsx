"use client";

import { useEffect, useState } from "react";
import type { Itinerary } from "@/types/itinerary";
import type { Place } from "@/types/place";
import { formatTripAsText, type ShareSummary } from "@/features/itinerary/trip/share-formatter";
import { postAi } from "@/lib/ai/client";
import { renderPoster } from "@/features/itinerary/trip/trip-poster";

const SUMMARY_DEBOUNCE_MS = 2000;

interface ShareTripButtonProps {
  itinerary: Itinerary;
  placesById: Map<string, Place>;
}

export function ShareTripButton({ itinerary, placesById }: ShareTripButtonProps) {
  const [copied, setCopied] = useState(false);
  // Deferred to an effect, not computed inline during render: `navigator`
  // doesn't exist during SSR, and whether `.share` exists can differ
  // between server (never) and client (maybe) — computing this
  // synchronously caused a real, confirmed-via-browser-testing hydration
  // mismatch (server rendered "Copy itinerary", client immediately
  // swapped to "Share my trip"). Starting false and only ever flipping
  // true post-hydration guarantees the first client render matches SSR.
  const [canShare, setCanShare] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCanShare(typeof navigator.share === "function");
  }, []);
  // Auto-written intro + day lines, requested once the plan has been
  // stable for 2 s (edits come in bursts). Server-cached per plan.
  const planKey = JSON.stringify(itinerary.days.map((d) => [d.dayNumber, d.theme, d.slots.map((s) => s.placeId)]));
  const [summary, setSummary] = useState<{ key: string; value: ShareSummary } | null>(null);
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      const value = await postAi<ShareSummary>("/api/ai/share", { itinerary });
      if (!cancelled && value) setSummary({ key: planKey, value });
    }, SUMMARY_DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // planKey is the itinerary's shareable content.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planKey]);
  const text = formatTripAsText(itinerary, placesById, summary?.key === planKey ? summary.value : null);
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;

  const [posterState, setPosterState] = useState<"idle" | "drawing">("idle");

  /** Draws the story-size poster; shares it as an image where the phone allows, else downloads. */
  async function handlePoster() {
    setPosterState("drawing");
    try {
      const css = getComputedStyle(document.documentElement);
      const anek = [css.getPropertyValue("--font-anek"), css.getPropertyValue("--font-anek-hi"), "sans-serif"].map((f) => f.trim()).filter(Boolean).join(", ");
      const fonts = { display: `${css.getPropertyValue("--font-marcellus")}, ${anek}`, body: anek };
      const blob = await renderPoster(itinerary, placesById, summary?.key === planKey ? summary.value : null, fonts);
      const file = new File([blob], "lucknow-trip-poster.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: "My Lucknow trip" });
          return;
        } catch {
          // cancelled: fall back to a download
        }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } finally {
      setPosterState("idle");
    }
  }

  async function handleShare() {
    if (canShare) {
      try {
        await navigator.share({ title: "My Lucknow Trip", text });
        return;
      } catch {
        // user cancelled or share failed — fall through to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // clipboard unavailable — WhatsApp link below still works
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={handleShare}
        className="rounded-lg bg-navy-900 px-5 py-2.5 text-sm font-medium text-ivory transition-colors hover:bg-navy-800"
      >
        {canShare ? "Share my trip" : copied ? "Copied!" : "Copy itinerary"}
      </button>
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="rounded-lg border border-navy-900/20 px-5 py-2.5 text-sm font-medium text-navy-900 transition-colors hover:bg-sandstone-100"
      >
        Share on WhatsApp
      </a>
      <button
        type="button"
        onClick={handlePoster}
        disabled={posterState === "drawing"}
        className="rounded-lg border-2 border-gulabi-500 px-5 py-2.5 text-sm font-semibold text-gulabi-500 transition-colors hover:bg-gulabi-100 disabled:cursor-wait disabled:opacity-60"
      >
        {posterState === "drawing" ? "Drawing…" : "Trip poster"}
      </button>
    </div>
  );
}
