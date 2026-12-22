import { useEffect, useState } from "react";
import { Download, Link2, Loader2, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { OwnerDashboard } from "@/lib/api";
import { canWebShare, copyText, shareTreeUrl, webShare } from "@/lib/share";
import { useI18n } from "@/i18n";

/** Builds the 1080x1920 Instagram story from real stats, entirely in the browser. */
export function StoryGenerator({ data }: { data: OwnerDashboard }) {
  const [state, setState] = useState<{ status: "idle" | "working" | "ready" | "error"; url?: string; blob?: Blob; error?: string }>({ status: "idle" });
  const publicUrl = shareTreeUrl(data.tree.slug);
  const { m } = useI18n();
  const t = m.story;

  useEffect(() => () => {
    if (state.url) URL.revokeObjectURL(state.url);
  }, [state.url]);

  if (!data.is_revealed) {
    return (
      <div className="rounded-2xl border-2 border-dashed border-ink/30 p-8">
        <h2 className="font-shout text-4xl">{t.lockedTitle}</h2>
        <p className="mt-2 text-lg text-muted-foreground">{t.lockedText}</p>
      </div>
    );
  }
  if (data.stats.total === 0) {
    return (
      <div className="rounded-2xl border-2 border-dashed border-ink/30 p-8">
        <h2 className="font-shout text-4xl">{t.emptyTitle}</h2>
        <p className="mt-2 text-lg text-muted-foreground">{t.emptyText}</p>
      </div>
    );
  }

  const generate = async () => {
    setState({ status: "working" });
    try {
      const { renderStory, canvasToBlob } = await import("@/lib/canvas");
      const canvas = await renderStory(data, publicUrl);
      const blob = await canvasToBlob(canvas);
      setState({ status: "ready", blob, url: URL.createObjectURL(blob) });
    } catch (err) {
      setState({ status: "error", error: err instanceof Error ? err.message : t.failed });
    }
  };

  const fileName = t.fileName(data.tree.slug);

  return (
    <div className="grid gap-8 md:grid-cols-[1fr_minmax(0,22rem)] md:items-start">
      <div>
        <h2 className="font-shout text-4xl sm:text-5xl">{t.title}</h2>
        <p className="mt-2 text-lg text-muted-foreground">
          {t.text(data.stats.total)}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button size="lg" onClick={generate} disabled={state.status === "working"}>
            {state.status === "working" ? <><Loader2 className="animate-spin" aria-hidden="true" /> {t.working}</> : state.status === "ready" ? t.again : t.generate}
          </Button>
        </div>
        {state.status === "error" && <p role="alert" className="mt-4 font-semibold text-berry-ink">{state.error}</p>}
        {state.status === "ready" && state.blob && state.url && (
          <div className="mt-6 flex flex-wrap gap-2">
            <Button asChild variant="forest">
              <a href={state.url} download={fileName}>
                <Download aria-hidden="true" /> {t.download}
              </a>
            </Button>
            {canWebShare() && (
              <Button
                variant="outline"
                onClick={async () => {
                  const file = new File([state.blob!], fileName, { type: "image/png" });
                  const res = await webShare({ files: [file], title: t.shareTitle, text: t.shareText });
                  if (res === "unsupported") toast.error(t.shareImageUnsupported);
                }}
              >
                <Share2 aria-hidden="true" /> {t.shareImage}
              </Button>
            )}
            <Button
              variant="outline"
              onClick={async () => {
                const res = canWebShare() ? await webShare({ title: t.shareLinkTitle, url: publicUrl }) : "unsupported";
                if (res === "unsupported") {
                  if (await copyText(publicUrl)) toast.success(t.publicCopied);
                  else toast.error(m.share.linkCopyFailed);
                }
              }}
            >
              <Link2 aria-hidden="true" /> {t.sharePublic}
            </Button>
          </div>
        )}
      </div>
      <div className="mx-auto w-full max-w-[22rem]">
        {state.status === "working" ? (
          <Skeleton className="aspect-[9/16] w-full rounded-2xl bg-ink/10" />
        ) : state.status === "ready" && state.url ? (
          <img src={state.url} width={1080} height={1920} alt={t.alt(data.tree.name, data.stats.total)} className="h-auto w-full rounded-2xl border-2 border-ink shadow-[6px_6px_0_var(--ink)]" />
        ) : (
          <div className="grid aspect-[9/16] w-full place-items-center rounded-2xl border-2 border-dashed border-ink/30 p-6 text-center text-muted-foreground">
            {t.placeholder}
          </div>
        )}
      </div>
    </div>
  );
}
