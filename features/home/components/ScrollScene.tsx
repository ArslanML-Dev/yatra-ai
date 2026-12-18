// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

"use client";

import { useRef, type ReactNode } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";

/**
 * Scroll-scrubbed entrance: the child grows from a small, tilted card to
 * full size as it scrolls into the middle of the screen, the way product
 * pages reveal a hero shot. Static under reduced motion.
 */
export function ScrollScene({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const scale = useTransform(scrollYProgress, [0, 1], reduced ? [1, 1] : [0.82, 1]);
  const rotateX = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [18, 0]);
  const opacity = useTransform(scrollYProgress, [0, 0.5], reduced ? [1, 1] : [0.2, 1]);
  return (
    <div ref={ref} className={`[perspective:1400px] ${className}`}>
      <motion.div style={{ scale, rotateX, opacity, transformOrigin: "50% 100%" }}>{children}</motion.div>
    </div>
  );
}
