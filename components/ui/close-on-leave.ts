// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/** Ref for a <details> used as a menu: a tap elsewhere or Escape closes it, and Escape gives focus back. */
export function closeOnLeave(menu: HTMLDetailsElement | null): (() => void) | undefined {
  if (!menu) return;
  const away = (e: PointerEvent) => {
    if (menu.open && !menu.contains(e.target as Node)) menu.open = false;
  };
  const key = (e: KeyboardEvent) => {
    if (e.key !== "Escape" || !menu.open) return;
    menu.open = false;
    menu.querySelector("summary")?.focus();
  };
  document.addEventListener("pointerdown", away);
  menu.addEventListener("keydown", key);
  return () => {
    document.removeEventListener("pointerdown", away);
    menu.removeEventListener("keydown", key);
  };
}
