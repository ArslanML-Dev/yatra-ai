// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

"use client";

import { motion, useReducedMotion } from "framer-motion";

/**
 * "Pehle aap" (after you) is Lucknow's famous courtesy line, so the
 * headline leads with it, in the city's own voice.
 */
export function HeroHeadline() {
  const reduced = useReducedMotion();
  const rise = (delay: number) => ({
    initial: reduced ? undefined : { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.8, delay, ease: [0.16, 1, 0.3, 1] as const },
  });

  return (
    <h1 className="no-ornament mt-4 font-display text-[clamp(3rem,8vw,6rem)] leading-[0.95] text-navy-900">
      <motion.span className="block" {...rise(0)}>
        Pehle aap,
      </motion.span>
      <motion.span className="block text-saffron-600" {...rise(0.15)}>
        Lucknow.
      </motion.span>
    </h1>
  );
}
