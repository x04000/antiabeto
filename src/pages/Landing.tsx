import { lazy, Suspense, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CATEGORIES, GIFTS, GIFTS_BY_ID, type CatalogGift } from "@shared/catalog.ts";
import { GiftMark, TreeMark } from "@/components/art/Brand";
import { Tree } from "@/components/art/Tree";
import { GiftCard } from "@/components/GiftCard";
import { Postcard } from "@/components/Postcard";
import { Button } from "@/components/ui/button";
import { APP_MODE } from "@/lib/config";
import { DEMO_SLUG } from "@/lib/api/demo-meta";
import { giftText, useI18n } from "@/i18n";

// Loaded on first click: keeps the drawer library out of the landing bundle.
const GiftDetail = lazy(() => import("@/components/GiftDetail").then((m) => ({ default: m.GiftDetail })));

/** One showcase gift per category, plus the brief's own flagship examples. */
const SHOWCASE = [
  "neurona-de-repuesto",
  "premio-npc-del-ano",
  "kit-reunion-familiar",
  "poder-no-volver-con-tu-ex",
  "prediccion-encontraras-el-amor",
  "exp-viaje-imaginario-cuenca",
  "titulo-doctor-procrastinacion",
  "calcetin-sin-pareja",
].map((id) => GIFTS_BY_ID[id]);

function Hero() {
  const { m, locale } = useI18n();
  // Each CJK glyph is a full em wide, so the Latin size would push the title past the fold.
  const cjk = locale === "ja" || locale === "zh" || locale === "ko";
  const t = m.landing;
  return (
    <section className="relative overflow-hidden">
      <div className="mx-auto grid max-w-6xl items-center gap-6 px-4 pt-8 pb-14 md:grid-cols-[1.15fr_1fr] md:gap-4 md:pt-14 md:pb-20">
        <div className="relative z-10">
          <h1 className={cjk ? "font-shout text-[clamp(2.5rem,10.5vw,5.4rem)]" : "font-shout text-[clamp(3.2rem,13vw,7.4rem)]"}>
            {t.heroTitleA}{" "}
            <span className="relative inline-block text-berry">
              {t.heroTitleB}
              <svg viewBox="0 0 300 20" className="absolute -bottom-2 left-0 w-full" preserveAspectRatio="none" aria-hidden="true">
                <path d="M3 13c60-9 130-11 200-6 30 2 60 5 94 3" fill="none" stroke="#171717" strokeWidth="5" strokeLinecap="round" />
              </svg>
            </span>
          </h1>
          <p className="mt-7 max-w-xl text-xl leading-snug font-semibold sm:text-2xl">
            {t.heroLead}
          </p>
          <p className="mt-3 max-w-lg text-lg text-muted-foreground">
            {t.heroSub}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-5">
            <Button asChild size="xl">
              <Link to="/crear">
                {t.heroCta} <TreeMark className="size-8" />
              </Link>
            </Button>
            <p className="inline-block -rotate-3 rounded-md border-2 border-dashed border-berry-ink px-3 py-1.5 font-shout text-xl text-berry-ink">
              {t.heroStamp}
            </p>
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-[460px]">
          <Tree
            theme="clasico"
            absurd
            packages={7}
            className="relative z-0 w-full"
            title={t.heroTreeTitle}
          />
          {/* Gift tag: the promise of the product in one object. */}
          <div className="absolute top-[38%] -left-2 z-10 w-40 -rotate-[10deg] sm:-left-8 sm:w-48" aria-hidden="true">
            <div className="relative rounded-r-xl border-2 border-ink bg-paper py-2 pr-3 pl-7 shadow-[3px_3px_0_var(--ink)] [clip-path:polygon(16px_0,100%_0,100%_100%,16px_100%,0_50%)]">
              <span className="absolute top-1/2 left-3 size-3 -translate-y-1/2 rounded-full border-2 border-ink bg-cream" />
              <p className="text-[11px] font-bold">{t.tagTo}</p>
              <p className="font-hand text-2xl leading-none">{t.tagToValue}</p>
              <p className="mt-1 text-[11px] font-bold">{t.tagFrom}</p>
              <p className="font-hand text-xl leading-none">{t.tagFromValue}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const { m } = useI18n();
  const t = m.landing;
  return (
    <section aria-labelledby="como-funciona" className="on-dark bg-forest text-cream">
      <div className="wrap-band h-3" aria-hidden="true" />
      <div className="mx-auto max-w-6xl px-4 py-16 md:py-20">
        <h2 id="como-funciona" className="font-shout text-5xl text-cream sm:text-6xl">
          {t.howTitleA} <span className="text-gold">{t.howTitleB}</span>
        </h2>
        <ol className="mt-10 grid gap-8 md:grid-cols-3 md:gap-5">
          {/* 1. A gift tag */}
          <li className="relative md:rotate-[-2deg]">
            <div className="relative h-full rounded-2xl border-2 border-ink bg-paper p-6 pt-8 text-ink shadow-[5px_5px_0_var(--ink)]">
              <span className="absolute top-4 right-4 size-5 rounded-full border-2 border-ink bg-cream" aria-hidden="true" />
              <span className="font-shout text-7xl text-berry" aria-hidden="true">1</span>
              <h3 className="mt-1 font-shout text-3xl">{t.step1Title}</h3>
              <p className="mt-2 text-lg">{t.step1Text}</p>
            </div>
          </li>
          {/* 2. An envelope */}
          <li className="relative md:mt-10 md:rotate-[1.5deg]">
            <div className="relative h-full overflow-hidden rounded-xl border-2 border-ink bg-gold p-6 pt-20 text-ink shadow-[5px_5px_0_var(--ink)]">
              <svg viewBox="0 0 300 70" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-16 w-full" aria-hidden="true">
                <path d="M0 0h300L150 64z" fill="#E1C26F" stroke="#171717" strokeWidth="3" strokeLinejoin="round" />
              </svg>
              <span className="absolute top-8 left-1/2 -translate-x-1/2 font-shout text-5xl" aria-hidden="true">2</span>
              <h3 className="font-shout text-3xl">{t.step2Title}</h3>
              <p className="mt-2 text-lg">{t.step2Text}</p>
            </div>
          </li>
          {/* 3. A postcard */}
          <li className="relative md:rotate-[-1deg]">
            <div className="relative h-full rounded-md border-2 border-ink p-2 shadow-[5px_5px_0_var(--ink)]" style={{ background: "repeating-linear-gradient(-45deg,#D75C4D 0 10px,#FFFDF8 10px 18px,#263D30 18px 28px,#FFFDF8 28px 36px)" }}>
              <div className="h-full rounded-sm bg-paper p-5 text-ink">
                <span className="font-shout text-7xl text-pine" aria-hidden="true">3</span>
                <h3 className="mt-1 font-shout text-3xl">{t.step3Title}</h3>
                <p className="mt-2 text-lg">{t.step3Text}</p>
              </div>
            </div>
          </li>
        </ol>
      </div>
    </section>
  );
}

function Showcase() {
  const [selected, setSelected] = useState<CatalogGift | null>(null);
  const navigate = useNavigate();
  const { m } = useI18n();
  const t = m.landing;
  return (
    <section aria-labelledby="escaparate" className="mx-auto max-w-6xl px-4 py-16 md:py-24">
      <div className="grid gap-8 md:grid-cols-[0.8fr_2fr] md:items-start">
        <div className="md:sticky md:top-24">
          <h2 id="escaparate" className="font-shout text-5xl sm:text-6xl">
            {t.showcaseTitle(GIFTS.length)}
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            {t.showcaseText(CATEGORIES.length)}
          </p>
          <ul className="mt-5 flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <li key={c.id}>
                <Link
                  to={`/catalogo?cat=${c.id}`}
                  className="inline-flex min-h-11 items-center rounded-lg border-2 border-ink/80 bg-paper px-3 text-sm font-bold hover:bg-muted"
                >
                  {m.catalog.categories[c.id].name}
                </Link>
              </li>
            ))}
          </ul>
          <Button asChild variant="outline" className="mt-6">
            <Link to="/catalogo">{t.showcaseAll}</Link>
          </Button>
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {SHOWCASE.map((gift, i) => (
            <li key={gift.id} className={i % 4 === 1 ? "lg:translate-y-6" : i % 4 === 3 ? "lg:translate-y-3" : undefined}>
              <GiftCard gift={gift} onSelect={setSelected} />
            </li>
          ))}
        </ul>
      </div>
      {selected && (
      <Suspense fallback={null}>
      <GiftDetail
        gift={selected}
        open={selected !== null}
        onOpenChange={(o) => !o && setSelected(null)}
        actions={
          <Button className="w-full sm:w-auto" onClick={() => navigate("/crear")}>
            {t.showcaseWant}
          </Button>
        }
      />
      </Suspense>
      )}
    </section>
  );
}

function AndreaExample() {
  const { m } = useI18n();
  const t = m.landing;
  const neuron = GIFTS_BY_ID["neurona-de-repuesto"];
  const nt = giftText(neuron, m);
  return (
    <section aria-labelledby="ejemplo-andrea" className="border-y-2 border-ink/10 bg-paper">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-2 md:py-20">
        <div className="relative">
          <span className="absolute -top-3 left-4 z-10 -rotate-6 rounded-md border-2 border-ink bg-gold px-2 py-0.5 font-shout text-lg">{t.exampleBadge}</span>
          <div className="rounded-2xl border-2 border-ink bg-cream p-6">
            <Tree theme="clasico" packages={14} className="mx-auto w-full max-w-[300px]" title={t.exampleTreeTitle} />
          </div>
        </div>
        <div>
          <h2 id="ejemplo-andrea" className="font-shout text-5xl sm:text-6xl">{t.exampleTitle}</h2>
          <p className="mt-4 text-xl font-semibold">{t.exampleCount}</p>
          <p className="mt-2 text-muted-foreground">{t.exampleText}</p>
          <Postcard
            style="clasica"
            recipient="Andrea"
            message={t.exampleMessage}
            sender={t.exampleSender}
            gift={{ name: nt.n, art: { ...neuron.art, label: nt.l } }}
            className="mt-6 rotate-1"
          />
          <div className="mt-8 flex flex-wrap gap-3">
            {APP_MODE === "demo" ? (
              <Button asChild>
                <Link to={`/a/${DEMO_SLUG}`}>
                  {t.exampleSeeDemo} <GiftMark className="size-5" />
                </Link>
              </Button>
            ) : (
              <Button asChild>
                <Link to="/crear">{t.exampleWantOne}</Link>
              </Button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function FinalCall() {
  const { m } = useI18n();
  const t = m.landing;
  return (
    <section className="mx-auto max-w-4xl px-4 py-20 text-center md:py-28">
      <p className="font-shout text-[clamp(2.6rem,8vw,5rem)]">
        {t.finalA} <span className="text-berry">{t.finalB}</span>
      </p>
      <Button asChild size="xl" className="mt-10">
        <Link to="/crear">
          {t.heroCta} <TreeMark className="size-8" />
        </Link>
      </Button>
      <p className="mt-4 text-muted-foreground">{t.finalSmall}</p>
    </section>
  );
}

export default function Landing() {
  return (
    <>
      <Hero />
      <HowItWorks />
      <Showcase />
      <AndreaExample />
      <FinalCall />
    </>
  );
}
