import { SUPABASE_PUBLIC_KEY, SUPABASE_URL } from "../config";
import { ApiError, type Backend } from "./types";

/**
 * Production backend: Supabase Edge Functions over HTTPS.
 * Only the public key travels with requests. The owner token goes in the POST
 * body (never in a URL), so it does not end up in access logs.
 */
async function call<T>(fn: string, body: Record<string, unknown>): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${SUPABASE_URL}/functions/v1/${fn}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_PUBLIC_KEY,
        Authorization: `Bearer ${SUPABASE_PUBLIC_KEY}`,
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "network", "No hay conexión con el Polo Norte. Revisa tu internet y vuelve a intentarlo.");
  }
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    /* non-JSON error page */
  }
  if (!res.ok) {
    const err = (data as { error?: { code?: string; message?: string } } | null)?.error;
    throw new ApiError(
      res.status,
      err?.code ?? "http_" + res.status,
      err?.message ?? (res.status === 404 ? "No encontrado." : "El servidor no ha respondido bien. Inténtalo de nuevo."),
    );
  }
  return data as T;
}

export const supabaseBackend: Backend = {
  mode: "supabase",
  createTree: (input) => call("create-tree", { ...input }),
  getTree: (slug) => call("public-tree", { slug }),
  checkSlug: (slug) => call("public-tree", { action: "check-slug", slug }),
  popular: async () => (await call<{ popular: { catalog_id: string; total: number }[] }>("public-tree", { action: "popular" })).popular,
  sendGift: (input) => call("send-gift", { ...input }),
  dashboard: (slug, token) => call("owner", { slug, token, action: "dashboard" }),
  updateTree: (slug, token, patch) => call("owner", { slug, token, action: "update", ...patch }),
  deleteGift: (slug, token, giftId) => call("owner", { slug, token, action: "delete-gift", gift_id: giftId }),
  deleteTree: (slug, token, confirm) => call("owner", { slug, token, action: "delete-tree", confirm }),
  login: (slug, password) => call("owner", { slug, password, action: "login" }),
  setPassword: (slug, token, password) => call("owner", { slug, token, action: "set-password", password }),
  rotateKey: (slug, token) => call("owner", { slug, token, action: "rotate-key" }),
  logout: (slug, token) => call("owner", { slug, token, action: "logout" }),
};
