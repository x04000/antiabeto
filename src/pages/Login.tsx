import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import { ConfigErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, backend } from "@/lib/api";
import { resolveCredential, slugFromInput, tokenFromLink } from "@/lib/owner-access";
import { rememberOwner } from "@/lib/owner-store";
import { useI18n } from "@/i18n";

export default function Login() {
  const navigate = useNavigate();
  const [address, setAddress] = useState("");
  const [secret, setSecret] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { m } = useI18n();
  const t = m.login;

  if (!backend) return <ConfigErrorState />;
  const api = backend;
  const linkToken = tokenFromLink(address);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const slug = slugFromInput(address);
    if (!slug) {
      setError(t.needAddress);
      return;
    }
    if (!linkToken && !secret.trim()) {
      setError(t.needSecret);
      return;
    }
    setBusy(true);
    try {
      const token = await resolveCredential(api, slug, linkToken ? address : secret);
      rememberOwner(slug, token);
      navigate(`/admin/${slug}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setError(t.wrong);
      } else if (err instanceof ApiError && err.status === 429) {
        setError(err.message);
      } else {
        setError(err instanceof Error ? err.message : t.failed);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-10 md:py-16">
      <p className="flex items-center gap-1.5 text-sm font-bold text-muted-foreground">
        <KeyRound className="size-4" aria-hidden="true" /> {t.kicker}
      </p>
      <h1 className="mt-1 font-shout text-5xl sm:text-6xl">{t.title}</h1>
      <p className="mt-3 text-lg">
        {t.lead}
      </p>

      <form onSubmit={submit} noValidate className="mt-8 space-y-5 rounded-2xl border-2 border-ink bg-paper p-5 sm:p-6">
        <div className="space-y-1.5">
          <Label htmlFor="login-address" className="font-bold">{t.addressLabel}</Label>
          <Input
            id="login-address"
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder={t.addressPlaceholder}
            aria-describedby="login-address-hint"
          />
          <p id="login-address-hint" className="text-sm text-muted-foreground">
            {t.addressHintA} <code className="rounded bg-ink/8 px-1">#/a/</code> {t.addressHintB}
          </p>
        </div>

        {linkToken ? (
          <p className="rounded-lg bg-forest/10 px-3 py-2 text-[15px] font-semibold">{t.linkPasted}</p>
        ) : (
          <div className="space-y-1.5">
            <Label htmlFor="login-secret" className="font-bold">{t.secretLabel}</Label>
            <div className="flex gap-2">
              <Input
                id="login-secret"
                name="password"
                type={show ? "text" : "password"}
                autoComplete="current-password"
                autoCapitalize="none"
                spellCheck={false}
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXX"
                aria-describedby="login-secret-hint"
              />
              <Button type="button" variant="outline" size="icon" onClick={() => setShow((s) => !s)} aria-label={show ? m.common.hide : m.common.show} aria-pressed={show}>
                {show ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
              </Button>
            </div>
            <p id="login-secret-hint" className="text-sm text-muted-foreground">
              {t.secretHint}
            </p>
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-lg border-2 border-berry-ink bg-[#FBEDEA] px-3 py-2 text-[15px] font-semibold text-berry-ink">
            {error}
          </p>
        )}

        <Button type="submit" variant="forest" size="lg" className="w-full sm:w-auto" disabled={busy}>
          {busy && <Loader2 className="animate-spin" aria-hidden="true" />} {t.submit}
        </Button>
      </form>

      <div className="mt-6 space-y-2 text-[15px] text-muted-foreground">
        <p>
          <strong className="text-ink">{t.lostStrong}</strong>{t.lostText}
        </p>
        <p>
          {t.noTree}{" "}
          <Link to="/crear" className="inline-flex min-h-11 items-center font-semibold text-berry-ink underline underline-offset-2">{t.createLink}</Link>
        </p>
      </div>
    </div>
  );
}
