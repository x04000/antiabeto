import { useId, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { ArrowLeft, Dices, Loader2 } from "lucide-react";
import { fillSuggestion, GIFTS_BY_ID, POSTAL_STYLES, type PostalStyle } from "@shared/catalog.ts";
import { LIMITS } from "@shared/validation.ts";
import { GiftMark, TreeMark } from "@/components/art/Brand";
import { GiftArt } from "@/components/art/GiftArt";
import { Package } from "@/components/art/Package";
import { Postcard } from "@/components/Postcard";
import { ConfigErrorState, ErrorState, NotFoundState, TreePageSkeleton } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { backend } from "@/lib/api";
import { usePublicTree } from "@/pages/PublicTree";
import { cn } from "@/lib/utils";
import { moderationMessage } from "@/lib/validation-text";
import { giftText, useI18n } from "@/i18n";

const STYLE_SWATCH: Record<PostalStyle, string> = {
  clasica: "repeating-linear-gradient(-45deg,#D75C4D 0 6px,#FFFDF8 6px 10px,#263D30 10px 16px,#FFFDF8 16px 20px)",
  vintage: "#E9DCC0",
  lujo: "linear-gradient(135deg,#151515 60%,#E6C878 60%)",
  certificado: "repeating-radial-gradient(circle at 0 0,#FFFDF8 0 4px,#D3E3D6 4px 5px)",
  cutre: "#E6C878",
};

function Delivered({ slug, name }: { slug: string; name: string }) {
  const { m } = useI18n();
  const t = m.compose;
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-16 text-center" role="status">
      <div className="relative size-44 animate-rise">
        <Package variant={1} idPrefix="sent" className="size-full" />
        <span className="absolute -right-6 -bottom-2 rotate-[-10deg] animate-stamp rounded-md border-[3px] border-berry-ink px-2 py-0.5 font-shout text-xl text-berry-ink">
          {t.delivered}
        </span>
      </div>
      <h1 className="mt-8 font-shout text-5xl sm:text-6xl">{t.deliveredTitle}</h1>
      <p className="mt-4 text-lg text-muted-foreground">
        {t.deliveredText(name)}
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button asChild>
          <Link to={`/a/${slug}/regalar`}>
            {t.another} <GiftMark className="size-5" />
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/crear">
            {t.createOwn} <TreeMark className="size-6" />
          </Link>
        </Button>
      </div>
    </div>
  );
}

export default function ComposePostcard() {
  const { slug = "", giftId = "" } = useParams();
  const { load, reload } = usePublicTree(slug);
  const gift = GIFTS_BY_ID[giftId];
  const ids = { message: useId(), sender: useId(), anon: useId() };
  const startedAt = useRef(Date.now());
  const { m } = useI18n();
  const t = m.compose;
  const gt = gift ? giftText(gift, m) : null;

  const [style, setStyle] = useState<PostalStyle>("clasica");
  const [suggestionIdx, setSuggestionIdx] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [sender, setSender] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [website, setWebsite] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const tree = load.state === "ok" ? load.data.tree : null;
  const text = message ?? (gt && tree ? fillSuggestion(gt.s[0], tree.name) : "");
  // m is a dependency so the warning switches language with the rest of the page.
  const liveProblem = useMemo(() => (text.trim().length >= LIMITS.messageMin ? moderationMessage(text) : null), [text, m]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!backend) return <ConfigErrorState />;
  const api = backend;
  if (!gift || !gt) return <NotFoundState />;
  if (load.state === "loading") return <TreePageSkeleton />;
  if (load.state === "notfound") return <NotFoundState kind="tree" />;
  if (load.state === "error" || !tree) return <ErrorState message={load.state === "error" ? load.message : m.errors.generic} onRetry={reload} />;
  if (sent) return <Delivered slug={tree.slug} name={tree.name} />;

  const remaining = LIMITS.messageMax - text.length;
  const signAnonymously = tree.allow_anonymous && anonymous;

  const giveIdea = () => {
    const next = (suggestionIdx + 1) % gt.s.length;
    setSuggestionIdx(next);
    setMessage(fillSuggestion(gt.s[next], tree.name));
    setErrors((e) => ({ ...e, message: "" }));
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const next: Record<string, string> = {};
    const msg = text.trim();
    if (msg.length < LIMITS.messageMin) next.message = t.messageShort;
    else if (msg.length > LIMITS.messageMax) next.message = t.messageOver(msg.length - LIMITS.messageMax);
    else {
      const bad = moderationMessage(msg);
      if (bad) next.message = bad;
    }
    if (!signAnonymously) {
      const s = sender.trim();
      if (!s) next.sender = t.senderRequired;
      else if (s.length > LIMITS.senderName) next.sender = t.senderTooLong(LIMITS.senderName);
      else {
        const bad = moderationMessage(s);
        if (bad) next.sender = bad;
      }
    }
    setErrors(next);
    if (next.message || next.sender) {
      document.getElementById(next.message ? ids.message : ids.sender)?.focus();
      return;
    }
    setSending(true);
    try {
      await api.sendGift({
        slug: tree.slug,
        catalog_id: gift.id,
        message: msg,
        sender_name: signAnonymously ? "" : sender.trim(),
        anonymous: signAnonymously,
        postal_style: style,
        website,
        elapsed_ms: Date.now() - startedAt.current,
      });
      setSent(true);
      window.scrollTo({ top: 0 });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : t.failed);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:py-12">
      <Link to={`/a/${tree.slug}/regalar`} className="inline-flex min-h-11 items-center gap-1.5 font-bold hover:underline">
        <ArrowLeft className="size-4" aria-hidden="true" /> {t.changeGift}
      </Link>
      <div className="mt-2 flex items-center gap-4">
        <GiftArt art={{ ...gift.art, label: gt.l }} className="size-20 shrink-0 -rotate-6" />
        <div>
          <p className="text-sm font-bold text-muted-foreground">{t.giftFor(tree.name, m.catalog.categories[gift.category].name)}</p>
          <p className="text-xl leading-snug font-bold">{gt.n}</p>
        </div>
      </div>
      <h1 className="mt-6 font-shout text-5xl sm:text-7xl">{t.title}</h1>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1.1fr_1fr]">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <p className="mb-3 text-sm font-bold text-muted-foreground" id="preview-label">{t.preview}</p>
          <div aria-labelledby="preview-label">
            <Postcard style={style} recipient={tree.name} message={text || "…"} sender={signAnonymously ? null : sender.trim() || t.yourName} gift={{ name: gt.n, art: { ...gift.art, label: gt.l } }} />
          </div>
        </div>

        <form onSubmit={onSubmit} noValidate className="space-y-7">
          <fieldset className="space-y-3">
            <legend className="text-lg font-bold">{t.styleLegend}</legend>
            <RadioGroupPrimitive.Root value={style} onValueChange={(v) => setStyle(v as PostalStyle)} className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {POSTAL_STYLES.map((s) => (
                <RadioGroupPrimitive.Item
                  key={s}
                  value={s}
                  className="flex min-h-14 items-center gap-2.5 rounded-xl border-2 border-ink/25 bg-paper p-2 text-left hover:border-ink data-[state=checked]:border-ink data-[state=checked]:shadow-[3px_3px_0_var(--ink)]"
                >
                  <span className="size-9 shrink-0 rounded-md border-2 border-ink" style={{ background: STYLE_SWATCH[s] }} aria-hidden="true" />
                  <span className="text-sm leading-tight font-bold">{m.catalog.styles[s].name}</span>
                </RadioGroupPrimitive.Item>
              ))}
            </RadioGroupPrimitive.Root>
            <p className="text-sm text-muted-foreground" aria-live="polite">{m.catalog.styles[style].blurb}</p>
          </fieldset>

          <div className="space-y-2">
            <div className="flex items-end justify-between gap-3">
              <Label htmlFor={ids.message} className="text-lg font-bold">{t.messageLabel}</Label>
              <Button type="button" variant="gold" size="sm" onClick={giveIdea}>
                <Dices aria-hidden="true" /> {t.idea}
              </Button>
            </div>
            <Textarea
              id={ids.message}
              value={text}
              onChange={(e) => {
                setMessage(e.target.value);
                if (errors.message) setErrors((x) => ({ ...x, message: "" }));
              }}
              maxLength={LIMITS.messageMax + 50}
              rows={5}
              className="min-h-36 font-hand text-2xl leading-tight"
              aria-invalid={Boolean(errors.message) || remaining < 0 || Boolean(liveProblem)}
              aria-describedby={`${ids.message}-count ${ids.message}-err`}
            />
            <div className="flex items-start justify-between gap-3 text-sm">
              <p id={`${ids.message}-err`} className="font-semibold text-berry-ink" aria-live="polite">
                {errors.message || liveProblem || ""}
              </p>
              <p id={`${ids.message}-count`} className={cn("shrink-0 font-bold tabular-nums", remaining < 0 ? "text-berry-ink" : remaining < 30 ? "text-gold-ink" : "text-muted-foreground")}>
                {text.length}/{LIMITS.messageMax}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor={ids.sender} className="text-lg font-bold">{t.senderLabel}</Label>
            <div className="flex items-center gap-2">
              <span className="shrink-0 font-hand text-2xl">{t.fromPrefix}</span>
              <Input
                id={ids.sender}
                value={sender}
                onChange={(e) => {
                  setSender(e.target.value);
                  if (errors.sender) setErrors((x) => ({ ...x, sender: "" }));
                }}
                maxLength={LIMITS.senderName}
                placeholder={t.senderPlaceholder}
                autoComplete="nickname"
                disabled={signAnonymously}
                aria-invalid={Boolean(errors.sender)}
                aria-describedby={`${ids.sender}-hint`}
              />
            </div>
            <p id={`${ids.sender}-hint`} className={cn("text-sm", errors.sender ? "font-semibold text-berry-ink" : "text-muted-foreground")}>
              {errors.sender || t.senderHint(tree.name)}
            </p>
            {tree.allow_anonymous && (
              <div className="flex items-center justify-between gap-3 rounded-lg border-2 border-ink/20 bg-paper p-3">
                <Label htmlFor={ids.anon} className="font-semibold">{t.anonLabel}</Label>
                <Switch id={ids.anon} checked={anonymous} onCheckedChange={setAnonymous} />
              </div>
            )}
          </div>

          <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
            <label htmlFor="website-gift">{m.create.honeypot}</label>
            <input id="website-gift" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
          </div>

          {submitError && (
            <p role="alert" className="rounded-lg border-2 border-berry-ink bg-[#FBEDEA] p-3 font-semibold text-berry-ink">{submitError}</p>
          )}
          <Button type="submit" size="xl" className="w-full" disabled={sending}>
            {sending ? (
              <>
                <Loader2 className="size-6 animate-spin" aria-hidden="true" /> {t.sending}
              </>
            ) : (
              <>
                {t.send} <GiftMark className="size-7" />
              </>
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
