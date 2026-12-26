"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";

const SQUASH = [{ transform: "scale(1)" }, { transform: "scale(1.2, 0.7)" }, { transform: "scale(0.9, 1.12)" }, { transform: "scale(1)" }];
type Theme = "light" | "dark";

/** The saved choice, or the device's own setting. Same rule as the inline script. */
function savedTheme(): Theme {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem("yatra-theme");
  } catch {
    // Storage is blocked: follow the device.
  }
  if (saved === "light" || saved === "dark") return saved;
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

// The theme lives on <html data-theme>, set before first paint by the
// inline script in app/layout.tsx; this reads it as an external store.
function subscribe(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

const getTheme = (): Theme => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

export function ThemeToggle() {
  const theme = useSyncExternalStore<Theme>(subscribe, getTheme, () => "light");
  // When React has to build the page in the browser (a "not found" answer, for
  // one), the inline script never runs. Set the theme before the first paint.
  useLayoutEffect(() => {
    if (!document.documentElement.dataset.theme) document.documentElement.dataset.theme = savedTheme();
  }, []);
  const next: Theme = theme === "dark" ? "light" : "dark";

  function toggle(event: React.MouseEvent<HTMLButtonElement>) {
    // Keyboard users get the change at once; a tap squashes the icon first.
    if (event.detail > 0) event.currentTarget.querySelector("svg")?.animate?.(SQUASH, { duration: 240, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("yatra-theme", next);
    } catch {
      // The choice still applies for this visit.
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${next} mode`}
      data-theme-toggle
      data-tip={next === "dark" ? "Dark mode" : "Light mode"}
      className="flex h-11 w-11 items-center justify-center rounded-full text-navy-900 transition-colors hover:bg-sandstone-100"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="h-5 w-5" aria-hidden="true">
        {theme === "dark" ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </>
        ) : (
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
        )}
      </svg>
    </button>
  );
}
