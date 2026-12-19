// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

"use client";

import { useRef, type ReactNode } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";

// One pointed Awadhi arch, base on the floor, in a 1600 x 1000 wall.
const ARCH = "M680 1000 V640 A240 240 0 0 1 800 432 A240 240 0 0 1 920 640 V1000 Z";
const RECESS = "M640 1000 V628 A280 280 0 0 1 800 386 A280 280 0 0 1 960 628 V1000 Z";
const WALL = "M0 0 H1600 V1000 H0 Z";

/** Small cusps along the inside of the arch, like the scalloped Rumi Darwaza edge. */
const CUSPS = Array.from({ length: 9 }, (_, i) => {
  const t = (i + 1) / 10;
  // Walk up the left arc then down the right one.
  const left = t <= 0.5;
  const u = left ? t * 2 : (1 - t) * 2; // 0 at the springing, 1 at the apex
  const cx = left ? 920 : 680;
  const ang = left ? Math.PI - (Math.PI / 3) * u : (Math.PI / 3) * u;
  return { x: cx + 240 * Math.cos(ang), y: 640 - 240 * Math.sin(ang) };
});

/**
 * The homepage walks you through a gateway. The hero's skyline settles
 * onto a palace wall with one arch in it; as you scroll, you walk towards
 * the arch, it opens past the edges of the screen and the city reel is on
 * the other side. Reduced motion shows the reel with no gateway.
 */
export function GatewayReveal({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  // Start opening as the wall reaches the top of the screen.
  const scale = useTransform(scrollYProgress, [0.3, 0.92], [1, 12], { clamp: true });
  const wallFade = useTransform(scrollYProgress, [0.82, 0.96], [1, 0]);
  const labelFade = useTransform(scrollYProgress, [0.3, 0.45], [1, 0]);
  const photoScale = useTransform(scrollYProgress, [0.3, 1], [1.1, 1]);

  if (reduced) return <>{children}</>;

  return (
    <div ref={ref} className="relative h-[200svh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <motion.div className="h-full w-full" style={{ scale: photoScale }}>
          {children}
        </motion.div>

        <motion.div
          className="pointer-events-none absolute inset-0 z-20 origin-bottom will-change-transform"
          style={{ scale, opacity: wallFade }}
          aria-hidden="true"
        >
          <svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice" className="h-full w-full">
            <defs>
              <pattern id="gate-jaali" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M20 4 L36 20 L20 36 L4 20 Z" fill="none" stroke="#7a3550" strokeWidth="1.2" />
              </pattern>
              <linearGradient id="gate-wall" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#3b1d2c" />
                <stop offset="1" stopColor="#24111b" />
              </linearGradient>
            </defs>
            {/* The wall, with the arch cut through it */}
            <path d={`${WALL} ${ARCH}`} fillRule="evenodd" fill="url(#gate-wall)" />
            <path d={`${WALL} ${RECESS}`} fillRule="evenodd" fill="url(#gate-jaali)" opacity="0.55" />
            {/* Recessed frame and gold edge */}
            <path d={`${RECESS} ${ARCH}`} fillRule="evenodd" fill="#7a3550" />
            <path d={RECESS} fill="none" stroke="#e7b54a" strokeWidth="3" />
            <path d={ARCH} fill="none" stroke="#e7b54a" strokeOpacity="0.7" strokeWidth="1.5" />
            {CUSPS.map((c, i) => (
              <circle key={i} cx={c.x} cy={c.y} r="9" fill="#7a3550" />
            ))}
            {/* Kalash finial over the apex */}
            <path d="M800 330 C786 342 786 358 800 366 C814 358 814 342 800 330 Z M796 366 H804 V386 H796 Z M800 312 V330" fill="#e7b54a" stroke="#e7b54a" strokeWidth="2" />
            {/* Two minarets either side */}
            <path d="M520 1000 V560 H500 V540 L530 470 L560 540 V560 H540 V1000 Z M1060 1000 V560 H1040 V540 L1070 470 L1100 540 V560 H1080 V1000 Z" fill="#2c1520" />
          </svg>
          <motion.p
            style={{ opacity: labelFade }}
            className="absolute inset-x-0 top-[22%] text-center text-xs font-semibold uppercase tracking-[0.35em] text-gold-400 md:text-sm"
          >
            Andar aaiye · Step through the darwaza
          </motion.p>
        </motion.div>
      </div>
    </div>
  );
}
