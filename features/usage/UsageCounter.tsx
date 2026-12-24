"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { count, countVisit, flushUsage } from "@/lib/usage/browser";
import { placeOf, sectionOf } from "@/lib/usage/events";

/** One of our own API calls that failed, as "api/trains 502", from the browser's timing list. */
function apiFailure(entry: PerformanceResourceTiming): string | null {
  const url = new URL(entry.name, window.location.origin);
  const status = entry.responseStatus ?? 0;
  if (url.origin !== window.location.origin || !url.pathname.startsWith("/api/") || url.pathname === "/api/count") return null;
  return status === 429 || status >= 500 ? `${url.pathname.slice(1)} ${status}` : null;
}

/** Adds page views, visits and errors to the anonymous daily totals (lib/usage). Shows nothing. */
export function UsageCounter() {
  const path = usePathname() ?? "/";

  useEffect(() => {
    const section = sectionOf(path);
    if (!section) return;
    countVisit();
    count("page", section);
    const place = placeOf(path);
    if (place) count("place", place);
  }, [path]);

  useEffect(() => {
    const onError = () => {
      const section = sectionOf(window.location.pathname);
      if (section) count("error", `page ${section}`);
    };
    const onScriptError = (e: ErrorEvent) => {
      // Browser extensions and the harmless ResizeObserver notice are not our errors.
      if (e.filename?.startsWith(window.location.origin) && !e.message.includes("ResizeObserver")) onError();
    };
    const onHide = () => document.visibilityState === "hidden" && flushUsage();
    window.addEventListener("error", onScriptError);
    document.addEventListener("visibilitychange", onHide);
    const observer =
      typeof PerformanceObserver === "undefined"
        ? null
        : new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              const label = apiFailure(entry as PerformanceResourceTiming);
              if (label) count("error", label);
            }
          });
    observer?.observe({ type: "resource" });
    return () => {
      window.removeEventListener("error", onScriptError);
      document.removeEventListener("visibilitychange", onHide);
      observer?.disconnect();
    };
  }, []);

  return null;
}
