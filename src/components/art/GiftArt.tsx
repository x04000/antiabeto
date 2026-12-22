import type { GiftArt as GiftArtSpec } from "@shared/catalog.ts";
import { getMessages } from "@/i18n";
import { Glyph } from "./Glyphs";
import { ART_FONT, BERRY, GOLD, HUES, INK, PAPER, PINE } from "./palette";

/**
 * Renders a catalog gift as an illustration. Each category has its own
 * "container" (trophy, medal, kit box, potion, crystal ball, ticket, diploma,
 * sash) so a category is recognisable at a glance, and each gift adds its own
 * glyph and engraving so no two cards look the same.
 */
const S = { stroke: INK, strokeWidth: 4, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

function Label({ text, x, y, width, size = 18, fill = INK, rotate = 0 }: { text: string; x: number; y: number; width: number; size?: number; fill?: string; rotate?: number }) {
  // Approximate width of condensed bold caps; shrink long labels to fit.
  const estimated = text.length * size * 0.56;
  const fontSize = estimated > width ? Math.max(9, (width / (text.length * 0.56))) : size;
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      dominantBaseline="central"
      fontFamily={ART_FONT}
      fontWeight={800}
      fontSize={fontSize}
      fill={fill}
      style={{ fontVariationSettings: '"wdth" 75' }}
      transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined}
    >
      {text}
    </text>
  );
}

function Shadow({ cx = 100, cy = 182, rx = 58 }: { cx?: number; cy?: number; rx?: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={8} fill={INK} opacity={0.12} />;
}

export function GiftArtSvg({ art }: { art: GiftArtSpec }) {
  const hue = HUES[art.hue ?? "berry"];
  const glyph = art.glyph;

  switch (art.kind) {
    case "object":
      return (
        <>
          <circle cx="100" cy="96" r="78" fill={hue.light} />
          <path d="M40 40l8 3M160 150l-6-4M154 36l4 8" stroke={INK} strokeWidth={4} strokeLinecap="round" opacity={0.5} />
          <Shadow cx={100} cy={176} rx={46} />
          {glyph && <Glyph name={glyph} fill={hue.main} light={hue.light} x={34} y={30} size={132} />}
        </>
      );

    case "trophy":
      return (
        <>
          <Shadow />
          <g {...S}>
            <path fill="none" strokeWidth={10} stroke={INK} d="M52 58c-24 0-24 40 6 40M148 58c24 0 24 40-6 40" />
            <path fill="none" strokeWidth={5} stroke={GOLD} d="M52 58c-24 0-24 40 6 40M148 58c24 0 24 40-6 40" />
            <path fill={GOLD} d="M50 36h100v34c0 30-22 50-50 50S50 100 50 70z" />
            <path fill={GOLD} d="M88 118h24l6 26H82z" />
            <rect x="58" y="144" width="84" height="32" rx="4" fill={PINE} />
            <rect x="70" y="151" width="60" height="18" rx="2" fill={hue === HUES.gold ? PAPER : hue.light} />
            <path fill="none" stroke={PAPER} strokeWidth={4} d="M64 48v22" opacity={0.8} />
          </g>
          <Label text={art.label ?? ""} x={100} y={160} width={54} size={14} />
          {glyph ? <Glyph name={glyph} fill={hue.main} light={hue.light} x={74} y={50} size={52} /> : <Label text="1º" x={100} y={78} width={60} size={34} />}
        </>
      );

    case "medal":
      return (
        <>
          <Shadow cy={184} rx={40} />
          <g {...S}>
            <path fill={hue === HUES.gold ? BERRY : hue.main} d="M62 14h30l18 62H80z" />
            <path fill={PINE} d="M138 14h-30L90 76h30z" />
            <circle cx="100" cy="122" r="56" fill={GOLD} />
            <circle cx="100" cy="122" r="42" fill="#F2DC9B" />
          </g>
          <path d="M100 86l6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2z" fill={INK} opacity={0.85} />
          <Label text={art.label ?? ""} x={100} y={142} width={70} size={17} />
        </>
      );

    case "plaque":
      return (
        <>
          <Shadow />
          <g {...S}>
            <path fill={PINE} d="M30 24h140v108c0 26-30 44-70 52-40-8-70-26-70-52z" />
            <path fill="none" stroke={GOLD} strokeWidth={4} d="M42 36h116v94c0 20-24 36-58 44-34-8-58-24-58-44z" />
            <rect x="52" y="122" width="96" height="26" rx="3" fill={GOLD} />
          </g>
          {glyph && <Glyph name={glyph} fill={hue.main} light={hue.light} x={66} y={46} size={68} />}
          <Label text={art.label ?? ""} x={100} y={135} width={84} size={17} />
        </>
      );

    case "kit":
      return (
        <>
          <Shadow />
          <g {...S}>
            <path fill="none" strokeWidth={8} d="M76 46V32c0-6 4-10 10-10h28c6 0 10 4 10 10v14" />
            <rect x="22" y="46" width="156" height="126" rx="14" fill={hue.main} />
            <path fill="none" d="M22 82h156" />
            <rect x="48" y="96" width="104" height="62" rx="6" fill={PAPER} />
          </g>
          <g {...S} strokeWidth={3}>
            <path fill={PAPER} d="M92 54h16v8h8v12h-8v-2H92v2h-8V62h8z" />
          </g>
          {glyph && <Glyph name={glyph} fill={hue.main === GOLD ? BERRY : hue.main} light={hue.light} x={56} y={104} size={46} />}
          <Label text={art.label ?? "KIT"} x={126} y={127} width={46} size={15} />
        </>
      );

    case "potion":
      return (
        <>
          <Shadow cy={186} rx={50} />
          <g {...S}>
            <rect x="80" y="14" width="40" height="22" rx="4" fill="#C9A26A" />
            <path fill={PAPER} d="M84 36h32v28c26 10 42 32 42 58 0 34-26 58-58 58s-58-24-58-58c0-26 16-48 42-58z" />
            <path fill={hue.main} d="M46 118h108c2 34-24 58-54 58s-56-24-54-58z" />
            <circle cx="100" cy="132" r="26" fill={PAPER} />
          </g>
          <circle cx="66" cy="104" r="5" fill="none" stroke={INK} strokeWidth={3} />
          <circle cx="132" cy="96" r="4" fill="none" stroke={INK} strokeWidth={3} />
          <circle cx="124" cy="76" r="3" fill="none" stroke={INK} strokeWidth={3} />
          {glyph && <Glyph name={glyph} fill={hue.main} light={hue.light} x={80} y={112} size={40} />}
        </>
      );

    case "ball":
      return (
        <>
          <Shadow cy={186} rx={56} />
          <g {...S}>
            <path fill={PINE} d="M48 164h104l10 20H38z" />
            <path fill={GOLD} d="M58 150h84l10 16H48z" />
            <circle cx="100" cy="88" r="70" fill="#DDE6E8" />
            <circle cx="100" cy="88" r="70" fill={hue.light} opacity={0.6} stroke="none" />
          </g>
          <path d="M62 52c8-12 22-18 34-18" stroke={PAPER} strokeWidth={8} strokeLinecap="round" fill="none" />
          <path d="M150 120l4 8 8 4-8 4-4 8-4-8-8-4 8-4z" fill={GOLD} stroke={INK} strokeWidth={2} />
          {glyph && <Glyph name={glyph} fill={hue.main} light={PAPER} x={58} y={48} size={84} />}
        </>
      );

    case "ticket":
      return (
        <>
          <g transform="rotate(-8 100 100)">
            <ellipse cx="104" cy="160" rx="78" ry="8" fill={INK} opacity={0.12} />
            <g {...S}>
              <path fill={hue.main} d="M14 50h172v28a14 14 0 0 0 0 28v28H14v-28a14 14 0 0 0 0-28z" />
              <path fill="none" strokeDasharray="2 9" d="M140 52v80" />
            </g>
            <Label text={getMessages().gift.ticketLine} x={76} y={64} width={110} size={10} fill={INK} />
            <rect x="28" y="76" width="98" height="38" rx="4" fill={PAPER} stroke={INK} strokeWidth={3} />
            <Label text={art.label ?? ""} x={77} y={95} width={88} size={19} />
            <Label text="Nº 0001" x={76} y={124} width={60} size={10} />
            {glyph ? (
              <Glyph name={glyph} fill={PAPER} light={hue.light} x={144} y={74} size={38} />
            ) : (
              <Label text="★" x={163} y={92} width={30} size={28} />
            )}
          </g>
        </>
      );

    case "diploma":
      return (
        <>
          <Shadow />
          <g {...S}>
            <path fill={PAPER} d="M30 30h140v120H30z" />
            <path fill="#EFE6D2" d="M22 22c8 0 12 4 12 10s-4 10-12 10-8-20 0-20zM178 138c-8 0-12 4-12 10s4 10 12 10 8-20 0-20z" />
            <path fill="none" stroke={GOLD} strokeWidth={3} d="M42 42h116v96H42z" />
          </g>
          <Label text="DIPLOMA OFICIAL" x={100} y={58} width={100} size={12} />
          <path d="M60 70h80" stroke={INK} strokeWidth={2} />
          <Label text={art.label ?? ""} x={100} y={90} width={104} size={20} />
          <path d="M62 112h50M62 122h36" stroke={INK} strokeWidth={2} opacity={0.5} />
          <g {...S} strokeWidth={3}>
            <path fill={BERRY} d="M132 126l-8 40 14-8 8 12 4-42z" />
            <circle cx="140" cy="124" r="20" fill={hue.main === GOLD ? BERRY : hue.main} />
          </g>
          {glyph && <Glyph name={glyph} fill={GOLD} light={PAPER} x={127} y={111} size={26} />}
        </>
      );

    case "sash":
      return (
        <>
          <Shadow />
          <g {...S}>
            <path fill={hue.main} d="M56 10l34 0 64 150-30 16z" />
            <path fill={GOLD} d="M100 120l-14 54 14-8 14 8-14-54z" />
            <circle cx="104" cy="118" r="30" fill={GOLD} />
            <circle cx="104" cy="118" r="21" fill="#F2DC9B" />
          </g>
          <Label text={art.label ?? ""} x={96} y={60} width={64} size={15} fill={hue.main === GOLD ? INK : PAPER} rotate={67} />
          {glyph && <Glyph name={glyph} fill={hue.main} light={hue.light} x={86} y={100} size={36} />}
        </>
      );
  }
}

export function GiftArt({
  art,
  className,
  title,
}: {
  art: GiftArtSpec;
  className?: string;
  /** When set, the illustration is announced to screen readers. */
  title?: string;
}) {
  return (
    <svg
      viewBox="0 0 200 200"
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      xmlns="http://www.w3.org/2000/svg"
    >
      <GiftArtSvg art={art} />
    </svg>
  );
}
