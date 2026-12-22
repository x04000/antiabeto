// Deno-only helpers for the AntiAbeto Edge Functions.
import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { hashCredential, timingSafeEqual } from "./keys.ts";

const MAX_BODY_BYTES = 8 * 1024;

const allowedOrigins = (Deno.env.get("ALLOWED_ORIGINS") ?? "*")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

export class HttpError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

// Without RATE_LIMIT_PEPPER, use a random per-instance value instead of a constant from
// this public repo: IP hashes stay irreversible, rate limits just reset on cold starts.
const FALLBACK_PEPPER = crypto.randomUUID();
if (!Deno.env.get("RATE_LIMIT_PEPPER")) console.warn("RATE_LIMIT_PEPPER is not set: using a per-instance random pepper.");

export function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") ?? "";
  let allow = "*";
  if (!allowedOrigins.includes("*")) {
    allow = allowedOrigins.includes(origin) ? origin : (allowedOrigins[0] ?? "null");
  }
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function json(req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders(req),
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

type Body = Record<string, unknown>;

/**
 * Wraps a handler: CORS preflight, POST only, size-limited JSON body, and
 * uniform errors. Unexpected errors are logged without the request body, so
 * owner tokens never reach the logs.
 */
export function serve(handler: (req: Request, body: Body) => Promise<unknown>) {
  Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(req) });
    if (req.method !== "POST") return json(req, { error: { code: "method_not_allowed", message: "Usa POST." } }, 405);
    try {
      const raw = await req.text();
      if (raw.length > MAX_BODY_BYTES) throw new HttpError(413, "too_large", "Petición demasiado grande.");
      let body: Body;
      try {
        body = raw ? JSON.parse(raw) : {};
      } catch {
        throw new HttpError(400, "bad_json", "JSON no válido.");
      }
      if (typeof body !== "object" || body === null || Array.isArray(body)) {
        throw new HttpError(400, "bad_body", "Cuerpo de petición no válido.");
      }
      return json(req, await handler(req, body));
    } catch (err) {
      if (err instanceof HttpError) {
        return json(req, { error: { code: err.code, message: err.message } }, err.status);
      }
      console.error("unexpected_error", err instanceof Error ? err.message : String(err));
      return json(req, { error: { code: "internal", message: "Algo se ha roto. Inténtalo de nuevo en un momento." } }, 500);
    }
  });
}

let cachedClient: SupabaseClient | null = null;

/** Service-role client. The key only exists as a Supabase secret, never in the frontend. */
export function db(): SupabaseClient {
  if (cachedClient) return cachedClient;
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? Deno.env.get("SB_SECRET_KEY");
  if (!url || !key) throw new Error("Missing SUPABASE_URL or service key secret");
  cachedClient = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return cachedClient;
}

const encoder = new TextEncoder();

function toHex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export { generateOwnerKey, generateSessionToken, sha256Hex, timingSafeEqual } from "./keys.ts";

export function randomSuffix(length = 6): string {
  const alphabet = "abcdefghijkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return [...bytes].map((b) => alphabet[b % alphabet.length]).join("");
}

/** HMAC of the client IP. The raw IP is never stored. */
export async function clientFingerprint(req: Request): Promise<string> {
  const ip =
    req.headers.get("cf-connecting-ip") ??
    req.headers.get("x-real-ip") ??
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown";
  const pepper = Deno.env.get("RATE_LIMIT_PEPPER") || FALLBACK_PEPPER;
  const key = await crypto.subtle.importKey("raw", encoder.encode(pepper), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return toHex(await crypto.subtle.sign("HMAC", key, encoder.encode(ip))).slice(0, 32);
}

export async function rateLimit(bucket: string, max: number, windowSeconds: number): Promise<void> {
  const { data, error } = await db().rpc("rate_limit_hit", {
    p_bucket: bucket,
    p_max: max,
    p_window_seconds: windowSeconds,
  });
  if (error) throw new Error(`rate_limit_failed: ${error.message}`);
  if (data !== true) {
    throw new HttpError(429, "rate_limited", "Demasiadas estupideces seguidas. Respira y vuelve a intentarlo en unos minutos.");
  }
}

export function str(body: Record<string, unknown>, key: string): string {
  const v = body[key];
  return typeof v === "string" ? v : "";
}

export interface TreeRow {
  id: string;
  slug: string;
  owner_token_hash: string;
  name: string;
  theme: string;
  created_at: string;
  reveal_at: string;
  status: string;
  allow_anonymous: boolean;
  owner_password_hash: string | null;
}

export interface TreeSummary {
  slug: string;
  name: string;
  theme: string;
  reveal_at: string;
  allow_anonymous: boolean;
  status: string;
  gift_count: number;
  is_revealed: boolean;
  server_now: string;
}

export async function treeSummary(slug: string): Promise<TreeSummary | null> {
  const { data, error } = await db().rpc("public_tree_summary", { p_slug: slug });
  if (error) throw new Error(`summary_failed: ${error.message}`);
  const row = Array.isArray(data) ? data[0] : null;
  if (!row) return null;
  return { ...row, gift_count: Number(row.gift_count) } as TreeSummary;
}

export interface OwnerAccess {
  tree: TreeRow;
  /** How this request proved ownership. */
  via: "key" | "session";
  /** SHA-256 of the credential, to recognise "this" session when revoking others. */
  credentialHash: string;
}

const INVALID = () => new HttpError(401, "invalid_token", "Esta llave no abre este AntiAbeto.");

/**
 * Validates the owner credential for a slug: the owner key (or a legacy token)
 * or a session opened with the password. Every private operation calls this.
 * Failures are rate limited per client, on top of the 125-bit key space.
 */
export async function requireOwner(req: Request, slug: string, credential: string): Promise<OwnerAccess> {
  const fp = await clientFingerprint(req);
  if (!slug || !credential || credential.length < 20 || credential.length > 200) {
    await rateLimit(`owner-fail:${fp}`, 30, 600);
    throw INVALID();
  }
  const { data, error } = await db().from("trees").select("*").eq("slug", slug).maybeSingle();
  if (error) throw new Error(`owner_lookup_failed: ${error.message}`);
  const hash = await hashCredential(credential);
  const tree = data as TreeRow | null;
  if (tree && timingSafeEqual(hash, tree.owner_token_hash)) return { tree, via: "key", credentialHash: hash };

  if (tree) {
    const { data: session, error: sErr } = await db()
      .from("owner_sessions")
      .select("id, expires_at")
      .eq("tree_id", tree.id)
      .eq("token_hash", hash)
      .maybeSingle();
    if (sErr) throw new Error(`session_lookup_failed: ${sErr.message}`);
    if (session && Date.parse(session.expires_at) > Date.now()) {
      await db().from("owner_sessions").update({ last_used_at: new Date().toISOString() }).eq("id", session.id);
      return { tree, via: "session", credentialHash: hash };
    }
  }
  await rateLimit(`owner-fail:${fp}`, 30, 600);
  throw INVALID();
}
