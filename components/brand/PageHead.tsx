// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { ReactNode } from "react";

interface PageHeadProps {
  title: string;
  /** The title in Hindi, above the English. */
  hi?: string;
  /** One or two lines about the page: beside the title when there is room, else under it. */
  children?: ReactNode;
}

/** The title of a plain page: its name over a line of loose stitching. Pages with a world use WorldHead. */
export function PageHead({ title, hi, children }: PageHeadProps) {
  return (
    <div className="flex flex-wrap items-end gap-x-8">
      <div className="board-stand min-w-0">
        <div className="name-board">
          {hi && (
            <p lang="hi" className="text-xl sm:text-2xl">
              {hi}
            </p>
          )}
          <h1 className="text-[clamp(1.9rem,7vw,2.9rem)] leading-[1.02]">{title}</h1>
        </div>
      </div>
      {children && (
        <div className="min-w-0 flex-[1_1_22rem] pt-4 text-lg leading-snug text-ink-soft md:pb-5">
          <div className="max-w-xl">{children}</div>
        </div>
      )}
    </div>
  );
}
