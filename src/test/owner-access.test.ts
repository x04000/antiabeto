import { beforeEach, describe, expect, it } from "vitest";
import { canonicalCredential, generateOwnerKey, hashCredential, hashPassword, isOwnerKey, passwordError, verifyPassword } from "@shared/keys.ts";
import { demoBackend as api, DEMO_SLUG, DEMO_TOKEN, __resetDemoCache } from "@/lib/api/demo";
import { ApiError } from "@/lib/api/types";
import { resolveCredential, slugFromInput, tokenFromLink } from "@/lib/owner-access";

async function expectCode(p: Promise<unknown>, code: string) {
  await expect(p).rejects.toSatisfy((e: unknown) => e instanceof ApiError && e.code === code);
}

beforeEach(() => {
  localStorage.clear();
  __resetDemoCache();
});

describe("owner keys", () => {
  it("are 25 Crockford chars in 5 groups, all different", () => {
    const keys = new Set(Array.from({ length: 200 }, generateOwnerKey));
    expect(keys.size).toBe(200);
    for (const k of keys) {
      expect(k).toMatch(/^[0-9A-HJKMNP-TV-Z]{5}(-[0-9A-HJKMNP-TV-Z]{5}){4}$/);
      expect(isOwnerKey(k)).toBe(true);
    }
  });

  it("forgive case, spaces, dashes and look-alike letters, but nothing else", async () => {
    const key = "7K4FQ-M2X9P-AB3CD-EF5GH-JK6MN";
    const typed = " 7k4fq m2x9p ab3cd ef5gh jk6mn ";
    expect(await hashCredential(typed)).toBe(await hashCredential(key));
    expect(canonicalCredential("1O0IL")).toBe("1O0IL"); // too short: not a key, kept raw
    expect(await hashCredential("7K4FQ-M2X9P-AB3CD-EF5GH-JK6MM")).not.toBe(await hashCredential(key));
    // legacy tokens are hashed exactly as before
    expect(canonicalCredential(DEMO_TOKEN)).toBe(DEMO_TOKEN);
  });

  it("passwords use salted PBKDF2 and reject the obvious", async () => {
    const a = await hashPassword("turrón de chocolate");
    const b = await hashPassword("turrón de chocolate");
    expect(a).not.toBe(b);
    expect(a).toMatch(/^pbkdf2_sha256\$600000\$/);
    expect(a.includes("turrón")).toBe(false);
    expect(await verifyPassword("turrón de chocolate", a)).toBe(true);
    expect(await verifyPassword("turron de chocolate", a)).toBe(false);
    expect(passwordError("corta", { slug: "andrea-x", name: "Andrea" })).toMatch(/al menos/);
    expect(passwordError("andrea-xyz123", { slug: "andrea-xyz123", name: "Andrea" })).toMatch(/nombre ni la dirección/);
    expect(passwordError("aaaaaaaaaaaa", { slug: "andrea-x", name: "Andrea" })).toMatch(/adivina/);
    expect(passwordError("turrón de chocolate", { slug: "andrea-x", name: "Andrea" })).toBeNull();
  });
});

describe("access helpers", () => {
  it("read addresses and private links", () => {
    expect(slugFromInput("https://x.github.io/antiabeto/#/a/andrea-abc123")).toBe("andrea-abc123");
    expect(slugFromInput("https://x.github.io/antiabeto/#/admin/andrea-abc123?k=X")).toBe("andrea-abc123");
    expect(slugFromInput("  Andrea-ABC123 ")).toBe("andrea-abc123");
    expect(tokenFromLink("https://x/#/admin/a?k=7K4FQ-M2X9P")).toBe("7K4FQ-M2X9P");
    expect(tokenFromLink("andrea-abc123")).toBeNull();
  });
});

describe("demo backend access", () => {
  it("key login, password login, sessions, rotation and logout", async () => {
    const created = await api.createTree({ name: "Andrea", theme: "michi", reveal_at: new Date(Date.now() + 86_400_000).toISOString(), allow_anonymous: false });
    const { slug, token: key } = created;

    // Readable key works typed in lowercase with spaces
    const typed = key.toLowerCase().replace(/-/g, " ");
    expect(await resolveCredential(api, slug, typed)).toBe(typed);
    const dash = await api.dashboard(slug, typed);
    expect(dash.tree.theme).toBe("michi");
    expect(dash.access).toEqual({ via: "key", has_password: false });

    // No password yet
    await expectCode(api.login(slug, "turrón de chocolate"), "bad_password");
    await expectCode(api.setPassword(slug, key, "corta"), "weak_password");
    const withPass = await api.setPassword(slug, key, "turrón de chocolate");
    expect(withPass.access.has_password).toBe(true);
    expect(localStorage.getItem("antiabeto:demo:v1")!.includes("turrón")).toBe(false);

    // Password login gives a session that opens the panel
    const session = await resolveCredential(api, slug, "turrón de chocolate");
    expect(session).not.toBe(key);
    expect((await api.dashboard(slug, session)).access.via).toBe("session");
    await expectCode(api.login(slug, "turron de chocolate"), "bad_password");
    await expectCode(api.login(DEMO_SLUG, "turrón de chocolate"), "bad_password");

    // A session cannot open another tree
    await expectCode(api.dashboard(DEMO_SLUG, session), "invalid_token");

    // Rotating from the session: old key dies, new key works, session survives
    const { key: newKey } = await api.rotateKey(slug, session);
    expect(newKey).not.toBe(key);
    await expectCode(api.dashboard(slug, key), "invalid_token");
    expect((await api.dashboard(slug, newKey)).access.via).toBe("key");
    expect((await api.dashboard(slug, session)).access.via).toBe("session");

    // Changing the password from the key closes password sessions
    const second = (await api.login(slug, "turrón de chocolate")).session;
    await api.setPassword(slug, newKey, "polvorones de limón");
    await expectCode(api.dashboard(slug, second), "invalid_token");
    await expectCode(api.dashboard(slug, session), "invalid_token");

    // Logout closes only that session
    const s3 = (await api.login(slug, "polvorones de limón")).session;
    await api.logout(slug, s3);
    await expectCode(api.dashboard(slug, s3), "invalid_token");

    // Removing the password
    expect((await api.setPassword(slug, newKey, null)).access.has_password).toBe(false);
    await expectCode(api.login(slug, "polvorones de limón"), "bad_password");
  }, 30_000);

  it("legacy demo token still opens Andrea's tree", async () => {
    expect((await api.dashboard(DEMO_SLUG, DEMO_TOKEN)).access.via).toBe("key");
  });
});
