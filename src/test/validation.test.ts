import { describe, expect, it } from "vitest";
import { isValidSlug, sanitizeText, slugify } from "@shared/validation.ts";
import { diagnosis, categoryLines, giftCountText } from "@/lib/stats";

describe("validation", () => {
  it("slugify produces valid slugs", () => {
    expect(slugify("Andrea Ñúñez!!")).toBe("andrea-nunez");
    expect(isValidSlug("andrea-xyz123")).toBe(true);
    expect(isValidSlug("-andrea")).toBe(false);
    expect(isValidSlug("an")).toBe(false);
    expect(isValidSlug("admin")).toBe(false);
    expect(isValidSlug("andrea--x")).toBe(false);
    expect(isValidSlug("Andrea")).toBe(false);
  });

  it("sanitizeText strips control and invisible characters", () => {
    expect(sanitizeText("  hola\u200B  mundo\u0007 ")).toBe("hola mundo");
    expect(sanitizeText("a\n\n\n\nb", { multiline: true })).toBe("a\n\nb");
    expect(sanitizeText("<script>alert(1)</script>")).toBe("<script>alert(1)</script>");
    expect(sanitizeText(42)).toBe("");
  });
});

describe("stats", () => {
  it("builds category lines with correct plurals", () => {
    expect(categoryLines({ premios: 6, objetos: 1 }).map((l) => l.label)).toEqual(["6 premios absurdos", "1 objeto inútil"]);
  });
  it("diagnosis follows the real distribution", () => {
    expect(diagnosis({ premios: 6, objetos: 4, kits: 2, predicciones: 2 }, 14, 2026).title).toBe("NO TIENES REMEDIO");
    expect(diagnosis({ predicciones: 3, objetos: 1 }, 4, 2026).title).toBe("2027 NO PROMETE NADA");
  });
  it("counter text", () => {
    expect(giftCountText("Andrea", 14)).toBe("Andrea ya tiene 14 regalos esperando. Esperemos que alguno sirva para algo.");
  });
});
