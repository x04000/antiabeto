import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CATEGORIES, GIFTS, POSTAL_STYLES, THEMES, fillSuggestion } from "@shared/catalog.ts";
import { moderateText } from "@shared/moderation.ts";
import { LIMITS } from "@shared/validation.ts";
import es, { type Messages } from "@/i18n/es";
import { LOCALES, LOCALE_NAMES, INTL_TAG } from "@/i18n/locales";

const localeDir = join(__dirname, "..", "i18n", "locales");

async function loadLocale(locale: string): Promise<Messages> {
  return locale === "es" ? es : (await import(`../i18n/locales/${locale}.ts`)).default;
}

/** Every string a locale contains, functions called with sample arguments. */
function strings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (typeof value === "function") {
    const args = Array.from({ length: value.length }, (_, i) => (i === 1 ? 3 : "X"));
    try {
      strings(value(...args), out);
    } catch {
      /* a function that needs a specific argument shape is covered by its own test */
    }
  } else if (Array.isArray(value)) value.forEach((v) => strings(v, out));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => strings(v, out));
  return out;
}

describe("i18n", () => {
  it("has a name and an Intl tag for every language", () => {
    for (const l of LOCALES) {
      expect(LOCALE_NAMES[l], l).toBeTruthy();
      expect(INTL_TAG[l], l).toMatch(/^[a-z]{2}-[A-Z]{2}$/);
    }
  });

  it("ships a real translation file for every language, no stubs", () => {
    for (const l of LOCALES.filter((x) => x !== "es")) {
      const src = readFileSync(join(localeDir, `${l}.ts`), "utf8");
      expect(src, l).not.toMatch(/TEMP|export \{ default \} from/);
    }
    expect(readdirSync(localeDir).sort()).toEqual(LOCALES.filter((x) => x !== "es").map((l) => `${l}.ts`).sort());
  });

  for (const l of LOCALES) {
    describe(l, () => {
      it("translates every gift with three suggestions, naming the recipient where Spanish does", async () => {
        const m = await loadLocale(l);
        expect(Object.keys(m.catalog.gifts).sort()).toEqual(GIFTS.map((g) => g.id).sort());
        for (const g of GIFTS) {
          const t = m.catalog.gifts[g.id];
          expect(t.n.length, g.id).toBeGreaterThan(0);
          expect(t.d.length, g.id).toBeGreaterThan(0);
          expect(t.s, g.id).toHaveLength(3);
          t.s.forEach((s, i) => expect(s.includes("{nombre}"), `${l} ${g.id} #${i}`).toBe(es.catalog.gifts[g.id].s[i].includes("{nombre}")));
          expect(Boolean(t.l), `${l} ${g.id} label`).toBe(Boolean(es.catalog.gifts[g.id].l));
        }
      });

      it("only suggests postcards the server accepts", async () => {
        const m = await loadLocale(l);
        const longName = "x".repeat(LIMITS.treeName);
        for (const g of GIFTS) {
          for (const sug of m.catalog.gifts[g.id].s) {
            expect(moderateText(fillSuggestion(sug, "Andrea")).ok, `${l} ${g.id}: ${sug}`).toBe(true);
            expect(fillSuggestion(sug, longName).length, `${l} ${g.id}: ${sug}`).toBeLessThanOrEqual(LIMITS.messageMax);
          }
        }
      });

      it("covers every category, postcard style and tree theme", async () => {
        const m = await loadLocale(l);
        for (const c of CATEGORIES) {
          expect(m.catalog.categories[c.id].name, c.id).toBeTruthy();
          expect(m.catalog.categories[c.id].count(7), c.id).toMatch(/^7 /);
        }
        for (const s of POSTAL_STYLES) expect(m.catalog.styles[s].name, s).toBeTruthy();
        for (const t of THEMES) expect(m.catalog.themes[t].short, t).toBeTruthy();
      });

      it("never uses an em dash", async () => {
        const m = await loadLocale(l);
        const bad = strings(m).filter((s) => s.includes("\u2014"));
        expect(bad).toEqual([]);
      });

      it("translates every API error code that Spanish has", async () => {
        const m = await loadLocale(l);
        expect(Object.keys(m.errors.codes).sort()).toEqual(Object.keys(es.errors.codes).sort());
      });
    });
  }
});
