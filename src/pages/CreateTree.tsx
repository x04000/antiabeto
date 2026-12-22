import { useId, useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { CalendarClock, KeyRound, Loader2 } from "lucide-react";
import { THEMES, type TreeTheme } from "@shared/catalog.ts";
import { LIMITS, slugify } from "@shared/validation.ts";
import { AccessKey } from "@/components/owner/AccessKey";
import { Tree } from "@/components/art/Tree";
import { CopyField, ShareActions } from "@/components/ShareActions";
import { ConfigErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { backend, ApiError, type CreateTreeResult } from "@/lib/api";
import { formatDateTime, fromDatetimeLocal, nextChristmasDate, toDatetimeLocal } from "@/lib/dates";
import { rememberOwner } from "@/lib/owner-store";
import { shareTreeUrl } from "@/lib/share";
import { moderationMessage, slugMessage } from "@/lib/validation-text";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";

type RevealChoice = "navidad" | "ahora" | "personalizada";

function CreatedView({ result, name, theme }: { result: CreateTreeResult; name: string; theme: TreeTheme }) {
  const publicUrl = shareTreeUrl(result.slug);
  const { m } = useI18n();
  const t = m.create;
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 md:py-16">
      <div className="grid gap-10 md:grid-cols-[1fr_1.2fr] md:items-start">
        <div className="animate-rise rounded-2xl border-2 border-ink bg-paper p-6">
          <Tree theme={theme} className="mx-auto w-full max-w-[300px]" title={t.createdTreeTitle(name)} />
        </div>
        <div className="space-y-6">
          <div role="status">
            <h1 className="font-shout text-5xl sm:text-6xl">{t.createdTitle}</h1>
            <p className="mt-3 text-xl font-semibold">{t.createdLead}</p>
            <p className="mt-1 text-muted-foreground">{t.createdOpens(formatDateTime(result.reveal_at))}</p>
          </div>

          <section aria-labelledby="enlace-publico" className="space-y-3 rounded-xl border-2 border-ink bg-paper p-4">
            <h2 id="enlace-publico" className="font-shout text-2xl">{t.publicLinkTitle}</h2>
            <CopyField id="public-link" label={t.publicLinkLabel} value={publicUrl} />
            <ShareActions
              url={publicUrl}
              title={m.share.treeTitle(name)}
              text={m.share.ownerText}
              invite={{ name, slug: result.slug, theme, count: 0 }}
            />
          </section>

          <section aria-labelledby="enlace-privado" className="space-y-3 rounded-xl border-2 border-berry-ink bg-[#FBEDEA] p-4">
            <h2 id="enlace-privado" className="flex items-center gap-2 font-shout text-2xl">
              <KeyRound className="size-6" aria-hidden="true" /> {t.keyTitle}
            </h2>
            <p className="text-[15px]">
              {t.keyTextA} <strong>{t.keyTextStrong}</strong>{t.keyTextB}
            </p>
            <AccessKey name={name} slug={result.slug} theme={theme} keyValue={result.token} idPrefix="created" />
            <p className="text-sm text-muted-foreground">{t.keyRemembered}</p>
            <Button asChild variant="forest">
              <Link to={`/admin/${result.slug}`}>{t.goToPanel}</Link>
            </Button>
          </section>
        </div>
      </div>
    </div>
  );
}

export default function CreateTree() {
  const ids = { name: useId(), slug: useId(), date: useId(), anon: useId() };
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugStatus, setSlugStatus] = useState<{ state: "idle" | "checking" | "ok" | "bad"; message?: string }>({ state: "idle" });
  const [theme, setTheme] = useState<TreeTheme>("clasico");
  const [reveal, setReveal] = useState<RevealChoice>("navidad");
  const xmas = useMemo(() => nextChristmasDate(), []);
  const [customDate, setCustomDate] = useState(() => toDatetimeLocal(xmas));
  const [allowAnonymous, setAllowAnonymous] = useState(false);
  const [website, setWebsite] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<CreateTreeResult | null>(null);
  const { m } = useI18n();
  const t = m.create;

  if (!backend) return <ConfigErrorState />;
  const api = backend;
  if (result) return <CreatedView result={result} name={name.trim()} theme={theme} />;

  const checkSlug = async () => {
    const value = slug.trim().toLowerCase();
    if (!value) return setSlugStatus({ state: "idle" });
    const local = slugMessage(value);
    if (local) return setSlugStatus({ state: "bad", message: local });
    setSlugStatus({ state: "checking" });
    try {
      const res = await api.checkSlug(value);
      setSlugStatus(res.available ? { state: "ok", message: t.slugFree } : { state: "bad", message: res.reason ?? m.errors.codes.slug_taken });
    } catch {
      setSlugStatus({ state: "idle" });
    }
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const next: Record<string, string> = {};
    const trimmed = name.trim();
    if (!trimmed) next.name = t.nameRequired;
    else if (trimmed.length > LIMITS.treeName) next.name = t.nameTooLong(LIMITS.treeName);
    else {
      const bad = moderationMessage(trimmed);
      if (bad) next.name = bad;
    }
    const s = slug.trim().toLowerCase();
    if (s) {
      const err = slugMessage(s);
      if (err) next.slug = err;
    }
    let revealAt: Date = xmas;
    if (reveal === "ahora") revealAt = new Date();
    if (reveal === "personalizada") {
      const d = fromDatetimeLocal(customDate);
      if (!d) next.date = t.dateInvalid;
      else revealAt = d;
    }
    setErrors(next);
    if (Object.keys(next).length) {
      document.getElementById(next.name ? ids.name : next.slug ? ids.slug : ids.date)?.focus();
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.createTree({
        name: trimmed,
        slug: s || undefined,
        theme,
        reveal_at: revealAt.toISOString(),
        allow_anonymous: allowAnonymous,
        website,
      });
      rememberOwner(res.slug, res.token);
      setResult(res);
      window.scrollTo({ top: 0 });
    } catch (err) {
      if (err instanceof ApiError && err.code === "slug_taken") {
        setErrors({ slug: err.message });
        document.getElementById(ids.slug)?.focus();
      } else if (err instanceof ApiError && err.code.startsWith("name")) {
        setErrors({ name: err.message });
      } else {
        setFormError(err instanceof Error ? err.message : t.failed);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const slugPreview = slug.trim().toLowerCase() || `${slugify(name) || t.slugFallback}-xxxxxx`;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 md:py-14">
      <h1 className="font-shout text-5xl sm:text-7xl">{t.title}</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted-foreground">
        {t.lead}
      </p>

      <form onSubmit={onSubmit} noValidate className="mt-10 grid gap-10 md:grid-cols-[1.25fr_1fr]">
        <div className="space-y-8">
          {/* Name */}
          <div className="space-y-2">
            <Label htmlFor={ids.name} className="text-lg font-bold">{t.nameLabel}</Label>
            <Input
              id={ids.name}
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={LIMITS.treeName}
              placeholder={t.namePlaceholder}
              autoComplete="off"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? `${ids.name}-err` : undefined}
              className="h-14 text-xl"
            />
            {errors.name && <p id={`${ids.name}-err`} className="text-sm font-semibold text-berry-ink">{errors.name}</p>}
          </div>

          {/* Theme */}
          <fieldset className="space-y-3">
            <legend className="text-lg font-bold">{t.themeLegend}</legend>
            <RadioGroupPrimitive.Root value={theme} onValueChange={(v) => setTheme(v as TreeTheme)} className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-5" aria-label={t.themeAria}>
              {THEMES.map((th) => (
                <RadioGroupPrimitive.Item
                  key={th}
                  value={th}
                  aria-label={m.catalog.themes[th].name}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-xl border-2 border-ink/25 bg-paper p-2 text-center transition-[box-shadow,border-color,transform] hover:border-ink",
                    "data-[state=checked]:border-ink data-[state=checked]:shadow-[4px_4px_0_var(--ink)] data-[state=checked]:-translate-y-0.5",
                  )}
                >
                  <Tree theme={th} packages={3} className="w-full max-w-[120px]" />
                  <span className="text-sm leading-tight font-bold">{m.catalog.themes[th].short}</span>
                </RadioGroupPrimitive.Item>
              ))}
            </RadioGroupPrimitive.Root>
            <p className="text-sm text-muted-foreground" aria-live="polite">{m.catalog.themes[theme].blurb}</p>
          </fieldset>

          {/* Reveal */}
          <fieldset className="space-y-3">
            <legend className="text-lg font-bold">{t.revealLegend}</legend>
            <RadioGroupPrimitive.Root value={reveal} onValueChange={(v) => setReveal(v as RevealChoice)} className="grid gap-2">
              {([
                ["navidad", t.revealXmas, t.revealXmasHint],
                ["ahora", t.revealNow, t.revealNowHint],
                ["personalizada", t.revealCustom, t.revealCustomHint],
              ] as const).map(([value, title, hint]) => (
                <RadioGroupPrimitive.Item
                  key={value}
                  value={value}
                  className="flex min-h-14 items-center gap-3 rounded-xl border-2 border-ink/25 bg-paper px-4 py-2 text-left hover:border-ink data-[state=checked]:border-ink data-[state=checked]:bg-[#FFF8E6]"
                >
                  <span className="grid size-5 shrink-0 place-items-center rounded-full border-2 border-ink" aria-hidden="true">
                    <RadioGroupPrimitive.Indicator className="size-2.5 rounded-full bg-berry-ink" />
                  </span>
                  <span>
                    <span className="block font-bold">{title}</span>
                    <span className="block text-sm text-muted-foreground">{hint}</span>
                  </span>
                </RadioGroupPrimitive.Item>
              ))}
            </RadioGroupPrimitive.Root>
            {reveal === "personalizada" && (
              <div className="space-y-1.5 pl-1">
                <Label htmlFor={ids.date} className="flex items-center gap-1.5 font-bold">
                  <CalendarClock className="size-4" aria-hidden="true" /> {t.dateLabel}
                </Label>
                <Input
                  id={ids.date}
                  type="datetime-local"
                  value={customDate}
                  min={toDatetimeLocal(new Date())}
                  onChange={(e) => setCustomDate(e.target.value)}
                  aria-invalid={Boolean(errors.date)}
                  className="max-w-xs"
                />
                {errors.date && <p className="text-sm font-semibold text-berry-ink">{errors.date}</p>}
              </div>
            )}
          </fieldset>
        </div>

        <div className="space-y-8">
          {/* Slug */}
          <div className="space-y-2">
            <Label htmlFor={ids.slug} className="text-lg font-bold">{t.slugLabel} <span className="font-normal text-muted-foreground">{t.optional}</span></Label>
            <Input
              id={ids.slug}
              value={slug}
              onChange={(e) => {
                setSlug(e.target.value.toLowerCase().replace(/\s+/g, "-"));
                setSlugStatus({ state: "idle" });
              }}
              onBlur={checkSlug}
              maxLength={LIMITS.slugMax}
              placeholder={t.slugPlaceholder}
              autoComplete="off"
              spellCheck={false}
              aria-invalid={Boolean(errors.slug) || slugStatus.state === "bad"}
              aria-describedby={`${ids.slug}-hint`}
            />
            <p id={`${ids.slug}-hint`} className="text-sm break-all text-muted-foreground">
              {t.slugPreview} …/#/a/<strong className="text-ink">{slugPreview}</strong>
            </p>
            <p aria-live="polite" className={cn("text-sm font-semibold", (errors.slug || slugStatus.state === "bad") ? "text-berry-ink" : "text-pine")}>
              {errors.slug ?? (slugStatus.state === "checking" ? t.slugChecking : slugStatus.message ?? "")}
            </p>
          </div>

          {/* Anonymous */}
          <div className="flex items-start justify-between gap-4 rounded-xl border-2 border-ink/25 bg-paper p-4">
            <div>
              <Label htmlFor={ids.anon} className="font-bold">{t.anonLabel}</Label>
              <p id={`${ids.anon}-hint`} className="mt-1 text-sm text-muted-foreground">
                {t.anonHint}
              </p>
            </div>
            <Switch id={ids.anon} checked={allowAnonymous} onCheckedChange={setAllowAnonymous} aria-describedby={`${ids.anon}-hint`} />
          </div>

          {/* Honeypot: invisible to people, irresistible to bots. */}
          <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
            <label htmlFor="website-field">{t.honeypot}</label>
            <input id="website-field" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
          </div>

          <div className="space-y-3">
            {formError && (
              <p role="alert" className="rounded-lg border-2 border-berry-ink bg-[#FBEDEA] p-3 font-semibold text-berry-ink">
                {formError}
              </p>
            )}
            <Button type="submit" size="xl" className="w-full" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 className="size-6 animate-spin" aria-hidden="true" /> {t.submitting}
                </>
              ) : (
                t.submit
              )}
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              {t.legalA} <Link to="/condiciones" className="font-semibold text-berry-ink underline underline-offset-2">{t.legalTerms}</Link> {t.legalAnd}{" "}
              <Link to="/privacidad" className="font-semibold text-berry-ink underline underline-offset-2">{t.legalPrivacy}</Link>.
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}
