---
name: yatra-page-check
description: The check every Yatra AI page passes before a merge - photos, icons, copy, narrator, navigation, phone and desktop. Use after changing any page or feature in this repo.
---

# Yatra page check

Load the skill that fits the change, not all of them: `unslop` for looks, `humanizer` for copy, `ui-ux-pro-max` for
usability, `hallmark` for a redesign, the `gsap-*` skills for scroll movement, `impeccable` for the last pass. Then check:

1. **Photos**: the photo shows that exact place. If not, leave `images: []` (the coloured tile appears). A photo of the
   dish needs `dishOnly: true`. Never a photo of another city. Source and licence are filled in for `/credits`.
2. **Icons**: from `components/ui/Icon.tsx` only. No emoji in the interface.
3. **Look**: Lucknow's worlds (`docs/DESIGN_DOCUMENT.md`). Pages open with `WorldHead` (one large photo);
   plain pages use `PageHead`. No curved text, stitched lines, drawn scenes or photos cut into shapes. No gradient text, glow, moving background, card lift on hover, or small capitals above titles.
   Scroll movement goes through `components/motion/SiteMotion.tsx`, and the page must work without it.
4. **Copy**: plain words, one idea per sentence, buttons say what happens.
5. **Voice**: stories use `speakLocalized` (the narrator). Only prompts that can't wait pass `{ quick: true }`.
6. **Finding things**: a new page belongs to one section in `lib/nav/sections.ts`, so tabs and Back work. Prefer adding
   to an existing page over making a new one.
7. **Trip**: nothing is shown as the visitor's trip until they make one.
8. **Search and routing**: use the helpers in `lib/algo` (heap, top-k, Dijkstra, binary search, k-d tree, trie, trigrams) before writing a loop over everything.
9. **Run**: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, then open the page at 375 px and 1280 px, light and dark:
   no sideways scroll, no console errors, tap targets 44 px or more.
