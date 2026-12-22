import { useState, type ReactNode } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Coffee, Menu, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Wordmark } from "@/components/art/Brand";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useI18n } from "@/i18n";
import { APP_MODE, KOFI_URL } from "@/lib/config";
import { DEMO_SLUG } from "@/lib/api/demo-meta";
import { cn } from "@/lib/utils";

const navClass = ({ isActive }: { isActive: boolean }) =>
  cn("inline-flex h-11 items-center rounded-md px-3 font-bold hover:bg-ink/8", isActive && "underline decoration-berry decoration-[3px] underline-offset-8");

function DemoBanner() {
  const { m } = useI18n();
  const [busy, setBusy] = useState(false);
  if (APP_MODE !== "demo") return null;
  return (
    <div data-demo-banner className="border-b-2 border-ink bg-gold text-ink">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-1.5 text-sm">
        <p>
          <strong className="font-shout text-base">{m.demo.label}</strong> {m.demo.text}
        </p>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            const { resetDemo } = await import("@/lib/api/demo");
            await resetDemo();
            setBusy(false);
            toast.success(m.demo.resetDone);
            window.location.hash = `#/a/${DEMO_SLUG}`;
          }}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 font-bold underline decoration-2 underline-offset-4 hover:bg-ink/10"
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          {m.demo.reset}
        </button>
      </div>
    </div>
  );
}

function Header() {
  const { m } = useI18n();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const mobileItems = [
    { to: "/", label: m.common.home },
    { to: "/catalogo", label: m.nav.catalog },
    { to: "/crear", label: m.nav.create },
    { to: "/entrar", label: m.nav.login },
    ...(APP_MODE === "demo" ? [{ to: `/a/${DEMO_SLUG}`, label: m.nav.demoTree }] : []),
    { to: "/cafe", label: m.nav.support },
    { to: "/privacidad", label: m.nav.privacy },
    { to: "/condiciones", label: m.nav.terms },
  ];
  return (
    <header className="sticky top-0 z-40 border-b-2 border-ink/10 bg-cream/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4">
        <Link to="/" aria-label={m.nav.homeAria} className="flex min-h-11 shrink-0 items-center rounded-md">
          <Wordmark />
        </Link>
        <div className="flex items-center gap-1">
          <nav aria-label={m.nav.mainAria} className="hidden items-center gap-1 md:flex">
            <NavLink to="/catalogo" className={navClass}>{m.nav.catalog}</NavLink>
            {APP_MODE === "demo" && <NavLink to={`/a/${DEMO_SLUG}`} className={navClass}>{m.nav.demoTreeShort}</NavLink>}
            <NavLink to="/entrar" className={navClass}>{m.nav.loginShort}</NavLink>
          </nav>
          <LanguageSwitcher />
          <a
            href={KOFI_URL}
            target="_blank"
            rel="noopener noreferrer"
            title={m.support.footerButton}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-md px-2 font-bold hover:bg-ink/8 active:bg-ink/12"
          >
            <Coffee className="size-5 text-berry-ink" aria-hidden="true" />
            <span className="hidden sm:inline">Ko-fi</span>
            <span className="sr-only sm:hidden">{m.support.footerButton}</span>
            <span className="sr-only"> {m.common.opensInNewTab}</span>
          </a>
          {pathname !== "/crear" && (
            <Button asChild size="sm" className="ml-1 hidden md:inline-flex">
              <Link to="/crear">{m.nav.createShort}</Link>
            </Button>
          )}
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden" aria-label={m.nav.openMenu}>
                <Menu className="size-6" aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[86vw] max-w-sm overflow-y-auto border-l-2 border-ink bg-cream">
              <SheetHeader>
                <SheetTitle className="font-shout text-3xl">{m.nav.menu}</SheetTitle>
                <SheetDescription>{m.nav.menuBlurb}</SheetDescription>
              </SheetHeader>
              <nav aria-label={m.nav.mobileAria} className="flex flex-col gap-1 px-4 pb-6">
                {mobileItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end
                    onClick={() => setOpen(false)}
                    className={({ isActive }) => cn("flex min-h-12 items-center rounded-lg px-3 text-lg font-bold hover:bg-ink/8", isActive && "bg-paper ring-2 ring-ink")}
                  >
                    {item.label}
                  </NavLink>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}

function Footer() {
  const { m } = useI18n();
  return (
    <footer className="on-dark mt-auto bg-forest text-cream">
      <div className="wrap-band h-3" aria-hidden="true" />
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row md:items-end md:justify-between">
        <div className="space-y-2">
          <Wordmark inverted />
          <p className="font-hand text-2xl text-gold">{m.nav.tagline}</p>
        </div>
        <div className="flex flex-col gap-3 md:items-end">
          <nav aria-label={m.nav.footerAria} className="flex flex-wrap gap-x-5 gap-y-1 md:justify-end">
            <Link to="/catalogo" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">{m.nav.catalogShort}</Link>
            <Link to="/entrar" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">{m.nav.login}</Link>
            <Link to="/cafe" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">{m.nav.support}</Link>
            <Link to="/privacidad" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">{m.nav.privacy}</Link>
            <Link to="/condiciones" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">{m.nav.termsShort}</Link>
          </nav>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 md:justify-end">
            <p className="text-sm text-[#c9d3cb]">{m.nav.credit}</p>
            <a
              href={KOFI_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border-2 border-cream/80 px-3 text-sm font-bold hover:bg-cream hover:text-forest"
            >
              <Coffee className="size-4" aria-hidden="true" />
              {m.support.footerButton}
              <span className="sr-only"> {m.common.opensInNewTab}</span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const { m } = useI18n();
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#contenido"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("contenido")?.focus();
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-paper focus:px-4 focus:py-2 focus:ring-2 focus:ring-ink"
      >
        {m.nav.skip}
      </a>
      <DemoBanner />
      <Header />
      <main id="contenido" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <Footer />
    </div>
  );
}
