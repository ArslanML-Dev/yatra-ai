"use client";

// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { useId, useState } from "react";

interface SuggestBoxProps<T> {
  label: string;
  placeholder: string;
  /** The text in the box; the parent owns it, so "swap" can change it. */
  value: string;
  onText: (text: string) => void;
  find: (text: string) => T[];
  onPick: (item: T) => void;
  keyOf: (item: T) => string;
  titleOf: (item: T) => string;
  noteOf?: (item: T) => string;
}

/** A text box with a short list of matches under it, usable by touch, keyboard and screen reader. */
export function SuggestBox<T>({ label, placeholder, value, onText, find, onPick, keyOf, titleOf, noteOf }: SuggestBoxProps<T>) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const items = open ? find(value) : [];
  const at = Math.min(active, items.length - 1);

  function pick(item: T) {
    setOpen(false);
    onPick(item);
  }

  return (
    <div className="relative min-w-0">
      <label htmlFor={id} className="block font-semibold text-navy-900">
        {label}
      </label>
      <input
        id={id}
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        role="combobox"
        aria-expanded={items.length > 0}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={items.length > 0 ? `${id}-${at}` : undefined}
        onChange={(e) => {
          onText(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={(e) => e.target.select()}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
          if (items.length === 0) return;
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setActive((at + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length);
          }
          if (e.key === "Enter") {
            e.preventDefault();
            pick(items[at]);
          }
        }}
        className="mt-1 min-h-12 w-full rounded-lg border-2 border-navy-900 bg-ivory px-3 text-lg text-ink outline-none placeholder:text-ink-soft focus:border-saffron-600"
      />
      <ul id={`${id}-list`} role="listbox" aria-label={label} hidden={items.length === 0} className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-lg border-2 border-navy-900 bg-white">
        {items.map((item, i) => (
          <li
            key={keyOf(item)}
            id={`${id}-${i}`}
            role="option"
            aria-selected={i === at}
            // Runs before the box loses focus, which would close the list.
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => pick(item)}
            className={`flex min-h-12 cursor-pointer items-center justify-between gap-3 px-3 py-2 ${i === at ? "bg-board text-board-ink" : "text-ink hover:bg-sandstone-100"}`}
          >
            <span className="min-w-0 font-semibold">{titleOf(item)}</span>
            {noteOf && <span className="shrink-0 text-sm">{noteOf(item)}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
