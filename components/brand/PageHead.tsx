// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { ReactNode } from "react";

interface PageHeadProps {
  title: string;
  /** The title in Hindi, painted above it as on a real station board. */
  hi?: string;
  /** One or two lines about the page, beside the board. */
  children?: ReactNode;
  tone?: "yellow" | "red";
}

/** Every page opens the way every Indian station does: with its name board. */
export function PageHead({ title, hi, children, tone = "yellow" }: PageHeadProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-[auto_1fr]">
      <div className="board-stand min-w-0">
        <div className="name-board" data-tone={tone}>
          {hi && (
            <p lang="hi" className="text-xl sm:text-2xl">
              {hi}
            </p>
          )}
          <h1 className="text-[clamp(1.9rem,7vw,2.9rem)] leading-[1.02]">{title}</h1>
        </div>
      </div>
      {children && (
        <div className="flex flex-col justify-end pt-4 text-lg leading-snug text-ink-soft md:border-b-[3px] md:border-navy-900 md:pb-5 md:pl-10 md:pt-0">
          <div className="max-w-xl">{children}</div>
        </div>
      )}
    </div>
  );
}
