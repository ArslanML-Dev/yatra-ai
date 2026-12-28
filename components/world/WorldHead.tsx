// Author: ArslanML-Dev
// Project: Yatranama
// Created by Arslan Khan.

import { ViewTransition, type ReactNode } from "react";
import type { World } from "@/lib/theme/worlds";
import type { Place } from "@/types/place";
import { WORLD_VERSE } from "@/lib/data/lucknow-verses";
import { WorldScene } from "./WorldScene";

interface WorldHeadProps {
  world: World;
  title: string;
  /** The title in Hindi, above the English. */
  hi: string;
  /** One or two lines about the page. */
  children?: ReactNode;
  /** Real photos for the scene's windows, plates or frames. */
  places?: Place[];
  /** Travel pages: the picture seen through the arches. */
  view?: string;
}

/**
 * The top of a page: its name, inside its own corner of Lucknow.
 * `data-world` also colours the rest of the page, header included.
 */
export function WorldHead({ world, title, hi, children, places = [], view }: WorldHeadProps) {
  return (
    <section data-world={world} className="world-head">
      <ViewTransition name={`world-${world}`} share="world-morph" default="none">
        <div className="world-scene">
          <WorldScene world={world} places={places} view={view} />
        </div>
      </ViewTransition>
      <div className="world-title">
        <p lang="hi" className="text-xl sm:text-2xl">{hi}</p>
        <h1 className="mt-1 text-[clamp(2.2rem,6vw,4rem)] leading-[1.02]">{title}</h1>
        {WORLD_VERSE[world] && <p className="world-verse">{WORLD_VERSE[world]}</p>}
        {children && <div className="mt-3 max-w-xl text-lg leading-snug">{children}</div>}
      </div>
    </section>
  );
}
