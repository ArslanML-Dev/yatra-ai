"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useEffect, useRef, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils/cn";
import { Icon } from "./Icon";

/**
 * Short messages at the bottom of the screen. Use `toast("Stop removed", { undo })`
 * for anything that can be taken back, instead of asking "are you sure?" first.
 * A toast can be pulled down to dismiss; it resists being pulled up.
 */
interface Toast {
  id: number;
  text: string;
  undo?: () => void;
  bad: boolean;
}

const SHOW_MS = 4000;
const UNDO_MS = 8000;
const PULL_AWAY_PX = 36;
const NONE: Toast[] = [];
let toasts: Toast[] = NONE;
let nextId = 1;
const listeners = new Set<() => void>();
const timers = new Map<number, ReturnType<typeof setTimeout>>();

function set(next: Toast[]): void {
  toasts = next;
  listeners.forEach((l) => l());
}

export function dismissToast(id: number): void {
  clearTimeout(timers.get(id));
  timers.delete(id);
  set(toasts.filter((t) => t.id !== id));
}

function startTimer(t: Toast): void {
  clearTimeout(timers.get(t.id));
  timers.set(t.id, setTimeout(() => dismissToast(t.id), t.undo ? UNDO_MS : SHOW_MS));
}

export function toast(text: string, options: { undo?: () => void; bad?: boolean } = {}): void {
  const t: Toast = { id: nextId++, text, undo: options.undo, bad: options.bad ?? false };
  // The two newest are enough; a pile would cover the page.
  toasts.slice(0, -1).forEach((old) => clearTimeout(timers.get(old.id)));
  set([...toasts.slice(-1), t]);
  startTimer(t);
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

function ToastCard({ t }: { t: Toast }) {
  const card = useRef<HTMLDivElement>(null);
  const from = useRef<number | null>(null);
  const moved = useRef(0);

  function move(y: number) {
    if (from.current === null || !card.current) return;
    const d = y - from.current;
    // Down follows the finger; up stretches less and less.
    moved.current = d > 0 ? d : -Math.sqrt(-d) * 1.5;
    card.current.style.transform = `translateY(${moved.current}px)`;
    card.current.style.transition = "none";
  }
  function release() {
    if (from.current === null || !card.current) return;
    from.current = null;
    card.current.style.transition = "";
    if (moved.current > PULL_AWAY_PX) dismissToast(t.id);
    else {
      card.current.style.transform = "";
      startTimer(t);
    }
    moved.current = 0;
  }

  useEffect(() => () => clearTimeout(timers.get(t.id)), [t.id]);

  return (
    <div
      ref={card}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest("button")) return;
        from.current = e.clientY;
        clearTimeout(timers.get(t.id));
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => move(e.clientY)}
      onPointerUp={release}
      onPointerCancel={release}
      onMouseEnter={() => clearTimeout(timers.get(t.id))}
      onMouseLeave={() => startTimer(t)}
      onFocus={() => clearTimeout(timers.get(t.id))}
      onBlur={() => startTimer(t)}
      className={cn("toast pointer-events-auto flex touch-none items-center gap-2 rounded-xl py-1.5 pl-4 pr-1.5 text-base font-semibold shadow-lift", t.bad ? "bg-red-700 text-[#fff]" : "bg-navy-900 text-ivory")}
    >
      <span className="min-w-0 flex-1 py-2">{t.text}</span>
      {t.undo && (
        <button
          type="button"
          onClick={() => {
            t.undo?.();
            dismissToast(t.id);
          }}
          className="min-h-11 rounded-lg px-4 underline underline-offset-4"
        >
          Undo
        </button>
      )}
      <button type="button" aria-label="Dismiss" onClick={() => dismissToast(t.id)} className="grid h-11 w-11 shrink-0 place-items-center rounded-lg">
        <Icon name="close" />
      </button>
    </div>
  );
}

export function Toaster() {
  const shown = useSyncExternalStore(subscribe, () => toasts, () => NONE);
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-[80] mx-auto flex max-w-md flex-col gap-2 lg:bottom-6">
      {shown.map((t) => (
        <ToastCard key={t.id} t={t} />
      ))}
    </div>
  );
}
