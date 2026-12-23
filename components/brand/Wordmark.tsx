// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/** The product name as a small station board. */
export function Wordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span translate="no" className="inline-flex items-center gap-2 whitespace-nowrap rounded-[3px] bg-board px-2.5 py-1.5 font-display text-xl leading-none text-board-ink shadow-[inset_0_0_0_2px_var(--color-board),inset_0_0_0_3px_var(--color-board-ink)]">
      <span lang="hi" aria-hidden="true" className="relative top-[0.13em] font-bold">यात्रा</span>
      <span className={compact ? "hidden min-[420px]:inline" : undefined}>Yatra AI</span>
    </span>
  );
}
