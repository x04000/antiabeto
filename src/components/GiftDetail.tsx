import type { ReactNode } from "react";
import { fillSuggestion, type CatalogGift } from "@shared/catalog.ts";
import { GiftArt } from "@/components/art/GiftArt";
import { HUES } from "@/components/art/palette";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { useMediaQuery } from "@/hooks/use-media-query";
import { giftText, useI18n } from "@/i18n";

/** Gift sheet: a centred dialog on desktop, a bottom drawer on phones. */
export function GiftDetail({
  gift,
  open,
  onOpenChange,
  popularCount,
  actions,
  recipient,
}: {
  gift: CatalogGift | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  popularCount?: number;
  actions: ReactNode;
  recipient?: string;
}) {
  const desktop = useMediaQuery("(min-width: 768px)");
  const { m } = useI18n();
  if (!gift) return null;
  const t = giftText(gift, m);
  const hue = HUES[gift.art.hue ?? "berry"];
  const sample = fillSuggestion(t.s[0], recipient ?? "Andrea");

  const body = (
    <div className="space-y-4">
      <div className="flex items-center justify-center rounded-xl border-2 border-ink py-4" style={{ background: hue.light }}>
        <GiftArt art={{ ...gift.art, label: t.l }} className="size-44" title={t.n} />
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Badge variant="outline">{m.catalog.categories[gift.category].name}</Badge>
        {gift.special && <Badge variant="gold">{m.common.specialEdition}</Badge>}
        {popularCount ? <Badge variant="berry">{m.common.timesGiven(popularCount)}</Badge> : null}
      </div>
      <figure className="rounded-lg border-2 border-dashed border-ink/30 bg-cream p-3">
        <figcaption className="text-xs font-bold text-muted-foreground">{m.gift.ideaForPostcard}</figcaption>
        <blockquote className="font-hand text-2xl leading-tight">{sample}</blockquote>
      </figure>
    </div>
  );

  if (desktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="pr-8 leading-[0.95]">{t.n}</DialogTitle>
            <DialogDescription className="text-base text-muted-foreground">{t.d}</DialogDescription>
          </DialogHeader>
          {body}
          <DialogFooter className="gap-2">{actions}</DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="border-2 border-b-0 border-ink bg-paper">
        <div className="mx-auto w-full max-w-md overflow-y-auto">
          <DrawerHeader className="text-left">
            <DrawerTitle className="font-shout text-3xl leading-[0.95]">{t.n}</DrawerTitle>
            <DrawerDescription className="text-base text-muted-foreground">{t.d}</DrawerDescription>
          </DrawerHeader>
          <div className="px-4">{body}</div>
          <DrawerFooter>{actions}</DrawerFooter>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
