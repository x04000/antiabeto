import { Link } from "react-router-dom";
import { Coffee } from "lucide-react";
import { Glyph } from "@/components/art/Glyphs";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n";
import { KOFI_URL } from "@/lib/config";

/**
 * Ko-fi page. Honest by design: says who made the site, that it is optional and
 * that it unlocks nothing. No goals, counters or invented supporters.
 */
export default function Support() {
  const { m } = useI18n();
  const t = m.support;
  return (
    <div className="mx-auto grid max-w-5xl items-center gap-10 px-4 py-12 md:grid-cols-[1.3fr_1fr] md:py-20">
      <div>
        <p className="flex items-center gap-1.5 text-sm font-bold text-muted-foreground">
          <Coffee className="size-4" aria-hidden="true" /> {t.kicker}
        </p>
        <h1 className="mt-1 font-shout text-5xl sm:text-7xl">{t.title}</h1>
        <p className="mt-5 text-xl leading-snug font-semibold">{t.lead}</p>
        <p className="mt-3 text-lg text-muted-foreground">{t.body}</p>
        <h2 className="mt-8 font-shout text-2xl">{t.whereTitle}</h2>
        <p className="mt-1 text-lg">{t.where}</p>
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Button asChild size="xl">
            <a href={KOFI_URL} target="_blank" rel="noopener noreferrer">
              <Coffee className="size-6" aria-hidden="true" /> {t.cta}
              <span className="sr-only"> {m.common.opensInNewTab}</span>
            </a>
          </Button>
          <Link to="/crear" className="inline-flex min-h-11 items-center font-bold text-berry-ink underline decoration-2 underline-offset-4">
            {t.back}
          </Link>
        </div>
        <p className="mt-4 max-w-lg text-sm text-muted-foreground">{t.note}</p>
      </div>
      {/* A steaming mug drawn in the site's sticker style, wearing a gift bow: coffee, but make it AntiAbeto. */}
      <div className="mx-auto w-full max-w-[320px] -rotate-3 rounded-[22px] border-2 border-ink bg-paper p-6 shadow-[6px_6px_0_var(--ink)]" aria-hidden="true">
        <svg viewBox="0 0 200 200" className="w-full">
          <g stroke="#171717" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none">
            <path d="M78 38c-8 10 8 16 0 28M100 30c-8 12 8 18 0 32M122 38c-8 10 8 16 0 28" />
          </g>
          <path d="M44 78h112l-10 92a12 12 0 0 1-12 10H66a12 12 0 0 1-12-10z" fill="#D75C4D" stroke="#171717" strokeWidth="5" strokeLinejoin="round" />
          <path d="M152 96c26-4 30 38 0 40" fill="none" stroke="#171717" strokeWidth="5" strokeLinecap="round" />
          <rect x="40" y="70" width="120" height="16" rx="6" fill="#FFFDF8" stroke="#171717" strokeWidth="5" />
          <path d="M98 86v92M102 86v92" stroke="#E6C878" strokeWidth="8" />
          <Glyph name="star" fill="#E6C878" light="#fff" x={72} y={106} size={56} />
        </svg>
      </div>
    </div>
  );
}
