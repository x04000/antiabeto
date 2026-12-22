import { useState } from "react";
import { Languages, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LOCALE_NAMES, LOCALES, useI18n, type Locale } from "@/i18n";
import { cn } from "@/lib/utils";

/**
 * Language menu. Each language is written in itself, and the trigger shows the
 * current one's code, so someone who does not read Spanish can still find it.
 */
export function LanguageSwitcher({ className }: { className?: string }) {
  const { locale, setLocale, m } = useI18n();
  const [busy, setBusy] = useState(false);
  const change = async (next: string) => {
    if (next === locale) return;
    setBusy(true);
    try {
      await setLocale(next as Locale);
    } catch {
      toast.error("Could not load that language. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className={cn("h-11 gap-1.5 px-2.5 font-bold", className)} aria-label={m.nav.languageAria(LOCALE_NAMES[locale])}>
          {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Languages aria-hidden="true" />}
          <span className="uppercase">{locale}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-h-[70vh] w-48 overflow-y-auto">
        <DropdownMenuLabel>{m.nav.language}</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={locale} onValueChange={change}>
          {LOCALES.map((l) => (
            <DropdownMenuRadioItem key={l} value={l} lang={l}>
              {LOCALE_NAMES[l]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
