// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { Icon } from "@/components/ui/Icon";
import type { RouteStep } from "./route";
import { signFor } from "./turn-sign";

/** The road sign for one manoeuvre. Decorative: the words beside it say the same. */
export function TurnSign({ step, className }: { step: RouteStep; className: string }) {
  if (step.type === "arrive") return <Icon name="flag" className={className} />;
  const { path, ghost, head, exit } = signFor(step);
  return (
    <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="7" strokeLinejoin="round" aria-hidden="true" className={`shrink-0 ${className}`}>
      {ghost && <path d={ghost} strokeOpacity="0.35" />}
      <path d={path} />
      <path d="M0 0 11 16H-11Z" fill="currentColor" stroke="none" transform={`translate(${head.x} ${head.y}) rotate(${head.angle})`} />
      {exit && (
        <text x="32" y="34.5" textAnchor="middle" fontSize="16" fontWeight="800" fill="currentColor" stroke="none">
          {exit}
        </text>
      )}
    </svg>
  );
}
