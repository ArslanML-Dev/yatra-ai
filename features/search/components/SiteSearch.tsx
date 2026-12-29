"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { SearchIcon, SearchPanel } from "./SearchPanel";

/** Typing in a field shouldn't trigger the "/" shortcut. */
function isTypingTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
}

/**
 * The search entry point in the header, on every page. Opens a dialog;
 * "/" or Ctrl/Cmd+K opens it from anywhere on a keyboard. The dialog is
 * portalled to <body> and only mounted while open: inside the header's
 * backdrop-filter, Chromium would not paint it.
 */
export function SiteSearch() {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const shortcut = (event.key === "/" && !isTypingTarget(event.target)) || (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey));
      if (shortcut) {
        event.preventDefault();
        setOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog || dialog.open) return;
    dialog.showModal();
    // showModal focuses the first button (Close); the search box should have it.
    dialog.querySelector<HTMLInputElement>("input[type=search]")?.focus();
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search places, food, hospitals and features"
        aria-keyshortcuts="/ Control+K"
        className="flex h-11 min-w-11 items-center gap-2 rounded-lg border border-sandstone-300 bg-white/70 px-3 text-sm text-ink-soft transition-colors hover:border-saffron-500 md:w-40 md:px-4 lg:w-28 xl:w-40 2xl:w-56"
      >
        <SearchIcon className="h-5 w-5 shrink-0 text-navy-900" />
        <span className="hidden truncate whitespace-nowrap md:inline">Search</span>
        <kbd className="ml-auto hidden rounded border border-sandstone-300 px-1.5 font-mono text-xs md:inline lg:hidden xl:inline">/</kbd>
      </button>
      {open &&
        createPortal(
          <dialog
            ref={dialogRef}
            onClose={() => setOpen(false)}
            onClick={(e) => e.target === e.currentTarget && setOpen(false)}
            aria-label="Search"
            className="unroll m-0 h-dvh max-h-none w-full max-w-none bg-transparent p-0 backdrop:bg-navy-950/60 backdrop:backdrop-blur-sm sm:mx-auto sm:mt-[10vh] sm:h-auto sm:max-w-2xl"
          >
            <div className="h-full bg-ivory p-4 shadow-2xl sm:h-auto sm:rounded-3xl sm:p-6">
              <div className="mb-3 flex items-center justify-between">
                <p className="font-display text-xl text-navy-900">Search</p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="min-h-11 rounded-lg px-3 text-sm font-medium text-ink-soft hover:text-navy-900"
                >
                  Close
                </button>
              </div>
              <SearchPanel onNavigate={() => setOpen(false)} />
            </div>
          </dialog>,
          document.body,
        )}
    </>
  );
}
