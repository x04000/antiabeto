import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Search, X } from "lucide-react";
import { CATEGORIES, GIFTS, GIFTS_BY_ID, type CatalogGift, type CategoryId } from "@shared/catalog.ts";
import { GiftCard } from "@/components/GiftCard";
import { GiftDetail } from "@/components/GiftDetail";
import { ConfigErrorState, ErrorState, NotFoundState, StateCard, TreePageSkeleton } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { backend } from "@/lib/api";
import { usePublicTree } from "@/pages/PublicTree";
import { giftText, intlTag, useI18n } from "@/i18n";
import es from "@/i18n/es";

type Sort = "catalogo" | "populares" | "az";
type CatFilter = "todas" | "especiales" | CategoryId;

const normalize = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function usePopularity() {
  const [state, setState] = useState<{ loading: boolean; counts: Map<string, number>; failed: boolean }>({ loading: Boolean(backend), counts: new Map(), failed: false });
  useEffect(() => {
    if (!backend) return;
    let alive = true;
    backend
      .popular()
      .then((rows) => alive && setState({ loading: false, failed: false, counts: new Map(rows.map((r) => [r.catalog_id, r.total])) }))
      .catch(() => alive && setState({ loading: false, failed: true, counts: new Map() }));
    return () => {
      alive = false;
    };
  }, []);
  return state;
}

export default function GiftPicker() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { load, reload } = usePublicTree(slug);
  const popularity = usePopularity();

  const initialCat = params.get("cat") as CatFilter | null;
  const [cat, setCat] = useState<CatFilter>(initialCat && (initialCat === "especiales" || CATEGORIES.some((c) => c.id === initialCat)) ? initialCat : "todas");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("catalogo");
  const [selected, setSelected] = useState<CatalogGift | null>(null);
  const { m, locale } = useI18n();
  const t = m.picker;

  const results = useMemo(() => {
    const q = normalize(query.trim());
    let list = GIFTS.filter((g) => {
      if (cat === "especiales" && !g.special) return false;
      if (cat !== "todas" && cat !== "especiales" && g.category !== cat) return false;
      if (q) {
        // Search the current language and Spanish, so shared words (and the original names) still match.
        const own = giftText(g, m);
        const haystack = locale === "es" ? `${own.n} ${own.d}` : `${own.n} ${own.d} ${giftText(g, es).n} ${giftText(g, es).d}`;
        if (!normalize(haystack).includes(q)) return false;
      }
      return true;
    });
    if (sort === "az") list = [...list].sort((a, b) => giftText(a, m).n.localeCompare(giftText(b, m).n, intlTag()));
    if (sort === "populares") list = [...list].sort((a, b) => (popularity.counts.get(b.id) ?? 0) - (popularity.counts.get(a.id) ?? 0));
    return list;
  }, [cat, query, sort, popularity.counts, m, locale]);

  const topGifts = useMemo(
    () => [...popularity.counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([id, n]) => ({ gift: GIFTS_BY_ID[id], n })).filter((x) => x.gift),
    [popularity.counts],
  );

  const forTree = Boolean(slug);
  if (forTree && !backend) return <ConfigErrorState />;
  if (forTree && load.state === "loading") return <TreePageSkeleton />;
  if (forTree && load.state === "notfound") return <NotFoundState kind="tree" />;
  if (forTree && load.state === "error") return <ErrorState message={load.message} onRetry={reload} />;
  const tree = forTree && load.state === "ok" ? load.data.tree : null;

  const changeCat = (value: string) => {
    setCat(value as CatFilter);
    const next = new URLSearchParams(params);
    if (value === "todas") next.delete("cat");
    else next.set("cat", value);
    setParams(next, { replace: true });
  };

  const clearFilters = () => {
    setQuery("");
    changeCat("todas");
    setSort("catalogo");
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:py-12">
      {tree ? (
        <>
          <Link to={`/a/${tree.slug}`} className="inline-flex min-h-11 items-center gap-1.5 font-bold hover:underline">
            <ArrowLeft className="size-4" aria-hidden="true" /> {t.back(tree.name)}
          </Link>
          <h1 className="mt-2 font-shout text-5xl sm:text-7xl">
            {t.titleFor} <span className="text-berry">{tree.name}</span>
          </h1>
        </>
      ) : (
        <>
          <h1 className="font-shout text-5xl sm:text-7xl">{t.catalogTitle}</h1>
          <p className="mt-3 max-w-2xl text-lg text-muted-foreground">
            {t.catalogTextA(GIFTS.length)}{" "}
            <Link to="/crear" className="font-bold text-berry-ink underline underline-offset-2">{t.catalogTextLink}</Link>.
          </p>
        </>
      )}

      {/* Most gifted, from real aggregate data. Hidden when there is none. */}
      {!query && cat === "todas" && (
        <section aria-labelledby="mas-regalados" className="mt-8">
          <h2 id="mas-regalados" className="font-shout text-2xl">{t.topTitle}</h2>
          {popularity.loading ? (
            <div className="mt-3 flex gap-3" aria-busy="true">
              {[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 w-56 bg-ink/8" />)}
            </div>
          ) : popularity.failed ? (
            <p className="mt-1 text-muted-foreground">{t.topFailed}</p>
          ) : topGifts.length === 0 ? (
            <p className="mt-1 text-muted-foreground">{t.topEmpty}</p>
          ) : (
            <ol className="no-scrollbar mt-3 flex gap-3 overflow-x-auto pb-2">
              {topGifts.map(({ gift, n }, i) => (
                <li key={gift.id} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelected(gift)}
                    className="flex min-h-16 w-64 items-center gap-3 rounded-xl border-2 border-ink bg-paper px-3 py-2 text-left hover:bg-muted"
                  >
                    <span className="font-shout text-4xl text-berry-ink">{i + 1}</span>
                    <span className="min-w-0">
                      <span className="block truncate font-bold">{giftText(gift, m).n}</span>
                      <span className="block text-sm text-muted-foreground">{m.common.timesGiven(n)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}

      <div className="sticky top-16 z-20 -mx-4 mt-8 space-y-3 border-b-2 border-ink/10 bg-cream/95 px-4 py-3 backdrop-blur-sm">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Label htmlFor="gift-search" className="sr-only">{t.searchLabel}</Label>
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              id="gift-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="pl-11"
            />
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="gift-sort" className="shrink-0 text-sm font-bold">{t.sortLabel}</Label>
            <Select value={sort} onValueChange={(v) => setSort(v as Sort)}>
              <SelectTrigger id="gift-sort" className="h-11 w-full min-w-44 border-2 border-input bg-paper sm:w-auto">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="catalogo">{t.sortCatalog}</SelectItem>
                <SelectItem value="populares">{t.sortPopular}</SelectItem>
                <SelectItem value="az">{t.sortAz}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <Tabs value={cat} onValueChange={changeCat}>
          <TabsList className="no-scrollbar h-auto w-full justify-start gap-1 overflow-x-auto bg-transparent p-0">
            {[{ id: "todas", name: t.all }, { id: "especiales", name: m.common.specialEdition }, ...CATEGORIES.map((c) => ({ id: c.id, name: m.catalog.categories[c.id].name }))].map((c) => (
              <TabsTrigger
                key={c.id}
                value={c.id}
                className="h-11 flex-none rounded-lg border-2 border-ink/20 bg-paper px-3 data-[state=active]:border-ink data-[state=active]:bg-forest data-[state=active]:text-cream"
              >
                {c.name}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      <p className="sr-only" aria-live="polite">{t.found(results.length)}</p>
      {results.length === 0 ? (
        <StateCard
          glyph="compass"
          title={t.emptyTitle}
          actions={<Button variant="outline" onClick={clearFilters}><X aria-hidden="true" /> {t.emptyClear}</Button>}
        >
          <p>{t.emptyText(query.trim())}</p>
        </StateCard>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {results.map((g) => (
            <li key={g.id}>
              <GiftCard gift={g} popularCount={popularity.counts.get(g.id)} onSelect={setSelected} />
            </li>
          ))}
        </ul>
      )}

      <GiftDetail
        gift={selected}
        open={selected !== null}
        onOpenChange={(o) => !o && setSelected(null)}
        popularCount={selected ? popularity.counts.get(selected.id) : undefined}
        recipient={tree?.name}
        actions={
          tree ? (
            <Button className="w-full sm:w-auto" onClick={() => selected && navigate(`/a/${tree.slug}/regalar/${selected.id}`)}>
              {t.choose}
            </Button>
          ) : (
            <Button className="w-full sm:w-auto" onClick={() => navigate("/crear")}>
              {t.createToReceive}
            </Button>
          )
        }
      />
    </div>
  );
}
