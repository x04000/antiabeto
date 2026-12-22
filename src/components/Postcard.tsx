import { useId, type CSSProperties } from "react";
import type { CatalogGift, PostalStyle } from "@shared/catalog.ts";
import { GiftArt } from "@/components/art/GiftArt";
import { Glyph } from "@/components/art/Glyphs";
import { BERRY, GOLD } from "@/components/art/palette";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";

interface PostcardProps {
  style: PostalStyle;
  recipient: string;
  message: string;
  sender: string | null;
  gift: Pick<CatalogGift, "name" | "art">;
  dateLabel?: string;
  className?: string;
  /** Rendered big as the focal point of a reveal. */
  hero?: boolean;
}

function Stamp({ gift, tone }: { gift: PostcardProps["gift"]; tone: "light" | "gold" | "sepia" }) {
  const { m } = useI18n();
  const bg = tone === "gold" ? "#2a2414" : tone === "sepia" ? "#F3E6C9" : "#FFFDF8";
  return (
    <div className="relative shrink-0 rotate-3" aria-hidden="true">
      <div className="perforated p-[7px]" style={{ background: tone === "gold" ? GOLD : "#D9CDB4" }}>
        <div className="flex size-[78px] flex-col items-center justify-between p-1 sm:size-[92px]" style={{ background: bg }}>
          <GiftArt art={gift.art} className="size-[58px] sm:size-[70px]" />
          <span className={cn("font-shout text-[9px] leading-none", tone === "gold" ? "text-gold" : "text-ink")}>{m.postcard.stamp}</span>
        </div>
      </div>
    </div>
  );
}

function Postmark({ color, label }: { color: string; label: string }) {
  const arcId = `pm-${useId().replace(/:/g, "")}`;
  return (
    <svg viewBox="0 0 120 120" className="pointer-events-none absolute -top-2 right-16 size-24 -rotate-12 opacity-70 sm:right-24 sm:size-28" aria-hidden="true">
      <circle cx="60" cy="60" r="44" fill="none" stroke={color} strokeWidth="3" />
      <circle cx="60" cy="60" r="34" fill="none" stroke={color} strokeWidth="1.5" />
      <path id={arcId} d="M24 60a36 36 0 1 1 72 0" fill="none" />
      <text fontSize="11" fontWeight="800" fill={color} fontFamily="'Bricolage Grotesque Variable', sans-serif" letterSpacing="1">
        <textPath href={`#${arcId}`} startOffset="50%" textAnchor="middle">{label}</textPath>
      </text>
      <path d="M8 74h104M8 82h104M8 90h104" stroke={color} strokeWidth="2" />
    </svg>
  );
}

export function Postcard({ style, recipient, message, sender, gift, dateLabel, className, hero }: PostcardProps) {
  const { m } = useI18n();
  const t = m.postcard;
  const from = sender ? t.from(sender) : t.fromAnonymous;
  const year = new Date().getFullYear();
  const msgSize = hero ? "text-[26px] sm:text-[30px]" : "text-[24px] sm:text-[26px]";

  if (style === "lujo") {
    return (
      <article className={cn("relative overflow-hidden rounded-[6px] border-2 border-ink bg-[#151515] p-3 text-cream shadow-[6px_6px_0_var(--ink)]", className)}>
        <div className="relative rounded-[2px] border-2 border-gold p-5 outline outline-1 -outline-offset-[8px] outline-gold/60 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="font-serif text-xs font-semibold tracking-[0.2em] text-gold">{t.luxuryKicker}</p>
              <p className="mt-2 font-serif text-2xl text-gold italic">{t.to(recipient)}</p>
            </div>
            <Stamp gift={gift} tone="gold" />
          </div>
          <p className="mt-4 font-serif text-xl leading-snug whitespace-pre-wrap break-words italic sm:text-2xl">{message}</p>
          <p className="mt-5 font-serif text-lg text-gold">{from}</p>
          <p className="mt-1 text-sm text-[#d9cfb8]">{gift.name}{dateLabel ? ` · ${dateLabel}` : ""}</p>
        </div>
      </article>
    );
  }

  if (style === "certificado") {
    return (
      <article
        className={cn("relative overflow-hidden rounded-[4px] border-2 border-ink bg-paper p-3 text-ink shadow-[6px_6px_0_var(--ink)]", className)}
        style={{ backgroundImage: "repeating-radial-gradient(circle at 0 0, transparent 0 9px, rgb(23 37 29 / 0.05) 9px 10px)" } as CSSProperties}
      >
        <div className="relative border-[3px] border-double border-pine bg-paper/90 p-5 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="font-serif text-[11px] font-bold tracking-[0.18em] text-pine">{t.certKicker(`${String(year).slice(2)}-${gift.name.length * 37}`)}</p>
              <h3 className="mt-2 font-serif text-2xl leading-tight font-black sm:text-3xl">{t.certTitle}</h3>
              <p className="mt-1 font-serif text-base">{t.certBody.before}<strong>{recipient}</strong>{t.certBody.middle}<em>{t.certLowercaseGift ? gift.name.charAt(0).toLocaleLowerCase() + gift.name.slice(1) : gift.name}</em>{t.certBody.after}</p>
            </div>
            <Stamp gift={gift} tone="light" />
          </div>
          <p className={cn("mt-4 font-hand leading-tight whitespace-pre-wrap break-words", msgSize)}>{message}</p>
          <div className="mt-5 flex items-end justify-between gap-4">
            <div>
              <p className="font-hand text-2xl">{sender ?? t.certIllegible}</p>
              <p className="border-t-2 border-ink/60 pt-1 text-xs font-bold">{sender ? t.certSigned : t.certAnonymous}{dateLabel ? ` · ${dateLabel}` : ""}</p>
            </div>
            <svg viewBox="0 0 64 64" className="size-16 shrink-0 animate-stamp" aria-hidden="true">
              <circle cx="32" cy="32" r="26" fill={BERRY} stroke="#171717" strokeWidth="3" />
              <circle cx="32" cy="32" r="19" fill="none" stroke="#FFFDF8" strokeWidth="2" strokeDasharray="3 3" />
              <text x="32" y="33" textAnchor="middle" dominantBaseline="central" fontSize="10" fontWeight="800" fill="#171717" fontFamily="'Bricolage Grotesque Variable', sans-serif">{t.certSeal}</text>
            </svg>
          </div>
        </div>
      </article>
    );
  }

  if (style === "cutre") {
    return (
      <article className={cn("relative -rotate-1 overflow-hidden rounded-[2px] border-[3px] border-dashed border-pine bg-gold p-5 text-ink shadow-[6px_6px_0_var(--ink)] sm:p-7", className)}>
        <svg viewBox="0 0 64 64" className="absolute -top-3 -left-3 size-16 rotate-12" aria-hidden="true"><Glyph name="star" fill={BERRY} light="#fff" /></svg>
        <svg viewBox="0 0 64 64" className="absolute right-24 bottom-2 size-10 -rotate-12 sm:right-28" aria-hidden="true"><Glyph name="star" fill="#4F7D61" light="#fff" /></svg>
        <div className="flex items-start justify-between gap-4">
          <p
            className="font-hand text-[34px] leading-none font-bold text-ink sm:text-[42px]"
            style={{ textShadow: "3px 3px 0 #D75C4D" }}
          >
            {t.tackyHello(recipient)}
          </p>
          <Stamp gift={gift} tone="light" />
        </div>
        <p className={cn("mt-3 font-hand leading-tight font-semibold whitespace-pre-wrap break-words", msgSize)}>{message}</p>
        <p className="mt-4 font-hand text-2xl font-bold">{from}</p>
        <p className="text-sm font-bold">{gift.name}{dateLabel ? ` · ${dateLabel}` : ""}</p>
      </article>
    );
  }

  const vintage = style === "vintage";
  return (
    <article
      className={cn(
        "relative overflow-hidden rounded-[6px] border-2 border-ink p-[10px] shadow-[6px_6px_0_var(--ink)]",
        vintage ? "bg-[#E9DCC0]" : "",
        className,
      )}
      style={
        vintage
          ? undefined
          : { background: `repeating-linear-gradient(-45deg, ${BERRY} 0 14px, #FFFDF8 14px 24px, #263D30 24px 38px, #FFFDF8 38px 48px)` }
      }
    >
      <div className={cn("relative rounded-[3px] p-5 sm:p-7", vintage ? "border-2 border-[#8a6f4d]/60 bg-[#F3E6C9] text-[#3b2e1e]" : "bg-paper text-ink")}>
        <Postmark color={vintage ? "#8a6f4d" : "#A93C2F"} label={`ANTIABETO · ${year}`} />
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className={cn("text-xs font-bold tracking-wide", vintage ? "font-serif italic" : "")}>{vintage ? t.vintageKicker : t.classicKicker}</p>
            <p className={cn("mt-1 text-2xl leading-tight", vintage ? "font-serif italic" : "font-shout text-3xl")}>{t.to(recipient)}</p>
          </div>
          <Stamp gift={gift} tone={vintage ? "sepia" : "light"} />
        </div>
        <p
          className={cn(
            "mt-4 leading-tight whitespace-pre-wrap break-words",
            vintage ? "font-serif text-xl italic sm:text-2xl" : cn("font-hand paper-lines", msgSize),
          )}
        >
          {message}
        </p>
        <p className={cn("mt-5 text-2xl", vintage ? "font-serif italic" : "font-hand font-bold")}>{from}</p>
        <p className="text-sm opacity-80">{gift.name}{dateLabel ? ` · ${dateLabel}` : ""}</p>
      </div>
    </article>
  );
}
