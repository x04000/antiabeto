import { cn } from "@/lib/utils";
import { BERRY, GOLD, INK } from "./palette";

/**
 * Brand mark: a three-tier tree with its star knocked crooked. It replaces the
 * tree emoji of the original brief (owner decision: SVG instead of emoji).
 */
export function TreeMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <g stroke={INK} strokeWidth={2.5} strokeLinejoin="round">
        <path d="M20 9 30 21H10z" fill="#2F5E43" />
        <path d="M20 15 34 31H6z" fill="#2F5E43" />
        <rect x="17" y="31" width="6" height="6" fill="#7A5232" />
        <circle cx="15" cy="26" r="2.4" fill={BERRY} />
        <circle cx="25" cy="22" r="2" fill={GOLD} />
      </g>
      <path d="M24 1.5l1.6 3.4 3.7.4-2.8 2.5.8 3.7-3.3-1.9-3.2 1.9.7-3.7-2.7-2.5 3.7-.4z" fill={GOLD} stroke={INK} strokeWidth={1.8} strokeLinejoin="round" transform="rotate(22 24 6)" />
    </svg>
  );
}

export function Wordmark({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <TreeMark className="size-8 shrink-0" />
      <span className={cn("font-shout text-[22px] leading-none", inverted ? "text-cream" : "text-ink")}>
        Anti<span className={inverted ? "text-gold" : "text-berry-ink"}>abeto</span>
      </span>
    </span>
  );
}

/** Gift icon used inside CTAs ("HACERLE UN REGALO", "ENVIAR MI REGALO"). */
export function GiftMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <g stroke="currentColor" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" fill="none">
        <path d="M12 7c-2-4-7-4-6.5-1 .4 2 4 2 6.5 1zM12 7c2-4 7-4 6.5-1-.4 2-4 2-6.5 1z" />
        <rect x="3" y="7" width="18" height="5" rx="1" />
        <path d="M5 12v8h14v-8M12 7v13" />
      </g>
    </svg>
  );
}
