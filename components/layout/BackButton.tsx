"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { parentOf } from "@/lib/nav/sections";

type WithNavigation = Window & { navigation?: { canGoBack: boolean } };

/** Back to the page you came from; when you landed here directly, up one level. */
export function BackButton() {
  const path = usePathname() ?? "/";
  const router = useRouter();
  /** Pages opened since the site loaded, for browsers without the Navigation API. */
  const opened = useRef(-1);
  useEffect(() => {
    opened.current += 1;
  }, [path]);

  if (path === "/") return null;

  function back() {
    const canGoBack = (window as WithNavigation).navigation?.canGoBack ?? opened.current > 0;
    if (canGoBack) router.back();
    else router.push(parentOf(path));
  }

  return (
    <button type="button" onClick={back} aria-label="Go back" data-tip="Back" className="-ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-navy-900 hover:bg-sandstone-100">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true">
        <path d="M19 12H5M11 6l-6 6 6 6" />
      </svg>
    </button>
  );
}
