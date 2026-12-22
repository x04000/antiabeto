import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import { Glyph } from "@/components/art/Glyphs";
import { HUES } from "@/components/art/palette";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useI18n } from "@/i18n";
import { privateKeyDetected } from "@/lib/config";
import type { GlyphName } from "@shared/catalog.ts";

export function StateCard({
  glyph = "ghost",
  title,
  children,
  actions,
}: {
  glyph?: GlyphName;
  title: string;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-16 text-center">
      <svg viewBox="0 0 64 64" className="size-24 -rotate-6" aria-hidden="true">
        <Glyph name={glyph} fill={HUES.berry.main} light={HUES.berry.light} />
      </svg>
      <h1 className="font-shout text-4xl sm:text-5xl">{title}</h1>
      {children && <div className="text-lg text-muted-foreground">{children}</div>}
      {actions && <div className="mt-2 flex flex-wrap justify-center gap-3">{actions}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { m } = useI18n();
  return (
    <StateCard
      glyph="heartbreak"
      title={m.states.brokenTitle}
      actions={
        <>
          {onRetry && (
            <Button onClick={onRetry}>
              <RefreshCw aria-hidden="true" /> {m.common.retry}
            </Button>
          )}
          <Button asChild variant="outline">
            <Link to="/">{m.common.goHome}</Link>
          </Button>
        </>
      }
    >
      <p role="alert">{message}</p>
    </StateCard>
  );
}

export function NotFoundState({ kind = "page" }: { kind?: "page" | "tree" }) {
  const { m } = useI18n();
  return (
    <StateCard
      glyph="compass"
      title={m.states.notFoundTitle}
      actions={
        <>
          <Button asChild>
            <Link to="/crear">{m.common.createMine}</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/">{m.common.goHome}</Link>
          </Button>
        </>
      }
    >
      <p>{kind === "tree" ? m.states.treeNotFoundText : m.states.notFoundText}</p>
    </StateCard>
  );
}

/** Shown when a production build has no Supabase configuration. Never pretends to save. */
export function ConfigErrorState() {
  const { m } = useI18n();
  return (
    <StateCard glyph="battery" title={m.states.configTitle}>
      <p role="alert">{privateKeyDetected ? m.states.configPrivateKey : m.states.configMissing}</p>
    </StateCard>
  );
}

export function TreePageSkeleton() {
  const { m } = useI18n();
  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-2" aria-busy="true" aria-live="polite">
      <span className="sr-only">{m.states.loadingTree}</span>
      <Skeleton className="aspect-[4/5] w-full rounded-2xl bg-ink/8" />
      <div className="space-y-4">
        <Skeleton className="h-6 w-40 bg-ink/8" />
        <Skeleton className="h-24 w-full bg-ink/8" />
        <Skeleton className="h-6 w-3/4 bg-ink/8" />
        <Skeleton className="h-14 w-60 bg-ink/8" />
      </div>
    </div>
  );
}
