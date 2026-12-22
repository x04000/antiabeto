import { Lock } from "lucide-react";
import { CATEGORIES, GIFTS_BY_ID } from "@shared/catalog.ts";
import { GiftArt } from "@/components/art/GiftArt";
import { Tree } from "@/components/art/Tree";
import type { OwnerDashboard } from "@/lib/api";
import { formatDateTime } from "@/lib/dates";
import { giftText, sentGiftText, useI18n } from "@/i18n";

/**
 * The summary leads with the one number the owner cares about (how many gifts),
 * then how they split by category. Before the reveal only counts are shown:
 * the server does not even send the contents.
 */
export function OwnerSummary({ data }: { data: OwnerDashboard }) {
  const { stats, tree, is_revealed } = data;
  const max = Math.max(1, ...Object.values(stats.by_category));
  const top = stats.top_gift ? GIFTS_BY_ID[stats.top_gift.catalog_id] : null;
  const { m } = useI18n();
  const t = m.summary;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
      <section aria-labelledby="total-regalos" className="relative overflow-hidden rounded-2xl border-2 border-ink bg-paper p-6">
        <h2 id="total-regalos" className="sr-only">{t.receivedSr}</h2>
        <div className="flex items-end gap-4">
          <p className="font-shout text-[8rem] leading-[0.8] text-berry">{stats.total}</p>
          <p className="pb-2 font-shout text-3xl">{t.received(stats.total)}</p>
        </div>
        <dl className="mt-6 grid grid-cols-2 gap-4 border-t-2 border-dashed border-ink/20 pt-4">
          <div>
            <dt className="text-sm font-bold text-muted-foreground">{t.senders}</dt>
            <dd className="font-shout text-4xl">{stats.senders}</dd>
            {stats.anonymous > 0 && <dd className="text-sm text-muted-foreground">{t.unsigned(stats.anonymous)}</dd>}
          </div>
          <div>
            <dt className="text-sm font-bold text-muted-foreground">{t.status}</dt>
            <dd className="font-shout text-2xl leading-tight">{is_revealed ? t.open : t.closed}</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-sm font-bold text-muted-foreground">{is_revealed ? t.openedOn : t.opensOn}</dt>
            <dd className="text-lg font-bold">{formatDateTime(tree.reveal_at)}</dd>
          </div>
        </dl>
        <Tree theme={tree.theme} packages={stats.total} className="pointer-events-none absolute -right-10 -bottom-6 w-44 opacity-90" />
      </section>

      <div className="space-y-6">
        <section aria-labelledby="por-categoria" className="rounded-2xl border-2 border-ink/15 bg-paper p-6">
          <h2 id="por-categoria" className="font-shout text-3xl">{t.byCategory}</h2>
          {stats.total === 0 ? (
            <p className="mt-2 text-muted-foreground">{t.byCategoryEmpty}</p>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {CATEGORIES.map((c) => {
                const n = stats.by_category[c.id] ?? 0;
                return (
                  <li key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 sm:grid-cols-[12rem_minmax(0,1fr)_2rem]">
                    <span className="text-[15px] font-semibold">{m.catalog.categories[c.id].name}</span>
                    <span className="col-span-2 row-start-2 h-4 overflow-hidden rounded-full bg-ink/8 sm:col-span-1 sm:row-start-auto" aria-hidden="true">
                      <span className="block h-full rounded-full border-2 border-ink bg-gold" style={{ width: n ? `${Math.max(8, (n / max) * 100)}%` : 0, borderWidth: n ? 2 : 0 }} />
                    </span>
                    <span className="text-right font-shout text-2xl tabular-nums">{n}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section aria-labelledby="mas-popular" className="flex items-center gap-4 rounded-2xl border-2 border-ink/15 bg-paper p-5">
          {is_revealed && top && stats.top_gift ? (
            <>
              <GiftArt art={{ ...top.art, label: giftText(top, m).l }} className="size-20 shrink-0" />
              <div>
                <h2 id="mas-popular" className="text-sm font-bold text-muted-foreground">{t.topTitle}</h2>
                <p className="text-lg leading-snug font-bold">{sentGiftText({ catalog_id: stats.top_gift.catalog_id, gift_name: stats.top_gift.name, gift_description: "" }, m).name}</p>
                <p className="text-sm text-muted-foreground">{t.topCount(stats.top_gift.count)}</p>
              </div>
            </>
          ) : (
            <>
              <span className="grid size-14 shrink-0 place-items-center rounded-full bg-ink/8"><Lock className="size-6" aria-hidden="true" /></span>
              <div>
                <h2 id="mas-popular" className="text-sm font-bold text-muted-foreground">{t.topTitle}</h2>
                <p className="font-semibold">{is_revealed ? t.topNone : t.topSecret}</p>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
