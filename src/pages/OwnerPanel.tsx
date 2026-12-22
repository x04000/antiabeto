import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ExternalLink, KeyRound, Loader2, Lock, LockOpen } from "lucide-react";
import { toast } from "sonner";
import { LockedGifts, RevealedGifts } from "@/components/owner/GiftReveal";
import { OwnerSettings } from "@/components/owner/OwnerSettings";
import { OwnerSummary } from "@/components/owner/OwnerSummary";
import { StoryGenerator } from "@/components/owner/StoryGenerator";
import { ConfigErrorState, ErrorState, StateCard, TreePageSkeleton } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { backend, ApiError, type OwnerDashboard, type TreeUpdate } from "@/lib/api";
import { resolveCredential } from "@/lib/owner-access";
import { forgetOwner, recallOwner, rememberOwner } from "@/lib/owner-store";
import { getMessages, useI18n } from "@/i18n";

function TokenPrompt({ slug, invalid, onToken }: { slug: string; invalid: boolean; onToken: (token: string) => void }) {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { m } = useI18n();
  const t = m.owner;
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!backend || !value.trim()) return;
    setBusy(true);
    setError(null);
    try {
      onToken(await resolveCredential(backend, slug, value));
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 401
          ? t.wrongCredential
          : err instanceof Error ? err.message : t.enterFailed,
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <StateCard glyph="key" title={invalid ? t.invalidTitle : t.needTitle}>
      <p>
        {invalid
          ? t.invalidText
          : t.needText}
      </p>
      <form onSubmit={submit} className="mx-auto mt-6 flex max-w-md flex-col gap-2 text-left">
        <input type="text" name="username" autoComplete="username" value={slug} readOnly hidden />
        <Label htmlFor="token-input" className="font-bold text-ink">{t.credentialLabel}</Label>
        <div className="flex gap-2">
          <Input id="token-input" type="password" name="password" value={value} onChange={(e) => setValue(e.target.value)} autoComplete="current-password" spellCheck={false} placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXX" />
          <Button type="submit" variant="forest" disabled={busy}>
            {busy && <Loader2 className="animate-spin" aria-hidden="true" />} {t.enter}
          </Button>
        </div>
        {error && <p role="alert" className="text-[15px] font-semibold text-berry-ink">{error}</p>}
        <Link to={`/a/${slug}`} className="mt-2 inline-flex min-h-11 items-center font-semibold text-berry-ink underline underline-offset-2">
          {t.publicPage}
        </Link>
      </form>
    </StateCard>
  );
}

type Load =
  | { state: "loading" }
  | { state: "ok"; data: OwnerDashboard }
  | { state: "invalid" }
  | { state: "error"; message: string };

export default function OwnerPanel() {
  const { slug = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const urlToken = params.get("k");
  const [token, setToken] = useState<string | null>(() => urlToken ?? recallOwner(slug));
  const [load, setLoad] = useState<Load>({ state: "loading" });
  const [tab, setTab] = useState("resumen");
  const { m } = useI18n();
  const t = m.owner;

  // Move the token out of the address bar as soon as possible (screenshots,
  // shoulder surfing, history sync). It stays on this device only.
  useEffect(() => {
    if (urlToken) {
      rememberOwner(slug, urlToken);
      setToken(urlToken);
      const next = new URLSearchParams(params);
      next.delete("k");
      setParams(next, { replace: true });
    }
  }, [urlToken, slug, params, setParams]);

  const fetchDashboard = useCallback(async () => {
    if (!backend || !token) return;
    try {
      // Refreshes keep the current view on screen; only the first load shows a skeleton.
      setLoad({ state: "ok", data: await backend.dashboard(slug, token) });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        forgetOwner(slug);
        setLoad({ state: "invalid" });
      } else {
        setLoad({ state: "error", message: err instanceof Error ? err.message : getMessages().owner.loadFailed });
      }
    }
  }, [slug, token]);

  useEffect(() => {
    void fetchDashboard();
  }, [fetchDashboard]);

  if (!backend) return <ConfigErrorState />;
  const api = backend;
  const acceptToken = (next: string) => {
    rememberOwner(slug, next);
    setLoad({ state: "loading" });
    setToken(next);
  };
  if (!token) return <TokenPrompt slug={slug} invalid={false} onToken={acceptToken} />;
  if (load.state === "invalid") return <TokenPrompt slug={slug} invalid onToken={acceptToken} />;
  if (load.state === "loading") return <TreePageSkeleton />;
  if (load.state === "error") return <ErrorState message={load.message} onRetry={fetchDashboard} />;

  const data = load.data;
  const update = async (patch: TreeUpdate) => {
    setLoad({ state: "ok", data: await api.updateTree(slug, token, patch) });
  };
  const deleteGift = async (giftId: string) => {
    setLoad({ state: "ok", data: await api.deleteGift(slug, token, giftId) });
  };
  const setPassword = async (password: string | null) => {
    setLoad({ state: "ok", data: await api.setPassword(slug, token, password) });
  };
  const rotateKey = async () => {
    const { key, dashboard } = await api.rotateKey(slug, token);
    // With the key, the old one stops working: switch this device to the new one.
    if (dashboard.access.via === "key") {
      rememberOwner(slug, key);
      setToken(key);
    }
    setLoad({ state: "ok", data: dashboard });
    return key;
  };
  const forgetDevice = async () => {
    try {
      await api.logout(slug, token);
    } catch {
      /* the local copy is forgotten anyway */
    }
    forgetOwner(slug);
    // Drop the in-memory copy too: if this panel is still mounted (a pending route
    // transition, the back button), it must ask for the key again.
    setToken(null);
  };
  const deleteTree = async (confirm: string) => {
    await api.deleteTree(slug, token, confirm);
    forgetOwner(slug);
    toast.success(t.treeDeleted);
    navigate("/", { replace: true });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:py-12">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="flex items-center gap-1.5 text-sm font-bold text-muted-foreground">
            <KeyRound className="size-4" aria-hidden="true" /> {t.kicker}
          </p>
          <h1 className="mt-1 font-shout text-5xl sm:text-7xl">
            {t.titleA} <span className="text-berry">{data.tree.name}</span>
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {data.is_revealed ? (
              <Badge variant="gold"><LockOpen aria-hidden="true" /> {t.revealedBadge}</Badge>
            ) : (
              <Badge variant="default"><Lock aria-hidden="true" /> {t.lockedBadge}</Badge>
            )}
          </div>
        </div>
        <Button asChild variant="outline">
          <Link to={`/a/${data.tree.slug}`}>
            <ExternalLink aria-hidden="true" /> {t.seePublic}
          </Link>
        </Button>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="mt-8">
        <TabsList className="no-scrollbar h-auto w-full justify-start overflow-x-auto sm:w-fit">
          <TabsTrigger value="resumen" className="h-10 flex-none px-4">{t.tabSummary}</TabsTrigger>
          <TabsTrigger value="regalos" className="h-10 flex-none px-4">{t.tabGifts(data.stats.total)}</TabsTrigger>
          <TabsTrigger value="balance" className="h-10 flex-none px-4">{t.tabStory}</TabsTrigger>
          <TabsTrigger value="ajustes" className="h-10 flex-none px-4">{t.tabSettings}</TabsTrigger>
        </TabsList>
        <TabsContent value="resumen" className="mt-6">
          <OwnerSummary data={data} />
          <div className="mt-6 flex flex-wrap gap-3">
            <Button onClick={() => setTab("regalos")}>{data.is_revealed ? t.openGifts : t.seeLocked}</Button>
            {data.is_revealed && data.stats.total > 0 && (
              <Button variant="gold" onClick={() => setTab("balance")}>{t.makeStory}</Button>
            )}
          </div>
        </TabsContent>
        <TabsContent value="regalos" className="mt-6">
          {data.is_revealed ? <RevealedGifts data={data} onDelete={deleteGift} /> : <LockedGifts data={data} onTimeUp={fetchDashboard} />}
        </TabsContent>
        <TabsContent value="balance" className="mt-6">
          <StoryGenerator data={data} />
        </TabsContent>
        <TabsContent value="ajustes" className="mt-6">
          <OwnerSettings
            data={data}
            token={token}
            onUpdate={update}
            onSetPassword={setPassword}
            onRotateKey={rotateKey}
            onForget={forgetDevice}
            onDeleteTree={deleteTree}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
