import type { CategoryId, PostalStyle, TreeTheme } from "@shared/catalog.ts";

/** Translated text of one gift. {nombre} in a suggestion is the recipient's name in every language. */
export interface GiftText {
  /** Name. */
  n: string;
  /** Humorous description. */
  d: string;
  /** Postcard suggestions (at least two). */
  s: string[];
  /** Short engraving printed on trophies, kits and diplomas, if the gift has one. */
  l?: string;
}

export interface CategoryText {
  name: string;
  blurb: string;
  /** "1 premio absurdo", "6 premios absurdos": the count is part of the text so every language can place it. */
  count: (n: number) => string;
}

export interface CatalogText {
  gifts: Record<string, GiftText>;
  categories: Record<CategoryId, CategoryText>;
  styles: Record<PostalStyle, { name: string; blurb: string }>;
  themes: Record<TreeTheme, { name: string; short: string; blurb: string }>;
}

/** [id, name, description, suggestions, art label?]: a compact row per gift for the translation files. */
export type GiftRow = [id: string, n: string, d: string, s: [string, string, string], l?: string];

export const giftRows = (rows: GiftRow[]): Record<string, GiftText> =>
  Object.fromEntries(rows.map(([id, n, d, s, l]) => [id, l ? { n, d, s, l } : { n, d, s }]));
