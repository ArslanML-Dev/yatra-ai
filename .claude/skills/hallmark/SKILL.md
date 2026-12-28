---
name: hallmark
description: Redesign rules that keep content and wiring while changing the look, plus scroll movement, small interactions and responsive layout. Use when redesigning a Yatranama page or adding scroll animation.
---

# Hallmark (short version for Yatranama)

> From https://github.com/Nutlope/hallmark (MIT, see LICENSE). Changed: this is a new, short SKILL.md with five of the
> original reference files. Its themes, linter scripts and pictures are left out, so ignore steps that need them.

1. Read `references/redesign.md` first: every fact, link, form and handler on the page survives the redesign.
2. Yatranama already has its look, Lucknow itself (`docs/product/look-and-feel.md`). Do not pick a new theme.
3. Movement: `references/scroll-choreography.md`. One scroll-driven moment per page (home: the coach; a trip: the train
   on the route). Mark elements for `components/motion/SiteMotion.tsx` instead of writing a new scroll listener.
4. Buttons, cards and forms: `references/microinteractions.md` and `references/interaction-and-states.md`.
5. Phones: `references/responsive.md`.
