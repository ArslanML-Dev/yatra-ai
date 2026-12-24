// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { ViewTransition, type ReactNode } from "react";
import type { World } from "@/lib/theme/worlds";
import { WORLD_VERSE } from "@/lib/data/lucknow-verses";
import { WIDE_PHOTOS, type WidePhotoName } from "@/lib/data/wide-photos";
import { WidePhoto } from "@/components/ui/WidePhoto";

/** The photo at the top of each world. Pages opened in a hurry, and your own trips, have none. */
const HEAD_PHOTO: Partial<Record<World, WidePhotoName>> = {
  heritage: "la-martiniere",
  parks: "ambedkar",
  river: "gomti",
  culture: "museum",
  travel: "charbagh",
  kids: "lohia",
  stay: "clock-tower",
};

interface WorldHeadProps {
  world: World;
  title: string;
  /** The title in Hindi, above the English. */
  hi: string;
  /** One or two lines about the page. */
  children?: ReactNode;
}

/**
 * The top of a page: its name over one large photo of its own corner of Lucknow.
 * `data-world` also colours the rest of the page, header included.
 */
export function WorldHead({ world, title, hi, children }: WorldHeadProps) {
  const photo = HEAD_PHOTO[world];
  return (
    <section data-world={world} className="world-head">
      <ViewTransition name={`world-${world}`} share="world-morph" default="none">
        <div className="world-scene">
          {photo && <WidePhoto name={photo} priority />}
        </div>
      </ViewTransition>
      <div className="world-title">
        <p lang="hi" className="text-xl sm:text-2xl">{hi}</p>
        <h1 className="mt-1 text-[clamp(2.2rem,6vw,4rem)] leading-[1.02]">{title}</h1>
        {WORLD_VERSE[world] && <p className="world-verse">{WORLD_VERSE[world]}</p>}
        {children && <div className="mt-3 max-w-xl text-lg leading-snug">{children}</div>}
      </div>
      {photo && <p className="world-place">{WIDE_PHOTOS[photo].place}</p>}
    </section>
  );
}
