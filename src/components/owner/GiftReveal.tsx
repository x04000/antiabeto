import { useEffect, useState } from "react";
import { Download, Loader2, MoreHorizontal, PackageOpen, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { GIFTS_BY_ID, type GiftArt as GiftArtSpec } from "@shared/catalog.ts";
import { GiftArt } from "@/components/art/GiftArt";
import { Package } from "@/components/art/Package";
import { Postcard } from "@/components/Postcard";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { OwnerDashboard, OwnerGift } from "@/lib/api";
import { countdown, formatDateTime, formatDay } from "@/lib/dates";
import { loadOpened, saveOpened } from "@/lib/owner-store";
import { getMessages, giftText, sentGiftText, useI18n, type Messages } from "@/i18n";

const FALLBACK_ART: GiftArtSpec = { kind: "object", glyph: "star", hue: "gold" };
const artFor = (g: OwnerGift) => {
  const gift = GIFTS_BY_ID[g.catalog_id];
  return gift ? { ...gift.art, label: giftText(gift).l } : FALLBACK_ART;
};

/** The stored name is a Spanish snapshot; show the catalog text in the reader's language when the gift still exists. */
const localize = (g: OwnerGift, m: Messages): OwnerGift => {
  const t = sentGiftText(g, m);
  return { ...g, gift_name: t.name, gift_description: t.description };
};

async function downloadPostcard(gift: OwnerGift, recipient: string) {
  const { renderPostcard, canvasToBlob, downloadBlob } = await import("@/lib/canvas");
  const canvas = await renderPostcard(gift, recipient);
  const blob = await canvasToBlob(canvas);
  downloadBlob(blob, getMessages().reveal.postcardFile(gift.catalog_id));
}

function useDownload(recipient: string) {
  const [busy, setBusy] = useState<string | null>(null);
  const { m } = useI18n();
  const run = async (gift: OwnerGift) => {
    setBusy(gift.id);
    try {
      await downloadPostcard(gift, recipient);
      toast.success(m.reveal.downloaded);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : m.reveal.imageFailed);
    } finally {
      setBusy(null);
    }
  };
  return { busy, run };
}

/** Before the reveal: closed packages, a server-synced countdown and the brief's warnings. */
export function LockedGifts({ data, onTimeUp }: { data: OwnerDashboard; onTimeUp: () => void }) {
  const offset = Date.parse(data.server_now) - Date.now();
  const target = Date.parse(data.tree.reveal_at);
  const [now, setNow] = useState(() => Date.now() + offset);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now() + offset), 1000);
    return () => clearInterval(id);
  }, [offset]);
  const cd = countdown(target, now);
  const { m } = useI18n();
  const t = m.reveal;
  useEffect(() => {
    if (cd.done) onTimeUp();
  }, [cd.done, onTimeUp]);

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border-2 border-ink bg-forest p-6 text-cream on-dark sm:p-8">
        <h2 className="font-shout text-4xl sm:text-5xl">{t.lockedTitle}</h2>
        <p className="mt-3 font-hand text-3xl text-gold">{t.lockedHand}</p>
        <div className="mt-6 flex flex-wrap gap-3" role="timer" aria-label={t.timerAria(cd.days, cd.hours, cd.minutes)}>
          {([
            [cd.days, t.days],
            [cd.hours, t.hours],
            [cd.minutes, t.minutes],
            [cd.seconds, t.seconds],
          ] as const).map(([n, label]) => (
            <div key={label} className="min-w-20 rounded-xl border-2 border-ink bg-paper px-3 py-2 text-center text-ink" aria-hidden="true">
              <span className="block font-shout text-5xl tabular-nums">{String(n).padStart(2, "0")}</span>
              <span className="text-sm font-bold">{label}</span>
            </div>
          ))}
        </div>
        <p className="mt-4 text-[#c9d3cb]">{t.openingAt(formatDateTime(data.tree.reveal_at))}</p>
      </div>
      {data.stats.total === 0 ? (
        <p className="text-lg text-muted-foreground">{t.lockedEmpty}</p>
      ) : (
        <ul className="grid grid-cols-4 gap-3 sm:grid-cols-6 lg:grid-cols-8" aria-label={t.lockedAria(data.stats.total)}>
          {Array.from({ length: Math.min(data.stats.total, 40) }, (_, i) => (
            <li key={i} className="aspect-square rounded-xl bg-paper p-2">
              <Package variant={i} idPrefix={`lock-${i}`} className="size-full" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function OpenGiftDialog({
  gift,
  recipient,
  onClose,
  onDelete,
}: {
  gift: OwnerGift | null;
  recipient: string;
  onClose: () => void;
  onDelete: (g: OwnerGift) => void;
}) {
  const [phase, setPhase] = useState<"closed" | "opening" | "open">("closed");
  const { busy, run } = useDownload(recipient);
  const { m } = useI18n();
  const t = m.reveal;
  useEffect(() => {
    if (!gift) return;
    setPhase("closed");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t1 = setTimeout(() => setPhase("opening"), reduce ? 0 : 500);
    const t2 = setTimeout(() => setPhase("open"), reduce ? 10 : 1200);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [gift]);

  return (
    <Dialog open={gift !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        {gift && (
          <>
            <DialogHeader>
              <DialogTitle className="pr-8">{phase === "open" ? gift.gift_name : t.opening}</DialogTitle>
              <DialogDescription className="text-base">
                {phase === "open" ? gift.gift_description : t.openingText}
              </DialogDescription>
            </DialogHeader>
            {phase !== "open" ? (
              <div className="grid place-items-center py-8" aria-live="polite">
                <Package
                  variant={gift.id.charCodeAt(0)}
                  idPrefix={`open-${gift.id}`}
                  className={phase === "closed" ? "size-48 animate-wiggle" : "size-48"}
                  lidClassName={phase === "opening" ? "animate-unwrap-lid" : undefined}
                />
              </div>
            ) : (
              <div className="space-y-5" aria-live="polite">
                <div className="flex animate-rise items-center gap-4">
                  <GiftArt art={artFor(gift)} className="size-28 shrink-0 -rotate-3" title={gift.gift_name} />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-muted-foreground">{t.from}</p>
                    <p className="font-hand text-4xl leading-none">{gift.sender_name ?? t.noName}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{t.receivedOn(formatDay(gift.created_at))}</p>
                  </div>
                </div>
                <Postcard
                  hero
                  className="animate-rise [animation-delay:150ms]"
                  style={gift.postal_style}
                  recipient={recipient}
                  message={gift.postal_message}
                  sender={gift.sender_name}
                  gift={{ name: gift.gift_name, art: artFor(gift) }}
                  dateLabel={formatDay(gift.created_at)}
                />
              </div>
            )}
            {phase === "open" && (
              <DialogFooter className="gap-2 sm:justify-between">
                <Button variant="ghost" className="text-berry-ink" onClick={() => onDelete(gift)}>
                  <Trash2 aria-hidden="true" /> {t.trash}
                </Button>
                <Button variant="outline" onClick={() => run(gift)} disabled={busy === gift.id}>
                  {busy === gift.id ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Download aria-hidden="true" />} {t.downloadPostcard}
                </Button>
              </DialogFooter>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ConfirmDelete({ gift, onCancel, onConfirm, busy }: { gift: OwnerGift | null; onCancel: () => void; onConfirm: () => void; busy: boolean }) {
  const { m } = useI18n();
  const t = m.reveal;
  return (
    <Dialog open={gift !== null} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t.confirmTitle}</DialogTitle>
          <DialogDescription className="text-base">
            {t.confirmText(gift?.gift_name ?? "")}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onCancel}>{t.confirmNo}</Button>
          <Button variant="destructive" onClick={onConfirm} disabled={busy}>
            {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Trash2 aria-hidden="true" />} {t.confirmYes}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function RevealedGifts({ data, onDelete }: { data: OwnerDashboard; onDelete: (giftId: string) => Promise<void> }) {
  const { m } = useI18n();
  const t = m.reveal;
  const gifts = (data.gifts ?? []).map((g) => localize(g, m));
  const recipient = data.tree.name;
  const [opened, setOpened] = useState<Set<string>>(() => loadOpened(data.tree.slug));
  const [current, setCurrent] = useState<OwnerGift | null>(null);
  const [toDelete, setToDelete] = useState<OwnerGift | null>(null);
  const [deleting, setDeleting] = useState(false);
  const { busy, run } = useDownload(recipient);

  const markOpened = (ids: string[]) => {
    const next = new Set(opened);
    ids.forEach((id) => next.add(id));
    setOpened(next);
    saveOpened(data.tree.slug, next);
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await onDelete(toDelete.id);
      toast.success(t.deleted);
      setToDelete(null);
      setCurrent(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t.deleteFailed);
    } finally {
      setDeleting(false);
    }
  };

  if (gifts.length === 0) {
    return (
      <div className="rounded-2xl border-2 border-dashed border-ink/30 p-8 text-center">
        <h2 className="font-shout text-4xl">{t.emptyTitle}</h2>
        <p className="mt-2 text-lg text-muted-foreground">{t.emptyText}</p>
      </div>
    );
  }

  const pending = gifts.filter((g) => !opened.has(g.id));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-shout text-4xl sm:text-5xl">{t.title}</h2>
          <p className="mt-2 text-muted-foreground">
            {pending.length ? t.pending(pending.length) : t.allOpen}
          </p>
        </div>
        {pending.length > 1 && (
          <Button variant="outline" onClick={() => markOpened(pending.map((g) => g.id))}>
            <PackageOpen aria-hidden="true" /> {t.openAll}
          </Button>
        )}
      </div>

      <Tabs defaultValue="paquetes">
        <TabsList>
          <TabsTrigger value="paquetes">{t.tabPackages}</TabsTrigger>
          <TabsTrigger value="galeria">{t.tabGallery}</TabsTrigger>
        </TabsList>
        <TabsContent value="paquetes" className="mt-4">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {gifts.map((g, i) => {
              const isOpen = opened.has(g.id);
              return (
                <li key={g.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setCurrent(g);
                      markOpened([g.id]);
                    }}
                    className="group flex h-full w-full flex-col items-center gap-2 rounded-xl border-2 border-ink/20 bg-paper p-3 text-center hover:border-ink hover:shadow-[3px_3px_0_var(--ink)]"
                    aria-label={isOpen ? t.seeAgainAria(g.gift_name, g.sender_name ?? t.anonymousLower) : t.openNumberAria(i + 1)}
                  >
                    {isOpen ? (
                      <>
                        <GiftArt art={artFor(g)} className="size-24" />
                        <span className="line-clamp-2 text-sm leading-tight font-bold">{g.gift_name}</span>
                        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Avatar className="size-5 border border-ink"><AvatarFallback className="bg-gold text-[10px] font-bold text-ink">{(g.sender_name ?? "?").charAt(0).toUpperCase()}</AvatarFallback></Avatar>
                          {g.sender_name ?? t.anonymous}
                        </span>
                      </>
                    ) : (
                      <>
                        <Package variant={i} idPrefix={`rv-${g.id}`} className="size-24 group-hover:animate-wiggle" />
                        <span className="font-shout text-xl">{t.open}</span>
                      </>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </TabsContent>
        <TabsContent value="galeria" className="mt-4">
          <ul className="grid gap-6 md:grid-cols-2">
            {gifts.map((g) => (
              <li key={g.id} className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="min-w-0 truncate font-bold">{g.gift_name}</p>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm" aria-label={t.optionsAria(g.gift_name)}>
                        {busy === g.id ? <Loader2 className="animate-spin" aria-hidden="true" /> : <MoreHorizontal aria-hidden="true" />}
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="border-2 border-ink bg-paper">
                      <DropdownMenuItem className="min-h-11" onSelect={() => run(g)}>
                        <Download aria-hidden="true" /> {t.downloadPostcardPng}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem className="min-h-11 text-berry-ink" onSelect={() => setToDelete(g)}>
                        <Trash2 aria-hidden="true" /> {t.trash}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <Postcard
                  style={g.postal_style}
                  recipient={recipient}
                  message={g.postal_message}
                  sender={g.sender_name}
                  gift={{ name: g.gift_name, art: artFor(g) }}
                  dateLabel={formatDay(g.created_at)}
                />
              </li>
            ))}
          </ul>
        </TabsContent>
      </Tabs>

      <OpenGiftDialog gift={current} recipient={recipient} onClose={() => setCurrent(null)} onDelete={setToDelete} />
      <ConfirmDelete gift={toDelete} busy={deleting} onCancel={() => setToDelete(null)} onConfirm={confirmDelete} />
    </div>
  );
}
