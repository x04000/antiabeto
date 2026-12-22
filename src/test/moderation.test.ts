import { describe, expect, it } from "vitest";
import { moderateText } from "@shared/moderation.ts";

const reason = (t: string) => {
  const r = moderateText(t);
  return r.ok ? "ok" : r.reason;
};

describe("moderateText", () => {
  it("lets friendly roasting through", () => {
    for (const t of [
      "Andrea, no tienes remedio y lo sabes.",
      "Eres un desastre adorable. Feliz Navidad.",
      "Se muere. Te quiero igual.",
      "Nos vemos el 25.12.2026 a las 21:00, llega puntual por una vez.",
      "Eres la leyenda viva del drama, literalmente.",
    ]) {
      expect(reason(t), t).toBe("ok");
    }
  });

  it("blocks threats, also obfuscated", () => {
    expect(reason("te voy a matar")).toBe("amenaza");
    expect(reason("Te MATO como llegues tarde")).toBe("amenaza");
    expect(reason("s u i c i d a t e")).toBe("amenaza");
    expect(reason("ojalá te mueras")).toBe("amenaza");
    expect(reason("sé dónde vives")).toBe("amenaza");
  });

  it("blocks personal data", () => {
    expect(reason("escríbeme a andrea@example.com")).toBe("datos_personales");
    expect(reason("llámame al 612 345 678")).toBe("datos_personales");
    expect(reason("mi DNI es 12345678Z")).toBe("datos_personales");
    expect(reason("IBAN ES91 2100 0418 4502 0005 1332")).toBe("datos_personales");
    expect(reason("mira https://ejemplo.com")).toBe("datos_personales");
    expect(reason("entra en ejemplo.es ya")).toBe("datos_personales");
  });

  it("blocks discriminatory slurs and severe harassment", () => {
    expect(reason("eres un sudaca")).toBe("discriminacion");
    expect(reason("subn0rmal")).toBe("discriminacion");
    expect(reason("nadie te quiere")).toBe("acoso");
    expect(reason("eres una zorra")).toBe("acoso");
  });
});
