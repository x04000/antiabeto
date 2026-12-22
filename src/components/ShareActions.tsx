import { useEffect, useState } from "react";
import { Check, Copy, Download, Link2, Loader2, Share2 } from "lucide-react";
import { toast } from "sonner";
import type { TreeTheme } from "@shared/catalog.ts";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useI18n } from "@/i18n";
import { canWebShare, copyText, webShare, whatsappUrl } from "@/lib/share";
import { cn } from "@/lib/utils";

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.8-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.1 5.1 0 0 0 1.1 2.7 11.6 11.6 0 0 0 4.4 3.9c1.6.7 2.3.8 3.1.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3z" />
    </svg>
  );
}

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export interface InviteTree {
  name: string;
  slug: string;
  theme: TreeTheme;
  count: number;
}

type InviteState = { status: "working" } | { status: "ready"; blob: Blob; url: string } | { status: "error" };

/**
 * Instagram has no share URL for links from the web. The honest flow is: an image for the
 * story (shared through the phone's share sheet or downloaded) plus the link, already
 * copied, for Instagram's own "Link" sticker.
 */
function InstagramShare({ tree, url }: { tree: InviteTree; url: string }) {
  const { m } = useI18n();
  const t = m.share;
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<InviteState>({ status: "working" });
  const fileName = t.igFile(tree.slug);

  useEffect(() => () => {
    if (state.status === "ready") URL.revokeObjectURL(state.url);
  }, [state]);

  const generate = async () => {
    setState({ status: "working" });
    try {
      const { renderInvite, canvasToBlob } = await import("@/lib/canvas");
      const blob = await canvasToBlob(await renderInvite({ name: tree.name, theme: tree.theme, count: tree.count, url }));
      setState({ status: "ready", blob, url: URL.createObjectURL(blob) });
    } catch {
      setState({ status: "error" });
    }
  };

  const copyLink = async () => {
    if (await copyText(url)) toast.success(t.igCopied);
    else toast.error(t.linkCopyFailed);
  };

  const file = state.status === "ready" ? new File([state.blob], fileName, { type: "image/png" }) : null;
  const canShareFile = !!file && canWebShare() && !!navigator.canShare?.({ files: [file] });

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={() => {
          // Copy inside the click: browsers only allow clipboard writes from a user gesture.
          void copyLink();
          setOpen(true);
          void generate();
        }}
      >
        <InstagramIcon className="size-5" /> {t.igButton}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-shout text-3xl">{t.igTitle}</DialogTitle>
            <DialogDescription>{t.igIntro}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-5 sm:grid-cols-[9rem_1fr] sm:items-start">
            <div className="mx-auto w-36" aria-live="polite">
              {state.status === "ready" ? (
                <img src={state.url} alt={t.igAlt(tree.name)} width={1080} height={1920} className="h-auto w-full rounded-lg border-2 border-ink" />
              ) : state.status === "working" ? (
                <Skeleton className="aspect-[9/16] w-full rounded-lg">
                  <span className="sr-only">{t.igWorking}</span>
                </Skeleton>
              ) : (
                <div className="flex aspect-[9/16] w-full flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-ink/40 p-3 text-center">
                  <p role="alert" className="text-sm font-semibold text-berry-ink">{t.igFailed}</p>
                  <Button type="button" size="sm" variant="outline" onClick={generate}>{m.common.retry}</Button>
                </div>
              )}
            </div>
            <ol className="list-decimal space-y-3 pl-5 text-[15px] marker:font-bold">
              <li>{t.igStep1}</li>
              <li>{t.igStep2}</li>
            </ol>
          </div>
          <div className="flex flex-wrap gap-2">
            {canShareFile && (
              <Button
                type="button"
                variant="forest"
                onClick={async () => {
                  const res = await webShare({ files: [file!] });
                  if (res === "unsupported") toast.error(m.story.shareImageUnsupported);
                }}
              >
                <Share2 aria-hidden="true" /> {t.igShare}
              </Button>
            )}
            {state.status === "ready" ? (
              <Button asChild variant={canShareFile ? "outline" : "forest"}>
                <a href={state.url} download={fileName}>
                  <Download aria-hidden="true" /> {t.igDownload}
                </a>
              </Button>
            ) : (
              <Button type="button" variant="forest" disabled>
                {state.status === "working" ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Download aria-hidden="true" />} {t.igDownload}
              </Button>
            )}
            <Button type="button" variant="outline" onClick={copyLink}>
              <Link2 aria-hidden="true" /> {t.copyLink}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Copyable read-only link with an accessible label. */
export function CopyField({ id, label, value, hint, tone = "default" }: { id: string; label: string; value: string; hint?: string; tone?: "default" | "secret" }) {
  const [copied, setCopied] = useState(false);
  const { m } = useI18n();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="font-bold">
        {label}
      </Label>
      <div className="flex gap-2">
        <Input
          id={id}
          readOnly
          value={value}
          onFocus={(e) => e.currentTarget.select()}
          className={cn("font-mono text-sm", tone === "secret" && "border-berry-ink bg-[#FBEDEA]")}
        />
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={m.common.copyLabel(label)}
              onClick={async () => {
                const ok = await copyText(value);
                if (ok) {
                  setCopied(true);
                  toast.success(m.common.copied);
                  setTimeout(() => setCopied(false), 1800);
                } else {
                  toast.error(m.common.copyFailed);
                }
              }}
            >
              {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{m.common.copy}</TooltipContent>
        </Tooltip>
      </div>
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** WhatsApp, Instagram, copy and native share for a public link. Every button does something real. */
export function ShareActions({ url, text, title, invite, className }: { url: string; text: string; title: string; invite?: InviteTree; className?: string }) {
  const { m } = useI18n();
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      <Button asChild variant="forest">
        <a href={whatsappUrl(`${text} ${url}`)} target="_blank" rel="noopener noreferrer">
          <WhatsAppIcon className="size-5" /> {m.share.whatsapp}
        </a>
      </Button>
      {invite && <InstagramShare tree={invite} url={url} />}
      <Button
        type="button"
        variant="outline"
        onClick={async () => {
          const ok = await copyText(url);
          if (ok) toast.success(m.share.linkCopied);
          else toast.error(m.share.linkCopyFailed);
        }}
      >
        <Link2 aria-hidden="true" /> {m.share.copyLink}
      </Button>
      {canWebShare() && (
        <Button
          type="button"
          variant="outline"
          onClick={async () => {
            const result = await webShare({ title, text, url });
            if (result === "unsupported") toast.error(m.share.shareUnsupported);
          }}
        >
          <Share2 aria-hidden="true" /> {m.share.share}
        </Button>
      )}
    </div>
  );
}
