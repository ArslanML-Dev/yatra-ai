// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/** The product name in Hindi and English. */
export function Wordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span translate="no" className="inline-flex items-baseline gap-2 whitespace-nowrap font-display text-[1.45rem] leading-none">
      <span lang="hi" aria-hidden="true">यात्रा</span>
      <span className={compact ? "hidden min-[420px]:inline" : undefined}>Yatra AI</span>
    </span>
  );
}
