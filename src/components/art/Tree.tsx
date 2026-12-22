import { useId, type ReactElement } from "react";
import type { TreeTheme } from "@shared/catalog.ts";
import { Glyph } from "./Glyphs";
import { PackageSvg } from "./Package";
import { ART_FONT, BERRY, CREAM, GOLD, INK, PAPER, PINE } from "./palette";

/**
 * The AntiAbeto itself. Three themes from the brief:
 *  - clasico: green tree, colourful presents, absurd ornaments mixed with baubles
 *  - dorado: completely unnecessary luxury (gold tiers, crown, price tag)
 *  - caotico: crooked tiers, mismatched colours, junk as ornaments
 *  - michi: three cats have taken over (one dangling, one swatting a bauble, one asleep on the gifts)
 *  - gotico: charcoal tiers, candles, roses, a cobweb, two bats and a crescent moon for a star
 */
const THEME_STYLE: Record<TreeTheme, { tiers: [string, string, string]; tilt: [number, number, number]; garland: string }> = {
  clasico: { tiers: ["#2F5E43", "#28553B", "#214A33"], tilt: [0, 0, 0], garland: GOLD },
  dorado: { tiers: ["#EBD28C", "#E1C26F", "#D2AE55"], tilt: [0, 0, 0], garland: INK },
  caotico: { tiers: ["#4F7D61", BERRY, GOLD], tilt: [-7, 5, -3], garland: PAPER },
  // The garland is a strand of yarn the cats have been pulling.
  michi: { tiers: ["#3D6A52", "#356049", "#2D553F"], tilt: [0, 0, 0], garland: BERRY },
  // Charcoal, not pure ink, so the outline still separates the tiers. The garland is a string of pearls.
  gotico: { tiers: ["#3A3535", "#302C2C", "#272323"], tilt: [0, 0, 0], garland: PAPER },
};

const WINE = "#A93C2F";

/** A church candle standing on a branch tip, with a wax drip and a gold flame. */
function Candle({ x, y, h = 22 }: { x: number; y: number; h?: number }) {
  return (
    <g stroke={INK} strokeWidth={2.5} strokeLinejoin="round">
      <rect x={x - 5} y={y - h} width={10} height={h} rx={1.5} fill={PAPER} />
      <path d={`M${x + 1} ${y - h} v7 a2 2 0 0 0 4 0 v-7`} fill={CREAM} strokeWidth={1.5} />
      <path d={`M${x} ${y - h} v-3`} />
      <path d={`M${x} ${y - h - 14} q6 7 0 11 q-6 -4 0 -11 z`} fill={GOLD} />
    </g>
  );
}

/** A rose for a bauble: a berry bloom with an ink spiral. */
function Rose({ x, y, r = 10 }: { x: number; y: number; r?: number }) {
  return (
    <g stroke={INK} strokeWidth={2.5} strokeLinecap="round">
      <path d={`M${x} ${y - r - 8}v6`} />
      <circle cx={x} cy={y} r={r} fill={BERRY} />
      <path d={`M${x} ${y} m-1 1 a2.5 2.5 0 1 1 3.5 -2.5 a5 5 0 1 1 -7 4.5 a7.5 7.5 0 0 1 4 -8.5`} fill="none" strokeWidth={1.8} />
      <path d={`M${x - r + 1} ${y + r - 2} q-6 2 -8 -4 q6 -2 8 4 z`} fill="#4F7D61" strokeWidth={1.8} />
    </g>
  );
}

/** A bat with its wings spread. Ink on cream, so it flies outside the dark tree. */
function Bat({ x, y, s = 1, rotate = 0 }: { x: number; y: number; s?: number; rotate?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${s})`} stroke={INK} strokeWidth={2} strokeLinejoin="round" fill={INK}>
      <path d="M-4 -2C-12 -14 -26 -14 -30 -8C-24 -6 -22 -2 -22 2C-18 -2 -14 -1 -12 3C-10 -1 -6 -1 -4 2Z" />
      <path d="M4 -2C12 -14 26 -14 30 -8C24 -6 22 -2 22 2C18 -2 14 -1 12 3C10 -1 6 -1 4 2Z" />
      <ellipse cx={0} cy={0} rx={6} ry={8} />
      <path d="M-4 -6L-5 -12L-1 -8ZM4 -6L5 -12L1 -8Z" />
      <circle cx={-2.2} cy={-2} r={1.3} fill={GOLD} stroke="none" />
      <circle cx={2.2} cy={-2} r={1.3} fill={GOLD} stroke="none" />
    </g>
  );
}

/** A small cobweb strung inside the bottom tier. */
function Cobweb({ x, y, r = 22 }: { x: number; y: number; r?: number }) {
  const spokes = [0, 45, 90, 135, 180, 225, 270, 315].map((a) => (a * Math.PI) / 180);
  const ring = (k: number) =>
    spokes.map((a, i) => `${i ? "Q" : "M"}${i ? `${x + Math.cos(a - Math.PI / 8) * r * k * 0.8} ${y + Math.sin(a - Math.PI / 8) * r * k * 0.8} ` : ""}${x + Math.cos(a) * r * k} ${y + Math.sin(a) * r * k}`).join(" ") +
    ` Q${x + Math.cos(-Math.PI / 8) * r * k * 0.8} ${y + Math.sin(-Math.PI / 8) * r * k * 0.8} ${x + r * k} ${y}`;
  return (
    <g fill="none" stroke={PAPER} strokeWidth={1.4} strokeLinecap="round" opacity={0.9}>
      {spokes.map((a) => (
        <path key={a} d={`M${x} ${y}L${x + Math.cos(a) * r} ${y + Math.sin(a) * r}`} />
      ))}
      <path d={ring(0.35)} />
      <path d={ring(0.65)} />
      <path d={ring(0.95)} />
    </g>
  );
}

const PINK = "#F4CFC8";

/** A cat's head: ears, eyes (open, or closed when asleep), nose and whiskers. */
function CatHead({ x, y, r, fill, closed = false, eye = INK }: { x: number; y: number; r: number; fill: string; closed?: boolean; eye?: string }) {
  const ear = (s: 1 | -1) =>
    `M${x + s * r * 0.95} ${y - r * 0.25} L${x + s * r * 0.8} ${y - r * 1.3} L${x + s * r * 0.15} ${y - r * 0.88} Z`;
  return (
    <g stroke={INK} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round">
      <path d={ear(-1)} fill={fill} />
      <path d={ear(1)} fill={fill} />
      <circle cx={x} cy={y} r={r} fill={fill} />
      {closed ? (
        <>
          <path d={`M${x - r * 0.55} ${y - r * 0.05} q${r * 0.2} ${r * 0.22} ${r * 0.4} 0`} fill="none" stroke={eye} strokeWidth={2.5} />
          <path d={`M${x + r * 0.15} ${y - r * 0.05} q${r * 0.2} ${r * 0.22} ${r * 0.4} 0`} fill="none" stroke={eye} strokeWidth={2.5} />
        </>
      ) : (
        <>
          <circle cx={x - r * 0.38} cy={y - r * 0.08} r={r * 0.17} fill={eye} stroke="none" />
          <circle cx={x + r * 0.38} cy={y - r * 0.08} r={r * 0.17} fill={eye} stroke="none" />
        </>
      )}
      <path d={`M${x - r * 0.14} ${y + r * 0.2} h${r * 0.28} l-${r * 0.14} ${r * 0.16} z`} fill={PINK} strokeWidth={2} />
      <g strokeWidth={1.8} stroke={eye === PAPER ? PAPER : INK}>
        <path d={`M${x - r * 0.4} ${y + r * 0.32} l-${r * 0.9} -${r * 0.1} M${x - r * 0.4} ${y + r * 0.46} l-${r * 0.85} ${r * 0.18}`} />
        <path d={`M${x + r * 0.4} ${y + r * 0.32} l${r * 0.9} -${r * 0.1} M${x + r * 0.4} ${y + r * 0.46} l${r * 0.85} ${r * 0.18}`} />
      </g>
    </g>
  );
}

function YarnBall({ x, y, fill, r = 11 }: { x: number; y: number; fill: string; r?: number }) {
  return (
    <g stroke={INK} strokeWidth={3} fill="none" strokeLinecap="round">
      <path d={`M${x} ${y - r - 8}v8`} />
      <circle cx={x} cy={y} r={r} fill={fill} />
      <path strokeWidth={2} d={`M${x - r * 0.8} ${y - r * 0.3} q${r * 0.8} ${r * 0.5} ${r * 1.6} -${r * 0.1} M${x - r * 0.7} ${y + r * 0.35} q${r * 0.7} ${r * 0.4} ${r * 1.4} -${r * 0.25} M${x - r * 0.1} ${y - r * 0.95} q${r * 0.5} ${r} 0 ${r * 1.9}`} />
    </g>
  );
}

function Fish({ x, y, fill }: { x: number; y: number; fill: string }) {
  return (
    <g stroke={INK} strokeWidth={3} strokeLinejoin="round">
      <path d={`M${x} ${y - 20}v8`} />
      <path d={`M${x - 14} ${y} q14 -14 26 0 q-12 14 -26 0 z M${x + 10} ${y} l8 -7 v14 z`} fill={fill} />
      <circle cx={x - 7} cy={y - 2} r={1.8} fill={INK} stroke="none" />
    </g>
  );
}

/** The three cats of the michi theme. Drawn over the tree; the sleeper goes over the gifts. */
function MichiCats({ part, onGifts = false }: { part: "tree" | "floor"; onGifts?: boolean }) {
  if (part === "floor") {
    // Asleep on the presents (or on the floor when there are none), curled up.
    return (
      <g transform={onGifts ? undefined : "translate(0 24)"}>
        <ellipse cx={54} cy={362} rx={30} ry={15} fill={PAPER} stroke={INK} strokeWidth={3} />
        <path d="M60 350 q14 -4 18 8" fill="none" stroke={GOLD} strokeWidth={6} strokeLinecap="round" />
        <CatHead x={32} y={356} r={12} fill={PAPER} closed />
        <path d="M82 366 q-4 16 -32 12 q-14 -2 -20 -8" fill="none" stroke={INK} strokeWidth={7} strokeLinecap="round" />
        <path d="M82 366 q-4 16 -32 12 q-14 -2 -20 -8" fill="none" stroke={PAPER} strokeWidth={3} strokeLinecap="round" />
        <text x={12} y={326} fontFamily={ART_FONT} fontWeight={800} fontSize={14} fill={INK} transform="rotate(-10 12 326)">z z</text>
      </g>
    );
  }
  return (
    <g>
      {/* Hanging from the middle tier by the front paws, legs dangling. */}
      <g>
        <path d="M100 312 q24 4 16 -16" fill="none" stroke={INK} strokeWidth={7} strokeLinecap="round" />
        <path d="M100 312 q24 4 16 -16" fill="none" stroke={GOLD} strokeWidth={3} strokeLinecap="round" />
        <ellipse cx={90} cy={294} rx={14} ry={23} fill={GOLD} stroke={INK} strokeWidth={3} />
        <ellipse cx={82} cy={316} rx={5} ry={7} fill={GOLD} stroke={INK} strokeWidth={3} />
        <ellipse cx={98} cy={316} rx={5} ry={7} fill={GOLD} stroke={INK} strokeWidth={3} />
        <path d="M80 268 v-16 M100 268 v-16" stroke={INK} strokeWidth={9} strokeLinecap="round" />
        <path d="M80 268 v-16 M100 268 v-16" stroke={GOLD} strokeWidth={4} strokeLinecap="round" />
        <CatHead x={90} y={272} r={13} fill={GOLD} />
        {/* Paws gripping the branch edge. */}
        <ellipse cx={80} cy={252} rx={6} ry={4.5} fill={GOLD} stroke={INK} strokeWidth={2.5} />
        <ellipse cx={100} cy={252} rx={6} ry={4.5} fill={GOLD} stroke={INK} strokeWidth={2.5} />
      </g>
      {/* Sitting on the top tier, swatting a bauble that is already swinging. */}
      <g>
        <g transform="rotate(-24 230 172)">
          <Bauble x={230} y={196} fill={BERRY} r={10} />
        </g>
        <path d="M246 180 q6 6 2 14 M250 170 q8 4 8 12" fill="none" stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
        <path d="M206 172 q24 6 22 -14" fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />
        <ellipse cx={194} cy={160} rx={14} ry={16} fill={INK} stroke={INK} strokeWidth={3} />
        <path d="M204 152 l18 18" stroke={INK} strokeWidth={8} strokeLinecap="round" />
        <circle cx={224} cy={172} r={5} fill={INK} stroke={PAPER} strokeWidth={1.5} />
        <CatHead x={192} y={136} r={13} fill={INK} eye={PAPER} />
      </g>
    </g>
  );
}

const TIER_PATHS = [
  // top, middle, bottom. Scalloped bottom edges read as branches.
  "M160 62 L228 176 Q214 168 200 178 Q186 168 172 178 Q160 168 148 178 Q134 168 120 178 Q106 168 92 176 Z",
  "M160 120 L258 258 Q242 248 226 260 Q210 248 194 260 Q177 248 160 260 Q143 248 126 260 Q110 248 94 260 Q78 248 62 258 Z",
  "M160 196 L290 340 Q272 330 254 342 Q236 330 218 342 Q200 330 182 342 Q164 330 146 342 Q128 330 110 342 Q92 330 74 342 Q56 330 30 340 Z",
];

const TIER_PIVOTS: [number, number][] = [[160, 130], [160, 200], [160, 280]];

function Bauble({ x, y, fill, r = 11 }: { x: number; y: number; fill: string; r?: number }) {
  return (
    <g stroke={INK} strokeWidth={3}>
      <path d={`M${x} ${y - r - 8}v6`} />
      <rect x={x - 4} y={y - r - 4} width={8} height={5} fill={GOLD} rx={1} />
      <circle cx={x} cy={y} r={r} fill={fill} />
      <path d={`M${x - r * 0.45} ${y - r * 0.35}a${r * 0.5} ${r * 0.5} 0 0 1 ${r * 0.4} -${r * 0.3}`} stroke={PAPER} fill="none" strokeLinecap="round" />
    </g>
  );
}

function MiniTrophy({ x, y }: { x: number; y: number }) {
  return (
    <g stroke={INK} strokeWidth={3} strokeLinejoin="round" transform={`translate(${x - 16} ${y - 14})`}>
      <path d="M16 -6v6" />
      <path fill="none" strokeWidth={5} d="M6 6c-7 0-7 10 2 10M26 6c7 0 7 10-2 10" />
      <path fill={GOLD} d="M5 2h22v8c0 7-5 12-11 12S5 17 5 10z" />
      <path fill={GOLD} d="M12 22h8l2 6H10z" />
      <rect x="7" y="28" width="18" height="6" rx="1" fill={PINE} />
    </g>
  );
}

function Hanging({ x, y, children }: { x: number; y: number; children: ReactElement }) {
  return (
    <g>
      <path d={`M${x} ${y - 22}v8`} stroke={INK} strokeWidth={3} />
      {children}
    </g>
  );
}

function Ornaments({ theme, absurd }: { theme: TreeTheme; absurd: boolean }) {
  if (theme === "gotico") {
    return (
      <>
        <Cobweb x={102} y={298} />
        <Candle x={106} y={172} />
        <Candle x={216} y={170} h={18} />
        <Candle x={80} y={254} h={18} />
        <Candle x={242} y={252} />
        <Bauble x={142} y={148} fill={WINE} r={9} />
        <Rose x={178} y={214} />
        <Bauble x={130} y={228} fill={GOLD} r={9} />
        <Bauble x={160} y={276} fill={WINE} r={10} />
        <Rose x={210} y={304} r={12} />
        <Bauble x={150} y={318} fill={PAPER} r={10} />
        <Bat x={272} y={98} s={0.9} rotate={-12} />
        <Bat x={44} y={176} s={0.7} rotate={14} />
      </>
    );
  }
  if (theme === "michi") {
    return (
      <>
        <YarnBall x={132} y={152} fill={GOLD} />
        <Fish x={124} y={230} fill={PAPER} />
        <Bauble x={160} y={206} fill={PAPER} r={9} />
        <YarnBall x={160} y={302} fill={BERRY} r={12} />
        <Fish x={230} y={302} fill={GOLD} />
        <Bauble x={202} y={258} fill={GOLD} r={10} />
        <MichiCats part="tree" />
      </>
    );
  }
  if (theme === "caotico") {
    return (
      <>
        <Hanging x={128} y={150}><Glyph name="sock" fill={BERRY} light={CREAM} x={110} y={130} size={36} /></Hanging>
        <Hanging x={196} y={146}><Glyph name="spoon" fill={CREAM} light={PAPER} x={180} y={128} size={34} /></Hanging>
        <Hanging x={110} y={228}><Glyph name="clock" fill={GOLD} light={PAPER} x={92} y={208} size={36} /></Hanging>
        <Hanging x={214} y={222}><Glyph name="remote" fill={PINE} light={PAPER} x={198} y={204} size={34} /></Hanging>
        <Hanging x={92} y={306}><Glyph name="brain" fill={BERRY} light="#F4CFC8" x={74} y={288} size={36} /></Hanging>
        <Hanging x={232} y={300}><Glyph name="rock" fill="#E4D7BC" light={PAPER} x={214} y={282} size={36} /></Hanging>
        <Bauble x={160} y={244} fill={PAPER} r={10} />
        <Bauble x={166} y={310} fill={BERRY} />
      </>
    );
  }
  if (theme === "dorado") {
    return (
      <>
        <Bauble x={130} y={150} fill={INK} r={10} />
        <Bauble x={192} y={146} fill={PAPER} r={10} />
        <Bauble x={106} y={228} fill={BERRY} />
        <Bauble x={214} y={224} fill={INK} />
        <Bauble x={160} y={210} fill={PAPER} r={9} />
        <Bauble x={90} y={308} fill={INK} r={12} />
        <Bauble x={234} y={304} fill={BERRY} r={12} />
        <Bauble x={160} y={296} fill={PAPER} r={12} />
        {/* The price tag nobody asked for */}
        <g transform="rotate(-12 250 120)">
          <path d="M224 104 L236 92" stroke={INK} strokeWidth={2.5} />
          <path d="M236 82h54v30h-54l-10-15z" fill={PAPER} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <circle cx="240" cy="97" r="3" fill={INK} />
          <text x="266" y="98" textAnchor="middle" dominantBaseline="central" fontFamily={ART_FONT} fontWeight={800} fontSize={13} fill={INK}>
            999.999 €
          </text>
        </g>
      </>
    );
  }
  return (
    <>
      <Bauble x={130} y={150} fill={BERRY} r={10} />
      {absurd ? (
        <Hanging x={196} y={150}><Glyph name="sock" fill={BERRY} light={CREAM} x={178} y={132} size={36} /></Hanging>
      ) : (
        <Bauble x={192} y={148} fill={GOLD} r={10} />
      )}
      <Bauble x={160} y={204} fill={GOLD} r={9} />
      {absurd ? <MiniTrophy x={104} y={232} /> : <Bauble x={104} y={228} fill={PAPER} />}
      {absurd ? (
        <Hanging x={218} y={226}><Glyph name="brain" fill={BERRY} light="#F4CFC8" x={200} y={208} size={36} /></Hanging>
      ) : (
        <Bauble x={216} y={224} fill={BERRY} />
      )}
      <Bauble x={90} y={308} fill={GOLD} r={12} />
      {absurd ? (
        <Hanging x={162} y={300}><Glyph name="clock" fill={GOLD} light={PAPER} x={144} y={282} size={36} /></Hanging>
      ) : (
        <Bauble x={160} y={298} fill={PAPER} r={12} />
      )}
      <Bauble x={234} y={304} fill={BERRY} r={12} />
    </>
  );
}

function Topper({ theme }: { theme: TreeTheme }) {
  if (theme === "gotico") {
    // A crescent moon where the star would be.
    return <path d="M170 18a28 28 0 1 0 0 52a21 21 0 1 1 0 -52z" fill={GOLD} stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />;
  }
  if (theme === "dorado") return <Glyph name="crown" fill={GOLD} light={PAPER} x={134} y={22} size={52} />;
  if (theme === "michi") {
    // Knocked sideways. Nobody will admit to it.
    return (
      <g transform="rotate(-22 160 48)">
        <Glyph name="star" fill={GOLD} light={PAPER} x={132} y={16} size={56} />
      </g>
    );
  }
  if (theme === "caotico") {
    return (
      <g transform="rotate(28 160 48)">
        <Glyph name="star" fill={GOLD} light={PAPER} x={132} y={18} size={56} />
      </g>
    );
  }
  return <Glyph name="star" fill={GOLD} light={PAPER} x={132} y={14} size={56} />;
}

/** Package slots under the tree, front row last so it overlaps the back row. */
const PACKAGE_SLOTS = [
  { x: 64, y: 346, s: 0.62 },
  { x: 196, y: 344, s: 0.66 },
  { x: 128, y: 350, s: 0.58 },
  { x: 16, y: 362, s: 0.56 },
  { x: 250, y: 360, s: 0.58 },
  { x: 92, y: 372, s: 0.52 },
  { x: 176, y: 370, s: 0.54 },
];

export function TreeSvg({
  theme,
  packages = 0,
  absurd = false,
}: {
  theme: TreeTheme;
  packages?: number;
  absurd?: boolean;
}) {
  const id = useId().replace(/:/g, "");
  const t = THEME_STYLE[theme];
  const shown = Math.min(packages, PACKAGE_SLOTS.length);
  const extra = packages - shown;

  return (
    <>
      <ellipse cx="160" cy="400" rx="150" ry="12" fill={INK} opacity={0.1} />
      <rect x="144" y="326" width="32" height="44" fill="#7A5232" stroke={INK} strokeWidth={4} />
      {[2, 1, 0].map((i) => (
        <g key={i} transform={`rotate(${t.tilt[i]} ${TIER_PIVOTS[i][0]} ${TIER_PIVOTS[i][1]})`}>
          <path d={TIER_PATHS[i]} fill={t.tiers[i]} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        </g>
      ))}
      <g fill="none" stroke={t.garland} strokeWidth={theme === "michi" ? 3 : theme === "gotico" ? 5 : 4} strokeLinecap="round" strokeDasharray={theme === "caotico" ? "2 10" : theme === "gotico" ? "0.1 9" : theme === "michi" ? undefined : "10 7"}>
        <path d="M112 170 Q160 194 214 166" />
        <path d="M86 250 Q160 286 240 246" />
        <path d="M58 330 Q160 364 266 328" />
      </g>
      <Ornaments theme={theme} absurd={absurd} />
      <Topper theme={theme} />
      {PACKAGE_SLOTS.slice(0, shown).map((slot, i) => (
        <g key={i} transform={`translate(${slot.x} ${slot.y}) scale(${slot.s})`}>
          <PackageSvg variant={i + (theme === "dorado" ? 2 : 0)} idPrefix={`${id}-p${i}`} />
        </g>
      ))}
      {theme === "michi" && <MichiCats part="floor" onGifts={shown > 0} />}
      {extra > 0 && (
        <g transform="translate(262 330) rotate(8)">
          <rect x="-4" y="0" width="56" height="30" rx="6" fill={PAPER} stroke={INK} strokeWidth={3} />
          <text x="24" y="16" textAnchor="middle" dominantBaseline="central" fontFamily={ART_FONT} fontWeight={800} fontSize={16} fill={INK}>
            +{extra}
          </text>
        </g>
      )}
    </>
  );
}

export function Tree({
  theme,
  packages = 0,
  absurd = false,
  className,
  title,
}: {
  theme: TreeTheme;
  packages?: number;
  absurd?: boolean;
  className?: string;
  title?: string;
}) {
  return (
    <svg
      viewBox="0 0 320 416"
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      overflow="visible"
    >
      <TreeSvg theme={theme} packages={packages} absurd={absurd} />
    </svg>
  );
}
