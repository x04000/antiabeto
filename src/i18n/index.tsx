import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { CatalogGift, CategoryId } from "@shared/catalog.ts";
import type { GiftText } from "./catalog-text";
import es, { type Messages } from "./es";
import { DEFAULT_LOCALE, INTL_TAG, isLocale, LOCALES, type Locale } from "./locales";

export { LOCALES, LOCALE_NAMES, type Locale } from "./locales";
export type { Messages } from "./es";

const STORAGE_KEY = "antiabeto:lang";

/** Spanish ships in the main bundle; every other language is its own chunk, loaded on demand. */
const loaders: Record<Exclude<Locale, "es">, () => Promise<{ default: Messages }>> = {
  en: () => import("./locales/en"),
  fr: () => import("./locales/fr"),
  de: () => import("./locales/de"),
  it: () => import("./locales/it"),
  pt: () => import("./locales/pt"),
  ca: () => import("./locales/ca"),
  gl: () => import("./locales/gl"),
  eu: () => import("./locales/eu"),
  ru: () => import("./locales/ru"),
  ja: () => import("./locales/ja"),
  zh: () => import("./locales/zh"),
  ko: () => import("./locales/ko"),
};

// Module-level copy for code outside React (canvas images, dates, API errors).
let currentLocale: Locale = DEFAULT_LOCALE;
let currentMessages: Messages = es;

export const getLocale = () => currentLocale;
export const getMessages = () => currentMessages;
export const intlTag = () => INTL_TAG[currentLocale];

async function load(locale: Locale): Promise<Messages> {
  return locale === "es" ? es : (await loaders[locale]()).default;
}

function apply(locale: Locale, messages: Messages) {
  currentLocale = locale;
  currentMessages = messages;
  document.documentElement.lang = INTL_TAG[locale];
}

function savedLocale(): Locale {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return isLocale(v) ? v : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}

/** Loads the saved language before the first render, so nobody sees a flash of Spanish. */
export async function initI18n(): Promise<void> {
  const locale = savedLocale();
  try {
    apply(locale, await load(locale));
  } catch {
    apply(DEFAULT_LOCALE, es);
  }
}

interface I18nValue {
  locale: Locale;
  m: Messages;
  setLocale: (locale: Locale) => Promise<void>;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ locale: Locale; m: Messages }>(() => ({ locale: currentLocale, m: currentMessages }));

  const setLocale = useCallback(async (locale: Locale) => {
    const messages = await load(locale);
    apply(locale, messages);
    try {
      localStorage.setItem(STORAGE_KEY, locale);
    } catch {
      /* private mode: the choice lasts until reload */
    }
    setState({ locale, m: messages });
  }, []);

  useEffect(() => {
    document.documentElement.lang = INTL_TAG[state.locale];
  }, [state.locale]);

  const value = useMemo(() => ({ ...state, setLocale }), [state, setLocale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n outside I18nProvider");
  return ctx;
}

/** Texts of a gift in the current language, falling back to the Spanish catalog. */
export function giftText(gift: Pick<CatalogGift, "id" | "name" | "description" | "suggestions" | "art">, m: Messages = currentMessages): Required<Pick<GiftText, "n" | "d" | "s">> & { l?: string } {
  const t = m.catalog.gifts[gift.id];
  return { n: t?.n ?? gift.name, d: t?.d ?? gift.description, s: t?.s ?? gift.suggestions, l: t?.l ?? gift.art.label };
}

/**
 * Name and description of a gift that was already sent. The database keeps a
 * Spanish snapshot; if the gift still exists in the catalog, show it in the
 * reader's language instead.
 */
export function sentGiftText(g: { catalog_id: string; gift_name: string; gift_description: string }, m: Messages = currentMessages) {
  const t = m.catalog.gifts[g.catalog_id];
  return { name: t?.n ?? g.gift_name, description: t?.d ?? g.gift_description };
}

export const categoryName = (id: CategoryId, m: Messages = currentMessages) => m.catalog.categories[id].name;

export { LOCALES as ALL_LOCALES };
