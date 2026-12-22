import { useState } from "react";
import { Check, Copy, Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { CopyField } from "@/components/ShareActions";
import { Button } from "@/components/ui/button";
import type { TreeTheme } from "@shared/catalog.ts";
import { loginUrl, ownerUrl, copyText } from "@/lib/share";
import { useI18n } from "@/i18n";

/**
 * The owner key, shown big enough to copy by hand, plus the two ways of keeping it:
 * copy it, or download a printable card with a QR to the private panel.
 */
export function AccessKey({ name, slug, theme, keyValue, idPrefix }: { name: string; slug: string; theme: TreeTheme; keyValue: string; idPrefix: string }) {
  const [copied, setCopied] = useState(false);
  const [rendering, setRendering] = useState(false);
  const readable = /^[0-9A-Z]{5}(-[0-9A-Z]{5}){4}$/.test(keyValue);
  const { m } = useI18n();
  const t = m.key;

  const copy = async () => {
    const ok = await copyText(t.copyText(name, slug, keyValue, loginUrl()));
    if (ok) {
      setCopied(true);
      toast.success(t.copied);
      setTimeout(() => setCopied(false), 1800);
    } else {
      toast.error(t.copyFailed);
    }
  };

  const download = async () => {
    setRendering(true);
    try {
      const { renderKeyCard, canvasToBlob, downloadBlob } = await import("@/lib/canvas");
      const canvas = await renderKeyCard({ name, slug, theme, key: keyValue, privateUrl: ownerUrl(slug, keyValue), loginUrl: loginUrl() });
      downloadBlob(await canvasToBlob(canvas), t.fileName(slug));
      toast.success(t.downloaded);
    } catch {
      toast.error(t.downloadFailed);
    } finally {
      setRendering(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border-2 border-dashed border-ink bg-cream px-4 py-4 text-center">
        <p className="text-sm font-bold text-berry-ink">{t.yourKey}</p>
        <p
          data-owner-key
          className={readable ? "mt-1 break-words font-shout text-[1.6rem] leading-tight tracking-[0.08em] sm:text-3xl" : "mt-1 break-all font-mono text-sm"}
          aria-label={readable ? t.keyAria(keyValue.split("").join(" ")) : undefined}
        >
          {keyValue}
        </p>
        <p className="mt-1 text-sm text-muted-foreground">{t.address} <strong className="text-ink">{slug}</strong></p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="forest" onClick={copy}>
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />} {t.copy}
        </Button>
        <Button type="button" variant="outline" onClick={download} disabled={rendering}>
          {rendering ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Download aria-hidden="true" />} {t.download}
        </Button>
      </div>
      <CopyField id={`${idPrefix}-private`} label={t.privateLink} value={ownerUrl(slug, keyValue)} tone="secret" />
    </div>
  );
}
