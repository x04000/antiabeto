import { describe, expect, it } from "vitest";
import { CATEGORIES, GIFTS, fillSuggestion } from "@shared/catalog.ts";
import { moderateText } from "@shared/moderation.ts";
import { LIMITS } from "@shared/validation.ts";
import { GLYPHS } from "@/components/art/Glyphs";

describe("catalog", () => {
  it("has at least 50 gifts with unique ids", () => {
    expect(GIFTS.length).toBeGreaterThanOrEqual(50);
    expect(new Set(GIFTS.map((g) => g.id)).size).toBe(GIFTS.length);
  });

  it("covers every category with at least 8 gifts", () => {
    for (const c of CATEGORIES) {
      expect(GIFTS.filter((g) => g.category === c.id).length, c.id).toBeGreaterThanOrEqual(8);
    }
  });

  it("every gift has name, description, art and at least two suggestions that fit a postcard", () => {
    const longName = "x".repeat(LIMITS.treeName);
    for (const g of GIFTS) {
      expect(g.name.length, g.id).toBeGreaterThan(3);
      expect(g.description.length, g.id).toBeGreaterThan(10);
      expect(g.suggestions.length, g.id).toBeGreaterThanOrEqual(2);
      for (const s of g.suggestions) {
        expect(fillSuggestion(s, longName).length, `${g.id}: ${s}`).toBeLessThanOrEqual(LIMITS.messageMax);
      }
      if (g.art.glyph) expect(GLYPHS[g.art.glyph], `${g.id} glyph ${g.art.glyph}`).toBeTypeOf("function");
    }
  });

  it("every suggestion passes moderation (the filter must not block the product's own jokes)", () => {
    for (const g of GIFTS) {
      for (const s of g.suggestions) {
        const res = moderateText(fillSuggestion(s, "Andrea"));
        expect(res.ok, `${g.id}: ${s}`).toBe(true);
      }
    }
  });

  it("contains no em dashes", () => {
    const text = JSON.stringify(GIFTS) + JSON.stringify(CATEGORIES);
    expect(text.includes("\u2014")).toBe(false);
  });
});
