// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { ReactNode } from "react";

interface PageHeadProps {
  title: string;
  /** The title in Hindi, above the English. */
  hi?: string;
  /** One or two lines about the page, beside the title. */
  children?: ReactNode;
}

/** The title of a plain page: its name in Hindi and English. Pages with a world use WorldHead. */
export function PageHead({ title, hi, children }: PageHeadProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-[auto_1fr]">
      <div className="min-w-0 md:pb-5">
        {hi && (
          <p lang="hi" className="text-xl leading-snug text-ink-soft sm:text-2xl">
            {hi}
          </p>
        )}
        <h1 className="text-[clamp(1.9rem,7vw,2.9rem)] leading-[1.02]">{title}</h1>
      </div>
      {children && (
        <div className="flex flex-col justify-end pt-4 text-lg leading-snug text-ink-soft md:pb-5 md:pl-10 md:pt-0">
          <div className="max-w-xl">{children}</div>
        </div>
      )}
    </div>
  );
}
