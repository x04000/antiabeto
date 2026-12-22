import { CATEGORIES, type CategoryId } from "@shared/catalog.ts";
import { getMessages, type Messages } from "@/i18n";

export interface CategoryLine {
  id: CategoryId;
  count: number;
  label: string;
}

/** "6 premios absurdos", sorted by count, empty categories removed. */
export function categoryLines(byCategory: Record<string, number>, m: Messages = getMessages()): CategoryLine[] {
  return CATEGORIES.map((c) => ({ id: c.id, count: byCategory[c.id] ?? 0 }))
    .filter((l) => l.count > 0)
    .sort((a, b) => b.count - a.count)
    .map((l) => ({ ...l, label: m.catalog.categories[l.id].count(l.count) }));
}

export function giftCountText(name: string, count: number, m: Messages = getMessages()): string {
  return m.stats.giftCount(name, count);
}

/**
 * Humorous diagnosis, chosen from the real distribution of gifts so the same
 * collection always gets the same verdict.
 */
export function diagnosis(byCategory: Record<string, number>, total: number, year: number, m: Messages = getMessages()): { title: string; line: string } {
  const d = m.stats.diagnosis;
  if (total === 0) return d.empty;
  const top = categoryLines(byCategory, m)[0]?.id;
  const share = top ? (byCategory[top] ?? 0) / total : 0;
  switch (top) {
    case "premios":
      return share >= 0.4 ? d.awardsMany : d.awards;
    case "predicciones":
      return d.predictions(year + 1);
    case "kits":
      return d.kits;
    case "poderes":
      return d.powers;
    case "titulos":
    case "experiencias":
      return d.official;
    default:
      return d.other;
  }
}
