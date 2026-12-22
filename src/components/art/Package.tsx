import { BERRY, CREAM, GOLD, INK, PAPER, PINE } from "./palette";

/** Wrapping paper sets for the closed packages. Brand colours only. */
const WRAPS = [
  { box: BERRY, ribbon: GOLD, pattern: "stripes" },
  { box: PINE, ribbon: BERRY, pattern: "dots" },
  { box: GOLD, ribbon: PINE, pattern: "plain" },
  { box: CREAM, ribbon: BERRY, pattern: "stripes" },
  { box: "#4F7D61", ribbon: GOLD, pattern: "dots" },
  { box: BERRY, ribbon: PAPER, pattern: "dots" },
] as const;

export const WRAP_COUNT = WRAPS.length;

export function PackageSvg({ variant = 0, idPrefix, lidClassName }: { variant?: number; idPrefix: string; lidClassName?: string }) {
  const w = WRAPS[((variant % WRAPS.length) + WRAPS.length) % WRAPS.length];
  const pid = `${idPrefix}-pat`;
  const patternFill = w.pattern === "plain" ? w.box : `url(#${pid})`;
  const mark = w.box === CREAM || w.box === GOLD ? INK : PAPER;
  return (
    <>
      <defs>
        {w.pattern === "stripes" && (
          <pattern id={pid} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="12" height="12" fill={w.box} />
            <rect width="4" height="12" fill={mark} opacity="0.35" />
          </pattern>
        )}
        {w.pattern === "dots" && (
          <pattern id={pid} width="14" height="14" patternUnits="userSpaceOnUse">
            <rect width="14" height="14" fill={w.box} />
            <circle cx="7" cy="7" r="2.2" fill={mark} opacity="0.55" />
          </pattern>
        )}
      </defs>
      <g stroke={INK} strokeWidth={3.5} strokeLinejoin="round">
        <rect x="14" y="40" width="72" height="54" rx="4" fill={patternFill} />
        <rect x="44" y="40" width="12" height="54" fill={w.ribbon} />
      </g>
      <g className={lidClassName} style={{ transformOrigin: "50px 34px", transformBox: "view-box" }}>
        <g stroke={INK} strokeWidth={3.5} strokeLinejoin="round" strokeLinecap="round">
          <path fill={w.ribbon} d="M50 26c-8-14-26-14-24-4 2 7 14 7 24 4zM50 26c8-14 26-14 24-4-2 7-14 7-24 4z" />
          <rect x="8" y="26" width="84" height="16" rx="3" fill={patternFill} />
          <rect x="44" y="26" width="12" height="16" fill={w.ribbon} />
        </g>
      </g>
    </>
  );
}

export function Package({
  variant = 0,
  className,
  idPrefix,
  lidClassName,
  title,
}: {
  variant?: number;
  className?: string;
  idPrefix: string;
  lidClassName?: string;
  title?: string;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      overflow="visible"
    >
      <PackageSvg variant={variant} idPrefix={idPrefix} lidClassName={lidClassName} />
    </svg>
  );
}
