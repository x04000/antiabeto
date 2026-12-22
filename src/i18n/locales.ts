/**
 * Languages of the web. Spanish is the default and the source of every text;
 * the rest are translations that must have exactly the same keys (TypeScript
 * checks it). Routes stay the same in every language.
 */
export const LOCALES = ["es", "en", "fr", "de", "it", "pt", "ca", "gl", "eu", "ru", "ja", "zh", "ko"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "es";

/** Each language written in itself, as people look for it in a menu. */
export const LOCALE_NAMES: Record<Locale, string> = {
  es: "Español",
  en: "English",
  fr: "Français",
  de: "Deutsch",
  it: "Italiano",
  pt: "Português",
  ca: "Català",
  gl: "Galego",
  eu: "Euskara",
  ru: "Русский",
  ja: "日本語",
  zh: "中文",
  ko: "한국어",
};

/** BCP 47 tags for Intl (dates, plurals) and <html lang>. */
export const INTL_TAG: Record<Locale, string> = {
  es: "es-ES",
  en: "en-GB",
  fr: "fr-FR",
  de: "de-DE",
  it: "it-IT",
  pt: "pt-BR",
  ca: "ca-ES",
  gl: "gl-ES",
  eu: "eu-ES",
  ru: "ru-RU",
  ja: "ja-JP",
  zh: "zh-CN",
  ko: "ko-KR",
};

export const isLocale = (v: unknown): v is Locale => typeof v === "string" && (LOCALES as readonly string[]).includes(v);
