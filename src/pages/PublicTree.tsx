import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { KeyRound, Lock, LockOpen } from "lucide-react";
import { GiftMark } from "@/components/art/Brand";
import { Package } from "@/components/art/Package";
import { Tree } from "@/components/art/Tree";
import { ShareActions } from "@/components/ShareActions";
import { ConfigErrorState, ErrorState, NotFoundState, TreePageSkeleton } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { backend, ApiError, type PublicTreeResponse } from "@/lib/api";
import { formatDateTime } from "@/lib/dates";
import { recallOwner } from "@/lib/owner-store";
import { shareTreeUrl } from "@/lib/share";
import { giftCountText } from "@/lib/stats";
import { getMessages, useI18n } from "@/i18n";

type Load = { state: "loading" } | { state: "ok"; data: PublicTreeResponse } | { state: "notfound" } | { state: "error"; message: string };

export function usePublicTree(slug: string | undefined) {
  const [load, setLoad] = useState<Load>({ state: "loading" });
  const fetchTree = useCallback(async () => {
    if (!backend || !slug) return;
    setLoad({ state: "loading" });
    try {
      setLoad({ state: "ok", data: await backend.getTree(slug) });
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) setLoad({ state: "notfound" });
      else setLoad({ state: "error", message: err instanceof Error ? err.message : getMessages().tree.loadFailed });
    }
  }, [slug]);
  useEffect(() => {
    void fetchTree();
  }, [fetchTree]);
  return { load, reload: fetchTree };
}

export default function PublicTree() {
  const { slug = "" } = useParams();
  const { load, reload } = usePublicTree(slug);
  const { m } = useI18n();
  const t = m.tree;

  if (!backend) return <ConfigErrorState />;
  if (load.state === "loading") return <TreePageSkeleton />;
  if (load.state === "notfound") return <NotFoundState kind="tree" />;
  if (load.state === "error") return <ErrorState message={load.message} onRetry={reload} />;

  const { tree } = load.data;
  const isOwner = Boolean(recallOwner(tree.slug));
  const shown = Math.min(tree.gift_count, 24);

  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 md:grid-cols-[1fr_1.1fr] md:py-14">
        <div className="relative order-2 rounded-[22px] border-2 border-ink bg-paper p-5 md:order-1">
          <Tree
            theme={tree.theme}
            packages={tree.gift_count}
            className="mx-auto w-full max-w-[380px]"
            title={t.artTitle(tree.name, tree.gift_count)}
          />
        </div>
        <div className="order-1 md:order-2">
          <h1 className="font-shout text-[clamp(2.8rem,10vw,5.5rem)]">
            {t.titleA} <span className="text-berry">{tree.name}</span>
          </h1>
          <p className="mt-4 text-xl font-semibold">{t.lead}</p>
          <p className="mt-2 text-lg text-muted-foreground" aria-live="polite">{giftCountText(tree.name, tree.gift_count)}</p>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <Button asChild size="xl">
              <Link to={`/a/${tree.slug}/regalar`}>
                {t.giftCta} <GiftMark className="size-7" />
              </Link>
            </Button>
          </div>
          <p className="mt-5 inline-flex items-center gap-2 rounded-lg bg-ink/6 px-3 py-2 text-[15px]">
            {tree.is_revealed ? <LockOpen className="size-4" aria-hidden="true" /> : <Lock className="size-4" aria-hidden="true" />}
            {tree.is_revealed
              ? t.revealedNote(tree.name)
              : t.lockedNote(formatDateTime(tree.reveal_at))}
          </p>
          {isOwner && (
            <p className="mt-4">
              <Link to={`/admin/${tree.slug}`} className="inline-flex min-h-11 items-center gap-2 font-bold text-berry-ink underline decoration-2 underline-offset-4">
                <KeyRound className="size-4" aria-hidden="true" /> {t.ownerLink}
              </Link>
            </p>
          )}
        </div>
      </section>

      {tree.gift_count > 0 && (
        <section aria-labelledby="bajo-el-arbol" className="mx-auto max-w-6xl px-4 pb-6">
          <h2 id="bajo-el-arbol" className="font-shout text-3xl">{t.underTitle}</h2>
          <p className="text-muted-foreground">{t.underText}</p>
          <ul className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-6 lg:grid-cols-8" aria-label={t.packagesAria(tree.gift_count)}>
            {Array.from({ length: shown }, (_, i) => (
              <li key={i} className="aspect-square rounded-xl bg-paper p-2 transition-transform hover:animate-wiggle">
                <Package variant={i} idPrefix={`pub-${i}`} className="size-full" />
              </li>
            ))}
            {tree.gift_count > shown && (
              <li className="grid aspect-square place-items-center rounded-xl border-2 border-dashed border-ink/40 font-shout text-2xl">+{tree.gift_count - shown}</li>
            )}
          </ul>
        </section>
      )}

      <section aria-labelledby="como-va" className="mx-auto max-w-6xl px-4 py-12">
        <Separator className="mb-10 bg-ink/15" />
        <div className="grid gap-8 md:grid-cols-[1.2fr_1fr]">
          <div>
            <h2 id="como-va" className="font-shout text-4xl">{t.howTitle}</h2>
            <ol className="mt-4 space-y-3 text-lg">
              <li><strong>{t.how1Strong}</strong>{t.how1}</li>
              <li><strong>{t.how2Strong}</strong>{t.how2(tree.name, tree.allow_anonymous)}</li>
              <li><strong>{t.how3Strong(tree.name)}</strong>{t.how3}</li>
            </ol>
          </div>
          <div className="rounded-xl border-2 border-ink bg-paper p-5">
            <h2 className="font-shout text-2xl">{t.passTitle}</h2>
            <p className="mt-1 text-muted-foreground">{t.passText}</p>
            <ShareActions
              className="mt-4"
              url={shareTreeUrl(tree.slug)}
              title={m.share.treeTitle(tree.name)}
              text={m.share.friendText(tree.name)}
              invite={{ name: tree.name, slug: tree.slug, theme: tree.theme, count: tree.gift_count }}
            />
          </div>
        </div>
      </section>
    </>
  );
}
