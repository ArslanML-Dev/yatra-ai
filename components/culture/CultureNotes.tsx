// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { World } from "@/lib/theme/worlds";
import { CULTURE_NOTES } from "@/lib/data/lucknow-culture";
import { MOTIF } from "./motifs";

/** Culture that belongs to this page's corner of the city. Sits after the useful part, never before it. */
export function CultureNotes({ world }: { world: World }) {
  const notes = CULTURE_NOTES[world];
  if (!notes) return null;
  return (
    <aside aria-label="Lucknow's culture" className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
      <div className="flex flex-col gap-12 border-t border-sandstone-300 pt-12">
        {notes.map((n) => (
          <section key={n.title} className="grid items-center gap-5 sm:grid-cols-[9rem_1fr] sm:gap-10">
            <svg viewBox="0 0 120 120" className="motif h-28 w-28 sm:h-36 sm:w-36" aria-hidden="true">
              <path data-motif pathLength={1} d={MOTIF[n.motif]} />
            </svg>
            <div>
              <h2 className="text-[clamp(1.7rem,4.6vw,2.5rem)] leading-[1.08] text-navy-900">{n.title}</h2>
              <p className="mt-3 max-w-2xl text-lg text-ink">{n.text}</p>
              <a href={n.source.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-base text-ink-soft underline underline-offset-4">Source: {n.source.name}</a>
            </div>
          </section>
        ))}
      </div>
    </aside>
  );
}
