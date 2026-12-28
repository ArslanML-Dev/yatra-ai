// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import type { RouteStep } from "./route";
import { stepIn } from "./navigation";
import { TurnSign } from "./TurnSign";

/** Every turn of a route in order. `next` is the one coming up; those behind you are left out. */
export function TurnList({ steps, lang, next = 1 }: { steps: RouteStep[]; lang: string; next?: number }) {
  return (
    <ol className="flex flex-col divide-y divide-sandstone-200 text-ink">
      {steps.slice(next).map((step, i) => {
        const line = stepIn(step, lang);
        const km = steps[next + i - 1].km;
        return (
          <li key={next + i} className="flex items-center gap-3 py-2">
            <TurnSign step={step} className="h-9 w-9 text-leaf-600" />
            <span className="min-w-0 flex-1" lang={lang} dir="auto">
              {line.text}
              {line.road && <span className="block text-sm text-ink-soft" lang="en" dir="ltr">{line.road}</span>}
            </span>
            <span className="shrink-0 text-sm tabular-nums text-ink-soft">{km < 1 ? `${Math.max(10, Math.round(km * 100) * 10)} m` : `${km.toFixed(1)} km`}</span>
          </li>
        );
      })}
    </ol>
  );
}
