// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import type { World } from "@/lib/theme/worlds";
import type { Place } from "@/types/place";
import { SCALLOPED_ARCH } from "@/features/home/lucknow-shapes";
import { MOTIF } from "@/components/culture/motifs";
import { PlaceImage } from "@/features/places/components/PlaceImage";

/** Rounds so the server and the browser print the same path. */
const r = (n: number) => Math.round(n * 10) / 10;

/** The picture behind a page's title. Decoration only: screen readers skip it. */
export function WorldScene({ world, places }: { world: World; places: Place[] }) {
  return (
    <div className={`scene scene-${world}`} aria-hidden="true">
      {world === "heritage" && <Windows places={places} shape="arch" />}
      {world === "food" && <Windows places={places} shape="plate" />}
      {world === "culture" && <Windows places={places} shape="frame" />}
      {world === "parks" && (
        <>
          <Neem />
          <Windows places={places} shape="leaf" />
          <NeemFront />
        </>
      )}
      {world === "shopping" && <ClothLine />}
      {world === "river" && <Gomti />}
      {world === "travel" && <Charbagh />}
      {world === "kids" && <Kites />}
      {world === "stay" && <Haveli />}
      {world === "nearby" && <Awnings />}
    </div>
  );
}

/** Up to three of the page's own place photos, each cut to the world's shape. */
function Windows({ places, shape }: { places: Place[]; shape: "arch" | "plate" | "frame" | "leaf" }) {
  return (
    <div className="scene-windows">
      {places.slice(0, 3).map((place, i) => (
        <div key={place.id} className={`window window-${shape}`}>
          <div className="window-photo">
            <PlaceImage place={place} sizes="(min-width: 1024px) 320px, 40vw" priority={i === 0} tone="dark" iconSize="sm" />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------- Shopping: chikankari lengths drying on a line ---------- */

const CLOTHS = ["#f4d9dc", "#cfe5da", "#f7e7b4", "#c9dcec", "#e9c3cc", "#fbfaf5"];

function ClothLine() {
  return (
    <div className="cloth-line">
      {CLOTHS.map((dye, i) => (
        <div key={dye} className="cloth" style={{ "--dye": dye, "--at": `${i * 17}%` } as React.CSSProperties} />
      ))}
    </div>
  );
}

/* ---------- Parks: neem sprigs ---------- */

/** One neem sprig: a curved stem with narrow, slightly sickle-shaped leaflets in pairs. */
function sprig(length: number, bend: number, pairs: number) {
  const point = (t: number) => ({ x: t * length, y: bend * t * t });
  const stem = `M0 0Q${r(length / 2)} 0 ${r(length)} ${r(bend)}`;
  const leaves: string[] = [];
  for (let i = 1; i <= pairs; i++) {
    const t = 0.12 + (i / pairs) * 0.84;
    const at = point(t);
    const slope = Math.atan2(2 * bend * t, length);
    const size = length * 0.36 * Math.sin(Math.PI * (0.22 + t * 0.62));
    for (const side of [-1, 1]) {
      const angle = slope + side * (1.02 - t * 0.42);
      const along = (d: number, off: number) =>
        `${r(at.x + Math.cos(angle) * d - Math.sin(angle) * off * side)} ${r(at.y + Math.sin(angle) * d + Math.cos(angle) * off * side)}`;
      leaves.push(`M${along(0, 0)}C${along(size * 0.25, -size * 0.2)} ${along(size * 0.7, -size * 0.14)} ${along(size, size * 0.1)}C${along(size * 0.6, size * 0.12)} ${along(size * 0.25, size * 0.12)} ${along(0, 0)}Z`);
    }
  }
  return { stem, leaves: leaves.join("") };
}

const SPRIG = sprig(300, 90, 9);

function Sprig({ x, y, turn, size, tone }: { x: number; y: number; turn: number; size: number; tone: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`} style={{ color: tone }}>
      <path d={SPRIG.stem} fill="none" stroke="currentColor" strokeWidth="3" />
      <path d={SPRIG.leaves} fill="currentColor" />
    </g>
  );
}

function Neem() {
  return (
    <svg className="neem" viewBox="0 0 700 420" preserveAspectRatio="xMaxYMin slice">
      <Sprig x={720} y={-30} turn={128} size={1.25} tone="#1d5a3b" />
      <Sprig x={560} y={-40} turn={100} size={1.05} tone="#174a31" />
      <Sprig x={730} y={90} turn={158} size={1} tone="#2f7a4c" />
      <Sprig x={690} y={-30} turn={104} size={0.95} tone="#58a05f" />
      <Sprig x={400} y={-30} turn={72} size={0.7} tone="#2a6b45" />
    </svg>
  );
}

/** The nearest sprig hangs in front of the photos. */
function NeemFront() {
  return (
    <svg className="neem neem-front" viewBox="0 0 700 420" preserveAspectRatio="xMaxYMin slice">
      <Sprig x={715} y={-24} turn={132} size={0.62} tone="#8cc46f" />
    </svg>
  );
}

/* ---------- Riverfront: the old arched bridge over the Gomti at dusk ---------- */

/** The bridge's face, with its openings cut out. */
function bridge(arches: number, span: number) {
  let d = `M0 0H${arches * span}V70H0Z`;
  for (let i = 0; i < arches; i++) {
    const x = i * span + 12;
    const w = span - 24;
    d += `M${x} 70V42Q${x + 2} 18 ${x + w / 2} 12Q${x + w - 2} 18 ${x + w} 42V70Z`;
  }
  return d;
}
const BRIDGE = bridge(9, 150);

/** A domed kiosk (chhatri), the piece Lucknow's skyline is made of. */
function chhatri(x: number, base: number, w: number) {
  const top = base - w * 1.5;
  const h = w / 2;
  return (
    `M${r(x - h)} ${base}V${r(top + w * 0.72)}H${r(x - h * 1.25)}V${r(top + w * 0.62)}H${r(x - h * 0.9)}` +
    `C${r(x - h * 1.25)} ${r(top + w * 0.2)} ${r(x - h * 0.35)} ${r(top + w * 0.08)} ${r(x - 1)} ${r(top - w * 0.12)}V${r(top - w * 0.42)}H${r(x + 1)}V${r(top - w * 0.12)}` +
    `C${r(x + h * 0.35)} ${r(top + w * 0.08)} ${r(x + h * 1.25)} ${r(top + w * 0.2)} ${r(x + h * 0.9)} ${r(top + w * 0.62)}H${r(x + h * 1.25)}V${r(top + w * 0.72)}H${r(x + h)}V${base}Z`
  );
}
/** A slim minaret with two balconies and a small dome. */
function minar(x: number, base: number, height: number) {
  const top = base - height;
  return (
    `M${x - 9} ${base}L${x - 6} ${top + 22}H${x - 9}V${top + 17}H${x - 5}C${x - 8} ${top + 8} ${x - 3} ${top + 4} ${x} ${top - 8}` +
    `C${x + 3} ${top + 4} ${x + 8} ${top + 8} ${x + 5} ${top + 17}H${x + 9}V${top + 22}H${x + 6}L${x + 9} ${base}Z` +
    `M${x - 12} ${r(base - height * 0.5)}h24v5h-24Z`
  );
}
const FAR_BANK =
  minar(905, 236, 120) + chhatri(960, 236, 52) + chhatri(1030, 236, 74) + chhatri(1100, 236, 52) + minar(1155, 236, 120) +
  chhatri(640, 236, 34) + chhatri(700, 236, 44) + chhatri(1290, 236, 40) + chhatri(420, 236, 30) + "M0 216h1440v24H0Z";

/** The two fish over the city's gates (see lucknow-culture.ts). In this river they show only in dark mode. */
const TWIN_FISH = MOTIF.fish;

function Gomti() {
  return (
    <svg viewBox="0 0 1440 520" preserveAspectRatio="xMidYMax slice">
      <defs>
        <linearGradient id="g-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#15304a" />
          <stop offset="0.5" stopColor="#3f6b7c" />
          <stop offset="0.82" stopColor="#d99a76" />
          <stop offset="1" stopColor="#f6cf98" />
        </linearGradient>
        <linearGradient id="g-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d9a582" />
          <stop offset="0.3" stopColor="#5b7f8a" />
          <stop offset="1" stopColor="#0f2a3d" />
        </linearGradient>
        <linearGradient id="g-fade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.75" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        {/* Thin gaps that widen towards the viewer turn a mirror image into moving water. */}
        <mask id="g-ripple">
          <rect y="300" width="1440" height="220" fill="url(#g-fade)" />
          {Array.from({ length: 13 }, (_, i) => (
            <rect key={i} y={r(306 + i * 8 + i * i * 0.8)} width="1440" height={r(1.2 + i * 0.55)} fill="#000" />
          ))}
        </mask>
        <g id="g-bank">
          <path d={FAR_BANK} fill="#6e6470" />
          <g transform="translate(45 232)">
            <path d={BRIDGE} fill="#7a3a2e" fillRule="evenodd" />
            <path d="M-20 -9H1370V2H-20Z" fill="#8f4a38" />
            {Array.from({ length: 10 }, (_, i) => (
              <path key={i} d={chhatri(i * 150, -8, 15)} fill="#8f4a38" />
            ))}
          </g>
        </g>
      </defs>
      <rect width="1440" height="302" fill="url(#g-sky)" />
      <circle cx="820" cy="214" r="34" fill="#fff0cf" />
      <use href="#g-bank" />
      <rect y="300" width="1440" height="220" fill="url(#g-water)" />
      <path className="night-fish" d={TWIN_FISH} transform="translate(560 372) scale(0.8)" />
      <g mask="url(#g-ripple)">
        <use href="#g-bank" transform="matrix(1 0 0 -1 0 602)" />
        <ellipse cx="820" cy="392" rx="30" ry="80" fill="#ffe9c2" />
      </g>
    </svg>
  );
}

/* ---------- Travel: Charbagh station's domes in winter fog ---------- */

function skyline(base: number, spots: [number, number][], wall: number) {
  return spots.map(([x, w]) => chhatri(x, base, w)).join("") + `M0 ${base - wall}H1440V520H0Z`;
}
const FAR = skyline(330, [[130, 30], [230, 44], [330, 30], [520, 34], [900, 36], [1090, 34], [1230, 50], [1340, 34]], 6);
const MID = skyline(396, [[70, 44], [180, 60], [290, 44], [620, 40], [1150, 46], [1260, 66], [1370, 46]], 14);
const NEAR = skyline(462, [[560, 50], [640, 76], [724, 50], [800, 58], [880, 100], [960, 58], [1036, 50], [1120, 76], [1200, 50]], 30);

function Charbagh() {
  return (
    <svg viewBox="0 0 1440 520" preserveAspectRatio="xMaxYMax slice" className="fog">
      <circle cx="1130" cy="190" r="46" className="fog-sun" />
      <path d={FAR} className="fog-far" />
      <path d={MID} className="fog-mid" />
      <path d={NEAR} className="fog-near" />
      <path d="M0 438H1440v5H0ZM0 452H1440v2H0Z" className="fog-band" />
      {Array.from({ length: 27 }, (_, i) => (
        <path key={i} d={`M${2 + i * 54} 520V486q0-16 18-23q18 7 18 23v34Z`} className="fog-lamp" />
      ))}
    </svg>
  );
}

/* ---------- Kids: kites over the rooftops ---------- */

const KITES = [
  { x: 1090, y: 150, size: 1.7, turn: 18, a: "#d9344a", b: "#fff4dc" },
  { x: 830, y: 96, size: 0.95, turn: -14, a: "#f2a541", b: "#1f7a5a" },
  { x: 1310, y: 280, size: 1.05, turn: 30, a: "#1f7a5a", b: "#f7d56b" },
  { x: 890, y: 300, size: 0.75, turn: 8, a: "#6b3f8f", b: "#f3b6c2" },
  { x: 1290, y: 70, size: 0.55, turn: -20, a: "#fff4dc", b: "#d9344a" },
];

function Kites() {
  return (
    <svg viewBox="0 0 1440 520" preserveAspectRatio="xMaxYMid slice">
      {KITES.map((k) => (
        <g key={k.x}>
          <path d={`M${k.x} ${k.y}Q${k.x - 40} ${k.y + 230} ${k.x - 330} 540`} fill="none" stroke="#fff" strokeOpacity="0.75" strokeWidth="1.5" />
          <g transform={`translate(${k.x} ${k.y}) rotate(${k.turn}) scale(${k.size})`}>
            <path d="M0-62L58 0 0 62-58 0Z" fill={k.a} />
            <path d="M0-62L58 0H-58Z" fill={k.b} />
            <circle cy="-20" r="11" fill={k.a} />
            <path d="M0-62V62M-58 0Q0-46 58 0" fill="none" stroke="#3a2a1c" strokeWidth="2" />
            <path d="M0 58l-13 24h26Z" fill={k.b} />
          </g>
        </g>
      ))}
    </svg>
  );
}

/* ---------- Hotels: a haveli's windows after dark ---------- */

function Haveli() {
  return (
    <svg viewBox="0 0 1440 520" preserveAspectRatio="xMaxYMid slice">
      <defs>
        <linearGradient id="h-lit" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c9762b" />
          <stop offset="0.65" stopColor="#f6c273" />
          <stop offset="1" stopColor="#ffe3ab" />
        </linearGradient>
        <pattern id="h-jaali" width="18" height="18" patternUnits="userSpaceOnUse">
          <path d="M9 0L18 9 9 18 0 9ZM9 5a4 4 0 1 0 .1 0" fill="none" stroke="#3a2016" strokeWidth="2.4" />
        </pattern>
      </defs>
      {[0, 1].map((row) =>
        [0, 1, 2, 3, 4].map((i) => {
          const x = 690 + i * 152;
          const y = 26 + row * 262;
          const lit = (i * 3 + row * 2) % 5 !== 1;
          return (
            <g key={`${row}${i}`} transform={`translate(${x} ${y})`}>
              <path d="M-12 210h132v12H-12ZM-2 222h112l-14 16H12Z" fill="#7b4c31" />
              <path d={SCALLOPED_ARCH} transform="translate(-9 -12) scale(126 222)" fill="#7b4c31" />
              <path d={SCALLOPED_ARCH} transform="scale(108 210)" fill={lit ? "url(#h-lit)" : "#241510"} />
              {(i + row) % 2 === 0 ? (
                <path d="M6 112H102V208H6Z" fill="url(#h-jaali)" />
              ) : (
                <path d="M52 40V210M4 112H104" stroke="#3a2016" strokeWidth="5" />
              )}
            </g>
          );
        }),
      )}
    </svg>
  );
}

/* ---------- Nearby: the awnings of a bazaar lane ---------- */

const AWNINGS = [
  ["#1f6f73", "#f3ead2"],
  ["#b5482f", "#f3ead2"],
  ["#d99a2b", "#fff6df"],
  ["#2f5d46", "#f3ead2"],
];

/** Jars and tins on the shelves. */
const WARES = ["#a63f2b", "#fbf1d8", "#2f5d46", "#7d3a55", "#1f6f73", "#c9762b"];

function Awnings() {
  return (
    <svg viewBox="0 0 1440 230" preserveAspectRatio="xMidYMax slice">
      {AWNINGS.map(([dark, light], shop) => (
        <g key={dark} transform={`translate(${shop * 360} 0)`}>
          <path d="M0 96H360V230H0Z" fill="#2a2119" />
          <path d="M18 128H342V230H18Z" fill="#e8b765" />
          {[172, 222].map((shelf, s) => (
            <g key={shelf}>
              {Array.from({ length: 11 }, (_, i) => (
                <path key={i} d={`M${30 + i * 28} ${shelf}v${-16 - ((i * 7 + s * 5 + shop * 3) % 4) * 4}q0-4 4-4h10q4 0 4 4V${shelf}Z`} fill={WARES[(i * 3 + s + shop) % WARES.length]} />
              ))}
              <path d={`M18 ${shelf}H342v6H18Z`} fill="#7a4b22" />
            </g>
          ))}
          <circle cx="180" cy="122" r="7" fill="#fff6d8" />
          {Array.from({ length: 9 }, (_, i) => {
            const top = 26 + i * 34.2;
            const low = i * 40;
            return <path key={i} d={`M${r(top)} 20H${r(top + 34.2)}L${low + 40} 104a20 20 0 0 1-40 0Z`} fill={i % 2 ? light : dark} />;
          })}
          <path d="M0 104H360" stroke="#000" strokeOpacity="0.18" strokeWidth="3" />
        </g>
      ))}
    </svg>
  );
}
