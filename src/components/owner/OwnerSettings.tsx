import { useId, useState, type FormEvent } from "react";
import { AccessKey } from "@/components/owner/AccessKey";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, KeyRound, Loader2, LogOut, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { CopyField } from "@/components/ShareActions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import type { OwnerDashboard, TreeUpdate } from "@/lib/api";
import { formatDateTime, fromDatetimeLocal, nextChristmasDate, toDatetimeLocal } from "@/lib/dates";
import { PASSWORD_LIMITS } from "@shared/keys.ts";
import { shareTreeUrl } from "@/lib/share";
import { useI18n } from "@/i18n";

type Choice = "mantener" | "ahora" | "navidad" | "personalizada";

export function OwnerSettings({
  data,
  token,
  onUpdate,
  onSetPassword,
  onRotateKey,
  onForget,
  onDeleteTree,
}: {
  data: OwnerDashboard;
  token: string;
  onUpdate: (patch: TreeUpdate) => Promise<void>;
  onSetPassword: (password: string | null) => Promise<void>;
  onRotateKey: () => Promise<string>;
  onForget: () => Promise<void>;
  onDeleteTree: (confirm: string) => Promise<void>;
}) {
  const ids = { reveal: useId(), date: useId(), anon: useId(), confirm: useId() };
  const navigate = useNavigate();
  const [choice, setChoice] = useState<Choice>("mantener");
  const [custom, setCustom] = useState(() => toDatetimeLocal(new Date(data.tree.reveal_at)));
  const [saving, setSaving] = useState(false);
  const [anonSaving, setAnonSaving] = useState(false);
  const [confirm, setConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);
  const { m } = useI18n();
  const t = m.settings;

  const saveReveal = async () => {
    let date: Date | null = null;
    if (choice === "ahora") date = new Date();
    if (choice === "navidad") date = nextChristmasDate();
    if (choice === "personalizada") date = fromDatetimeLocal(custom);
    if (!date) {
      toast.error(t.dateInvalid);
      return;
    }
    setSaving(true);
    try {
      await onUpdate({ reveal_at: date.toISOString() });
      setChoice("mantener");
      toast.success(choice === "ahora" ? t.openedNow : t.dateChanged);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t.saveFailed);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section aria-labelledby="ajuste-apertura" className="space-y-4 rounded-2xl border-2 border-ink/15 bg-paper p-6">
        <h2 id="ajuste-apertura" className="font-shout text-3xl">{t.revealTitle}</h2>
        <p className="text-muted-foreground">{t.currently} <strong className="text-ink">{formatDateTime(data.tree.reveal_at)}</strong>{data.is_revealed ? t.alreadyOpen : ""}.</p>
        <div className="space-y-2">
          <Label htmlFor={ids.reveal} className="font-bold">{t.changeTo}</Label>
          <Select value={choice} onValueChange={(v) => setChoice(v as Choice)}>
            <SelectTrigger id={ids.reveal} className="h-11 w-full border-2 border-input bg-paper">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="mantener">{t.keep}</SelectItem>
              <SelectItem value="ahora">{t.now}</SelectItem>
              <SelectItem value="navidad">{t.xmas}</SelectItem>
              <SelectItem value="personalizada">{t.other}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {choice === "personalizada" && (
          <div className="space-y-1.5">
            <Label htmlFor={ids.date} className="font-bold">{t.dateTime}</Label>
            <Input id={ids.date} type="datetime-local" value={custom} onChange={(e) => setCustom(e.target.value)} className="max-w-xs" />
            <p className="text-sm text-muted-foreground">{t.pastNote}</p>
          </div>
        )}
        <Button variant="forest" onClick={saveReveal} disabled={choice === "mantener" || saving}>
          {saving && <Loader2 className="animate-spin" aria-hidden="true" />} {t.saveDate}
        </Button>
      </section>

      <section aria-labelledby="ajuste-anonimos" className="space-y-4 rounded-2xl border-2 border-ink/15 bg-paper p-6">
        <h2 id="ajuste-anonimos" className="font-shout text-3xl">{t.anonTitle}</h2>
        <div className="flex items-start justify-between gap-4">
          <div>
            <Label htmlFor={ids.anon} className="font-bold">{t.anonLabel}</Label>
            <p className="mt-1 text-sm text-muted-foreground">{t.anonHint}</p>
          </div>
          <Switch
            id={ids.anon}
            checked={data.tree.allow_anonymous}
            disabled={anonSaving}
            onCheckedChange={async (v) => {
              setAnonSaving(true);
              try {
                await onUpdate({ allow_anonymous: v });
                toast.success(v ? t.anonOn : t.anonOff);
              } catch (err) {
                toast.error(err instanceof Error ? err.message : t.saveFailed);
              } finally {
                setAnonSaving(false);
              }
            }}
          />
        </div>
      </section>

      <AccessSection data={data} token={token} onRotateKey={onRotateKey} />
      <PasswordSection data={data} onSetPassword={onSetPassword} />

      <section aria-labelledby="ajuste-enlaces" className="space-y-4 rounded-2xl border-2 border-ink/15 bg-paper p-6 lg:col-span-2">
        <h2 id="ajuste-enlaces" className="font-shout text-3xl">{t.linksTitle}</h2>
        <CopyField id="set-public" label={t.publicLabel} value={shareTreeUrl(data.tree.slug)} hint={t.publicHint} />
        <Separator className="bg-ink/10" />
        <div className="flex flex-wrap gap-3">
          <Button
            variant="outline"
            onClick={async () => {
              await onForget();
              toast.success(t.forgotten);
              navigate(`/a/${data.tree.slug}`);
            }}
          >
            <LogOut aria-hidden="true" /> {t.forget}
          </Button>
          <Dialog onOpenChange={(o) => !o && setConfirm("")}>
            <DialogTrigger asChild>
              <Button variant="ghost" className="text-berry-ink">
                <Trash2 aria-hidden="true" /> {t.fell}
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>{t.fellTitle}</DialogTitle>
                <DialogDescription className="text-base">
                  {t.fellText}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-1.5">
                <Label htmlFor={ids.confirm} className="font-bold">{t.fellConfirmA} <code className="rounded bg-ink/8 px-1">{data.tree.slug}</code> {t.fellConfirmB}</Label>
                <Input id={ids.confirm} value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" spellCheck={false} />
              </div>
              <DialogFooter>
                <Button
                  variant="destructive"
                  disabled={confirm !== data.tree.slug || deleting}
                  onClick={async () => {
                    setDeleting(true);
                    try {
                      await onDeleteTree(confirm);
                    } catch (err) {
                      toast.error(err instanceof Error ? err.message : t.fellFailed);
                      setDeleting(false);
                    }
                  }}
                >
                  {deleting ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Trash2 aria-hidden="true" />} {t.fellForever}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </section>
    </div>
  );
}

function AccessSection({ data, token, onRotateKey }: { data: OwnerDashboard; token: string; onRotateKey: () => Promise<string> }) {
  const [freshKey, setFreshKey] = useState<string | null>(null);
  const [rotating, setRotating] = useState(false);
  const [open, setOpen] = useState(false);
  const viaKey = data.access.via === "key";
  const shownKey = freshKey ?? (viaKey ? token : null);
  const { m } = useI18n();
  const t = m.settings;

  const rotate = async () => {
    setRotating(true);
    try {
      setFreshKey(await onRotateKey());
      setOpen(false);
      toast.success(t.rotated);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t.rotateFailed);
    } finally {
      setRotating(false);
    }
  };

  return (
    <section aria-labelledby="ajuste-llave" className="space-y-4 rounded-2xl border-2 border-berry-ink bg-[#FBEDEA] p-6">
      <h2 id="ajuste-llave" className="flex items-center gap-2 font-shout text-3xl">
        <KeyRound className="size-7" aria-hidden="true" /> {t.keyTitle}
      </h2>
      {shownKey ? (
        <>
          <p className="text-[15px]">
            {t.keyTextA} <strong>{m.nav.login}</strong>{t.keyTextB}
          </p>
          <AccessKey name={data.tree.name} slug={data.tree.slug} theme={data.tree.theme} keyValue={shownKey} idPrefix="set" />
        </>
      ) : (
        <p className="text-[15px]">
          {t.viaPassword}
        </p>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="ghost" className="text-berry-ink">
            <RefreshCw aria-hidden="true" /> {t.rotate}
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t.rotateTitle}</DialogTitle>
            <DialogDescription className="text-base">
              {t.rotateText}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="forest" onClick={rotate} disabled={rotating}>
              {rotating ? <Loader2 className="animate-spin" aria-hidden="true" /> : <RefreshCw aria-hidden="true" />} {t.rotateYes}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function PasswordSection({ data, onSetPassword }: { data: OwnerDashboard; onSetPassword: (password: string | null) => Promise<void> }) {
  const ids = { pass: useId(), repeat: useId(), hint: useId() };
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const has = data.access.has_password;
  const { m } = useI18n();
  const t = m.settings;

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < PASSWORD_LIMITS.min) return setError(t.passShort(PASSWORD_LIMITS.min));
    if (password !== repeat) return setError(t.passMismatch);
    setSaving(true);
    try {
      await onSetPassword(password);
      setPassword("");
      setRepeat("");
      toast.success(has ? t.passChanged : t.passSaved);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.saveFailed);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setSaving(true);
    try {
      await onSetPassword(null);
      toast.success(t.passRemoved);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t.passRemoveFailed);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-labelledby="ajuste-pass" className="space-y-4 rounded-2xl border-2 border-ink/15 bg-paper p-6">
      <h2 id="ajuste-pass" className="font-shout text-3xl">{t.passTitle}</h2>
      <p className="text-[15px] text-muted-foreground">
        {has
          ? t.passHas
          : t.passNone}
      </p>
      <form onSubmit={save} noValidate className="space-y-3">
        <input type="text" name="username" autoComplete="username" value={data.tree.slug} readOnly hidden />
        <div className="space-y-1.5">
          <Label htmlFor={ids.pass} className="font-bold">{has ? t.passNew : t.pass}</Label>
          <div className="flex gap-2">
            <Input
              id={ids.pass}
              type={show ? "text" : "password"}
              autoComplete="new-password"
              value={password}
              maxLength={PASSWORD_LIMITS.max}
              onChange={(e) => setPassword(e.target.value)}
              aria-describedby={ids.hint}
            />
            <Button type="button" variant="outline" size="icon" onClick={() => setShow((s) => !s)} aria-label={show ? t.hidePasswords : t.showPasswords} aria-pressed={show}>
              {show ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
            </Button>
          </div>
          <p id={ids.hint} className="text-sm text-muted-foreground">{t.passHint(PASSWORD_LIMITS.min)}</p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={ids.repeat} className="font-bold">{t.repeat}</Label>
          <Input id={ids.repeat} type={show ? "text" : "password"} autoComplete="new-password" value={repeat} maxLength={PASSWORD_LIMITS.max} onChange={(e) => setRepeat(e.target.value)} />
        </div>
        {error && <p role="alert" className="text-[15px] font-semibold text-berry-ink">{error}</p>}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" variant="forest" disabled={saving || !password}>
            {saving && <Loader2 className="animate-spin" aria-hidden="true" />} {has ? t.passChange : t.passSave}
          </Button>
          {has && (
            <Button type="button" variant="ghost" className="text-berry-ink" onClick={remove} disabled={saving}>
              {t.passRemove}
            </Button>
          )}
        </div>
      </form>
    </section>
  );
}
