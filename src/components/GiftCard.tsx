import type { CatalogGift } from "@shared/catalog.ts";
import { GiftArt } from "@/components/art/GiftArt";
import { HUES } from "@/components/art/palette";
import { Badge } from "@/components/ui/badge";
import { giftText, useI18n } from "@/i18n";
import { cn } from "@/lib/utils";

/**
 * Catalog card. The coloured "shelf" behind the illustration takes the gift's
 * own hue so a scrolled grid reads like a shop window, not a table of emojis.
 */
export function GiftCard({
  gift,
  popularCount,
  onSelect,
  className,
}: {
  gift: CatalogGift;
  popularCount?: number;
  onSelect: (gift: CatalogGift) => void;
  className?: string;
}) {
  const { m } = useI18n();
  const t = giftText(gift, m);
  const category = m.catalog.categories[gift.category].name;
  const hue = HUES[gift.art.hue ?? "berry"];
  return (
    <button
      type="button"
      onClick={() => onSelect(gift)}
      className={cn(
        "group flex h-full w-full min-w-0 flex-col overflow-hidden rounded-[14px] border-2 border-ink bg-paper text-left transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_var(--ink)] active:translate-y-0 active:shadow-none",
        className,
      )}
      aria-label={m.gift.cardAria(t.n, category)}
    >
      <div className="relative flex aspect-[5/4] items-center justify-center border-b-2 border-ink" style={{ background: hue.light }}>
        <GiftArt art={{ ...gift.art, label: t.l }} className="size-[78%] transition-transform duration-200 group-hover:-rotate-3 group-hover:scale-105" />
        <div className="absolute top-2 left-2 flex flex-wrap gap-1">
          {gift.special && <Badge variant="gold">{m.common.specialEdition}</Badge>}
          {popularCount ? <Badge variant="berry">{m.common.timesGiven(popularCount)}</Badge> : null}
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1 p-3 [overflow-wrap:anywhere] hyphens-auto">
        <span className="text-xs font-bold text-muted-foreground">{category}</span>
        <span className="text-[17px] leading-snug font-bold">{t.n}</span>
      </div>
    </button>
  );
}
