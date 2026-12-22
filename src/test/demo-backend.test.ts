import { beforeEach, describe, expect, it } from "vitest";
import { demoBackend as api, DEMO_SLUG, DEMO_TOKEN, __resetDemoCache } from "@/lib/api/demo";
import { ApiError } from "@/lib/api/types";

const future = () => new Date(Date.now() + 7 * 86_400_000).toISOString();

async function expectCode(p: Promise<unknown>, code: string) {
  await expect(p).rejects.toSatisfy((e: unknown) => e instanceof ApiError && e.code === code);
}

beforeEach(() => {
  localStorage.clear();
  __resetDemoCache();
});

describe("demo backend", () => {
  it("seeds Andrea's tree with 14 closed gifts", async () => {
    const { tree } = await api.getTree(DEMO_SLUG);
    expect(tree.name).toBe("Andrea");
    expect(tree.gift_count).toBe(14);
    const dash = await api.dashboard(DEMO_SLUG, DEMO_TOKEN);
    expect(dash.stats.total).toBe(14);
    expect(dash.stats.by_category.premios).toBe(6);
    expect(dash.stats.by_category.objetos).toBe(4);
  });

  it("full flow: create, gift, hidden before reveal, open, delete", async () => {
    const created = await api.createTree({ name: "Andrea", theme: "dorado", reveal_at: future(), allow_anonymous: false });
    expect(created.token).toMatch(/^[0-9A-HJKMNP-TV-Z]{5}(-[0-9A-HJKMNP-TV-Z]{5}){4}$/);
    expect(created.slug).toMatch(/^andrea-[a-z0-9]{6}$/);

    // Stored hash never equals the token
    const raw = localStorage.getItem("antiabeto:demo:v1")!;
    expect(raw.includes(created.token)).toBe(false);

    await api.sendGift({ slug: created.slug, catalog_id: "neurona-de-repuesto", message: "Querida Andrea: úsala bien.", sender_name: "Andrea", anonymous: false, postal_style: "clasica", elapsed_ms: 5000 });

    // Anonymous is off by default
    await expectCode(api.sendGift({ slug: created.slug, catalog_id: "calcetin-sin-pareja", message: "Sin firma.", sender_name: "", anonymous: true, postal_style: "vintage", elapsed_ms: 5000 }), "anonymous_disabled");
    // Moderation
    await expectCode(api.sendGift({ slug: created.slug, catalog_id: "calcetin-sin-pareja", message: "llámame al 612345678", sender_name: "Andrea", anonymous: false, postal_style: "vintage", elapsed_ms: 5000 }), "moderated_datos_personales");
    // Bot speed
    await expectCode(api.sendGift({ slug: created.slug, catalog_id: "calcetin-sin-pareja", message: "Muy rápido.", sender_name: "Andrea", anonymous: false, postal_style: "vintage", elapsed_ms: 100 }), "too_fast");
    // Unknown gift
    await expectCode(api.sendGift({ slug: created.slug, catalog_id: "no-existe", message: "Hola hola.", sender_name: "Andrea", anonymous: false, postal_style: "vintage", elapsed_ms: 5000 }), "bad_gift");

    // Wrong token
    await expectCode(api.dashboard(created.slug, "x".repeat(43)), "invalid_token");

    // Before reveal: counts only
    let dash = await api.dashboard(created.slug, created.token);
    expect(dash.is_revealed).toBe(false);
    expect(dash.gifts).toBeNull();
    expect(dash.stats.total).toBe(1);
    expect(dash.stats.top_gift).toBeNull();
    await expectCode(api.deleteGift(created.slug, created.token, "00000000-0000-0000-0000-000000000000"), "not_revealed");

    // Open now
    dash = await api.updateTree(created.slug, created.token, { reveal_at: new Date().toISOString() });
    expect(dash.is_revealed).toBe(true);
    expect(dash.gifts?.[0].sender_name).toBe("Andrea");
    expect(dash.gifts?.[0].gift_name).toBe("Una neurona de repuesto");

    dash = await api.deleteGift(created.slug, created.token, dash.gifts![0].id);
    expect(dash.stats.total).toBe(0);

    await expectCode(api.deleteTree(created.slug, created.token, "otra-cosa"), "confirm_mismatch");
    await api.deleteTree(created.slug, created.token, created.slug);
    await expectCode(api.getTree(created.slug), "not_found");
  });

  it("rejects taken and reserved slugs", async () => {
    await expectCode(api.createTree({ name: "Andrea", slug: DEMO_SLUG, theme: "clasico", reveal_at: future(), allow_anonymous: false }), "slug_taken");
    await expectCode(api.createTree({ name: "Andrea", slug: "admin", theme: "clasico", reveal_at: future(), allow_anonymous: false }), "bad_slug");
    expect((await api.checkSlug("andrea-libre")).available).toBe(true);
  });
});
