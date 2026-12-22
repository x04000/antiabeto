import type { ReactElement } from "react";
import type { GlyphName } from "@shared/catalog.ts";
import { BERRY, GOLD, INK, PAPER } from "./palette";

/**
 * Hand-built glyph library for the absurd objects. Each glyph is drawn in a
 * 64x64 box with a 3px ink outline, so they share the printed-sticker look of
 * the rest of the brand and scale from a 24px tag to a 1080px story.
 */
interface GlyphColors {
  fill: string;
  light: string;
}

const S = { stroke: INK, strokeWidth: 3, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

type GlyphFn = (c: GlyphColors) => ReactElement;

export const GLYPHS: Record<GlyphName, GlyphFn> = {
  brain: (c) => (
    <g {...S}>
      <path fill={c.light} d="M32 13c-4-4-12-3-14 3-6 0-9 6-7 11-4 3-3 10 2 12 0 6 7 9 12 6 2 3 5 4 7 2z" />
      <path fill={c.light} d="M32 13c4-4 12-3 14 3 6 0 9 6 7 11 4 3 3 10-2 12 0 6-7 9-12 6-2 3-5 4-7 2z" />
      <path fill="none" d="M32 13v34M21 24c3 0 5 2 5 5M19 36c4-1 7 1 7 4M43 24c-3 0-5 2-5 5M45 36c-4-1-7 1-7 4" />
    </g>
  ),
  sock: (c) => (
    <g {...S}>
      <path fill={c.fill} d="M22 8h18v26l9 9c4 5 1 13-6 13-3 0-5-1-7-3L22 40z" />
      <path fill={PAPER} d="M22 8h18v8H22z" />
      <path fill="none" d="M22 22h18M22 28h18" />
      <path fill={c.light} d="M36 49c2-4 7-6 11-4" />
    </g>
  ),
  rock: (c) => (
    <g {...S}>
      <path fill={c.fill} d="M9 46c-2-11 7-23 20-25 13-2 25 6 26 17 1 9-5 13-16 13H18c-6 0-8-2-9-5z" />
      <circle cx="26" cy="36" r="2.5" fill={INK} stroke="none" />
      <circle cx="39" cy="36" r="2.5" fill={INK} stroke="none" />
      <path fill="none" d="M28 43c2 2 7 2 9 0" />
      <path fill="none" stroke={c.light} d="M17 30l4-3M45 27l3 2" />
    </g>
  ),
  clock: (c) => (
    <g {...S}>
      <path fill="none" d="M18 54l-4 5M46 54l4 5" />
      <circle cx="16" cy="14" r="6" fill={c.fill} />
      <circle cx="48" cy="14" r="6" fill={c.fill} />
      <circle cx="32" cy="35" r="21" fill={c.fill} />
      <circle cx="32" cy="35" r="15" fill={PAPER} />
      <path fill="none" d="M32 35V25M32 35l7 4" />
    </g>
  ),
  book: (c) => (
    <g {...S}>
      <path fill={c.fill} d="M14 10h34c2 0 3 1 3 3v40c0 2-1 3-3 3H14z" />
      <path fill={PAPER} d="M14 56c-3 0-4-2-4-4V14c0-2 1-4 4-4z" />
      <path fill={PAPER} d="M22 20h22v12H22z" />
      <path fill="none" d="M26 25h14M26 29h9" strokeWidth={2} />
    </g>
  ),
  compass: (c) => (
    <g {...S}>
      <circle cx="32" cy="34" r="23" fill={c.fill} />
      <circle cx="32" cy="34" r="17" fill={PAPER} />
      <path fill={BERRY} d="M32 19l5 15h-10z" />
      <path fill={c.light} d="M32 49l-5-15h10z" />
      <path fill="none" d="M32 8v3" />
    </g>
  ),
  battery: (c) => (
    <g {...S}>
      <rect x="10" y="20" width="40" height="26" rx="4" fill={PAPER} />
      <path fill={INK} d="M50 28h4v10h-4z" />
      <rect x="14" y="24" width="6" height="18" rx="1.5" fill={BERRY} stroke="none" />
      <path fill="none" stroke={c.fill} strokeWidth={2} d="M26 29l4 4-4 4" />
    </g>
  ),
  spoon: (c) => (
    <g {...S} transform="rotate(-35 32 32)">
      <ellipse cx="32" cy="17" rx="10" ry="13" fill={c.fill} />
      <ellipse cx="29" cy="14" rx="3" ry="5" fill={PAPER} stroke="none" />
      <path fill={c.fill} d="M29 30h6v26c0 2-1 3-3 3s-3-1-3-3z" />
    </g>
  ),
  umbrella: (c) => (
    <g {...S}>
      <path fill={c.fill} d="M6 32C8 17 19 9 32 9s24 8 26 23c-4-3-8-3-11 0-3-3-8-3-11 0-3-3-8-3-11 0-3-3-8-3-11 0z" />
      <path fill="none" d="M32 9v8M32 32v18c0 6-9 6-9 0" />
    </g>
  ),
  candle: (c) => (
    <g {...S}>
      <path fill={GOLD} d="M32 6c5 6 6 10 6 13a6 6 0 0 1-12 0c0-3 1-7 6-13z" />
      <path fill="none" d="M32 25v5" />
      <rect x="20" y="30" width="24" height="26" rx="3" fill={c.light} />
      <path fill="none" stroke={c.fill} d="M26 36v6" />
    </g>
  ),
  magnet: (c) => (
    <g {...S}>
      <path fill={c.fill} d="M12 14h13v20a7 7 0 0 0 14 0V14h13v20a20 20 0 0 1-40 0z" />
      <path fill={PAPER} d="M12 14h13v8H12zM39 14h13v8H39z" />
    </g>
  ),
  remote: (c) => (
    <g {...S}>
      <rect x="19" y="6" width="26" height="52" rx="7" fill={c.fill} />
      <circle cx="32" cy="16" r="4" fill={BERRY} />
      <circle cx="26" cy="29" r="2.5" fill={PAPER} />
      <circle cx="38" cy="29" r="2.5" fill={PAPER} />
      <circle cx="26" cy="38" r="2.5" fill={PAPER} />
      <circle cx="38" cy="38" r="2.5" fill={PAPER} />
      <path fill="none" d="M26 48h12" />
    </g>
  ),
  ghost: (c) => (
    <g {...S}>
      <path fill={PAPER} d="M13 56V30a19 19 0 0 1 38 0v26l-6-5-7 5-6-5-6 5-7-5z" />
      <circle cx="25" cy="30" r="3" fill={INK} stroke="none" />
      <circle cx="39" cy="30" r="3" fill={INK} stroke="none" />
      <ellipse cx="32" cy="40" rx="3" ry="4" fill={c.fill} />
    </g>
  ),
  moon: (c) => (
    <g {...S}>
      <path fill={c.fill} d="M38 10a22 22 0 1 0 16 34A19 19 0 0 1 38 10z" />
      <path fill="none" strokeWidth={2.5} d="M42 14h8l-8 8h8M50 26h5l-5 5h5" />
    </g>
  ),
  mask: (c) => (
    <g {...S}>
      <path fill={c.fill} d="M12 12c13 4 27 4 40 0 1 22-6 38-20 42C18 50 11 34 12 12z" />
      <path fill={PAPER} d="M20 25c3-3 7-3 9 1-3 2-6 2-9-1zM44 25c-3-3-7-3-9 1 3 2 6 2 9-1z" />
      <path fill="none" d="M24 44c4-5 12-5 16 0" />
      <path fill="none" stroke={c.light} strokeWidth={2} d="M24 30l-2 6" />
    </g>
  ),
  phone: (c) => (
    <g {...S}>
      <rect x="17" y="5" width="30" height="54" rx="6" fill={INK} />
      <rect x="21" y="12" width="22" height="38" rx="2" fill={c.light} stroke="none" />
      <circle cx="43" cy="12" r="6" fill={BERRY} />
      <path fill="none" stroke={c.fill} d="M25 22h14M25 28h10M25 34h12" />
    </g>
  ),
  heart: (c) => (
    <g {...S}>
      <path fill={c.fill} d="M32 54C14 42 7 32 8 22c1-9 13-14 20-6l4 4 4-4c7-8 19-3 20 6 1 10-6 20-24 32z" />
      <path fill="none" stroke={PAPER} d="M17 22c1-3 4-5 7-4" />
    </g>
  ),
  heartbreak: (c) => (
    <g {...S}>
      <path fill={c.fill} d="M30 54C13 42 6 32 7 22c1-9 13-14 20-6l3 3-4 10 6 6-5 9z" />
      <path fill={c.fill} d="M35 54c17-12 24-22 23-32-1-9-13-14-20-6l-2 2-3 11 6 6z" />
    </g>
  ),
  glass: (c) => (
    <g {...S}>
      <path fill={PAPER} d="M14 10h36l-4 44c0 2-2 3-4 3H22c-2 0-4-1-4-3z" />
      <path fill={c.light} stroke="none" d="M16.5 26h31L45 53c0 1-1 2-3 2H22c-2 0-3-1-3-2z" />
      <circle cx="28" cy="40" r="3" fill={PAPER} />
      <circle cx="37" cy="33" r="2" fill={PAPER} />
      <circle cx="35" cy="46" r="2.5" fill={PAPER} />
      <path fill="none" d="M15 26h34" />
    </g>
  ),
  drumstick: (c) => (
    <g {...S}>
      <path fill={c.fill} d="M40 8c10 0 17 8 15 18-2 11-14 14-21 12l-10 10-6-6 10-10c-2-8 2-24 12-24z" />
      <path fill={PAPER} d="M18 42l-4-1c-3 0-5 3-3 6 1 1 2 1 3 1 0 1 0 2 1 3 3 2 6 0 6-3l-1-4z" />
      <path fill="none" stroke={c.light} d="M42 16c4 0 7 3 7 7" />
    </g>
  ),
  sun: (c) => (
    <g {...S}>
      <path fill="none" d="M32 4v8M32 52v8M4 32h8M52 32h8M12 12l6 6M46 46l6 6M12 52l6-6M46 18l6-6" />
      <circle cx="32" cy="32" r="14" fill={c.fill} />
      <path fill="none" d="M26 30h3M35 30h3M27 37c3 2 7 2 10 0" strokeWidth={2.5} />
    </g>
  ),
  hourglass: (c) => (
    <g {...S}>
      <path fill={c.fill} d="M14 6h36v5H14zM14 53h36v5H14z" />
      <path fill={PAPER} d="M18 11h28c0 11-9 15-11 21 2 6 11 10 11 21H18c0-11 9-15 11-21-2-6-11-10-11-21z" />
      <path fill={GOLD} d="M24 50c2-5 5-8 8-9 3 1 6 4 8 9zM25 20h14c-2 3-5 6-7 7-2-1-5-4-7-7z" />
    </g>
  ),
  tie: (c) => (
    <g {...S}>
      <path fill={c.fill} d="M24 6h16l-4 10H28z" />
      <path fill={c.fill} d="M28 16h8l6 32-10 10-10-10z" />
      <path fill="none" stroke={PAPER} strokeWidth={2.5} d="M29 26l8 6M27 36l10 8" />
    </g>
  ),
  speech: (c) => (
    <g {...S}>
      <path fill={c.fill} d="M8 14c0-3 2-5 5-5h38c3 0 5 2 5 5v24c0 3-2 5-5 5H26l-11 10v-10h-2c-3 0-5-2-5-5z" />
      <circle cx="21" cy="26" r="3" fill={PAPER} />
      <circle cx="32" cy="26" r="3" fill={PAPER} />
      <circle cx="43" cy="26" r="3" fill={PAPER} />
    </g>
  ),
  key: (c) => (
    <g {...S}>
      <circle cx="20" cy="22" r="12" fill={c.fill} />
      <circle cx="20" cy="22" r="4" fill={PAPER} />
      <path fill={c.fill} d="M27 31l24 24-5 5-4-4-4 4-4-4 4-4-15-15z" />
    </g>
  ),
  shield: (c) => (
    <g {...S}>
      <path fill={c.fill} d="M32 6l22 8v16c0 14-9 23-22 28C19 53 10 44 10 30V14z" />
      <path fill="none" stroke={PAPER} strokeWidth={5} d="M22 22l20 20M42 22L22 42" />
    </g>
  ),
  hand: (c) => (
    <g {...S}>
      <path fill={c.light} d="M18 34V16c0-2 1-4 3-4s3 2 3 4v14-18c0-2 1-4 3-4s3 2 3 4v18-16c0-2 1-4 3-4s3 2 3 4v16-12c0-2 1-4 3-4s3 2 3 4v22c0 10-7 18-17 18-6 0-10-3-13-8l-7-11c-1-2 0-4 2-5s4 0 5 2z" />
      <path fill="none" stroke={c.fill} strokeWidth={3} d="M26 46h12" />
    </g>
  ),
  bulb: (c) => (
    <g {...S}>
      <path fill={c.fill} d="M32 6a17 17 0 0 0-10 31c2 2 3 4 3 7h14c0-3 1-5 3-7A17 17 0 0 0 32 6z" />
      <path fill={PAPER} d="M25 44h14v6H25zM27 50h10v5H27z" />
      <path fill="none" stroke={PAPER} d="M24 22c1-4 4-7 8-7" />
    </g>
  ),
  dumbbell: (c) => (
    <g {...S}>
      <path fill="none" strokeWidth={5} d="M20 32h24" />
      <rect x="8" y="18" width="8" height="28" rx="2" fill={c.fill} />
      <rect x="16" y="22" width="5" height="20" rx="1.5" fill={c.light} />
      <rect x="48" y="18" width="8" height="28" rx="2" fill={c.fill} />
      <rect x="43" y="22" width="5" height="20" rx="1.5" fill={c.light} />
    </g>
  ),
  coin: (c) => (
    <g {...S}>
      <ellipse cx="34" cy="36" rx="20" ry="20" fill={c.fill} />
      <ellipse cx="30" cy="32" rx="20" ry="20" fill={GOLD} />
      <path fill="none" d="M37 24c-6-4-14 0-14 8s8 12 14 8M20 29h12M20 35h12" strokeWidth={2.5} />
    </g>
  ),
  repeat: (c) => (
    <g {...S}>
      <path fill="none" strokeWidth={5} stroke={c.fill} d="M14 30c0-9 7-15 16-15h14M50 34c0 9-7 15-16 15H20" />
      <path fill={INK} d="M42 8l10 7-10 7zM22 42l-10 7 10 7z" />
    </g>
  ),
  calendar: (c) => (
    <g {...S}>
      <rect x="9" y="12" width="46" height="44" rx="5" fill={PAPER} />
      <path fill={c.fill} d="M9 17c0-3 2-5 5-5h36c3 0 5 2 5 5v8H9z" />
      <path fill="none" d="M20 7v9M44 7v9" />
      <path fill="none" stroke={BERRY} strokeWidth={4} d="M22 34l20 14M42 34L22 48" />
    </g>
  ),
  palette: (c) => (
    <g {...S}>
      <path fill={c.light} d="M32 8C17 8 7 18 7 31s10 25 24 25c5 0 7-3 5-7-2-3 0-7 5-7h7c5 0 9-4 9-10C57 18 46 8 32 8z" />
      <circle cx="20" cy="30" r="4" fill={BERRY} />
      <circle cx="26" cy="19" r="4" fill={GOLD} />
      <circle cx="39" cy="18" r="4" fill={c.fill} />
      <circle cx="46" cy="28" r="3.5" fill={INK} stroke="none" />
    </g>
  ),
  bus: (c) => (
    <g {...S}>
      <rect x="8" y="12" width="48" height="36" rx="6" fill={c.fill} />
      <path fill={PAPER} d="M13 18h16v12H13zM33 18h18v12H33z" />
      <circle cx="19" cy="50" r="5" fill={INK} />
      <circle cx="45" cy="50" r="5" fill={INK} />
      <path fill="none" d="M12 38h40" />
    </g>
  ),
  gavel: (c) => (
    <g {...S}>
      <path fill={c.fill} d="M20 12l14-8 10 17-14 8z" transform="rotate(0)" />
      <path fill={c.fill} d="M33 24l16 25-5 3-16-25z" />
      <rect x="10" y="50" width="30" height="7" rx="2" fill={c.light} />
    </g>
  ),
  star: (c) => (
    <g {...S}>
      <path fill={c.fill} d="M32 5l8 17 18 2-13 13 4 19-17-9-17 9 4-19L6 24l18-2z" />
      <circle cx="27" cy="29" r="2" fill={INK} stroke="none" />
      <circle cx="37" cy="29" r="2" fill={INK} stroke="none" />
    </g>
  ),
  crown: (c) => (
    <g {...S}>
      <path fill={c.fill} d="M8 20l12 12 12-18 12 18 12-12-4 30H12z" />
      <path fill={PAPER} d="M12 50h40v6H12z" />
      <circle cx="32" cy="38" r="3.5" fill={BERRY} />
    </g>
  ),
};

export function Glyph({ name, fill, light, x = 0, y = 0, size = 64 }: { name: GlyphName; fill: string; light: string; x?: number; y?: number; size?: number }) {
  const draw = GLYPHS[name];
  const s = size / 64;
  return <g transform={`translate(${x} ${y}) scale(${s})`}>{draw({ fill, light })}</g>;
}
