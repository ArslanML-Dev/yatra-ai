"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

const HOLD_MS = 1100;

/**
 * For what can't be taken back. Press and hold until the red fills the
 * button; letting go early cancels. A tap from a screen reader, which can't
 * hold, asks for a second tap instead.
 */
export function HoldButton({ onHeld, children, className, label }: { onHeld: () => void; children: ReactNode; className?: string; label?: string }) {
  const [holding, setHolding] = useState(false);
  const [hint, setHint] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lastPress = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  function start() {
    clearTimeout(timer.current);
    lastPress.current = Date.now();
    setHint(false);
    setHolding(true);
    timer.current = setTimeout(() => {
      setHolding(false);
      onHeld();
    }, HOLD_MS);
  }
  function stop() {
    if (!holding) return;
    clearTimeout(timer.current);
    setHolding(false);
    setHint(true);
  }

  return (
    <button
      type="button"
      aria-label={label && (hint ? `${label}. Hold, or press again, to confirm` : label)}
      onPointerDown={(e) => e.button === 0 && start()}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        if (!e.repeat) start();
      }}
      onKeyUp={stop}
      onBlur={stop}
      onClick={(e) => {
        // No press came before this click: it is from assistive technology.
        if (e.detail !== 0 || Date.now() - lastPress.current < HOLD_MS * 2) return;
        if (hint) onHeld();
        else setHint(true);
      }}
      data-holding={holding || undefined}
      className={cn("hold-button relative select-none overflow-hidden", className)}
    >
      <span>{hint && !holding ? "Hold to confirm" : children}</span>
      <span aria-hidden="true" className="hold-fill absolute inset-0 flex items-center justify-center bg-red-700 text-[#fff]">{holding ? "Keep holding" : ""}</span>
    </button>
  );
}
