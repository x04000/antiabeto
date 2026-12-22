/**
 * Decides which backend the app talks to.
 *  - "supabase": VITE_SUPABASE_URL and a public key are set. Always wins.
 *  - "demo": no Supabase config and either `npm run dev` or VITE_DEMO_MODE=true.
 *    Data lives in this browser's localStorage under its own namespace.
 *  - "misconfigured": a production build without Supabase and without an
 *    explicit demo opt-in. The app refuses to pretend it saved anything.
 */
export type AppMode = "supabase" | "demo" | "misconfigured";

const url = (import.meta.env.VITE_SUPABASE_URL ?? "").trim().replace(/\/+$/, "");
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "").trim();

/** Refuse obviously private keys, so a copy-paste mistake never ships a working admin key. */
function looksPrivate(k: string): boolean {
  if (k.startsWith("sb_secret_")) return true;
  const parts = k.split(".");
  if (parts.length === 3) {
    try {
      const payload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
      return payload?.role === "service_role";
    } catch {
      return false;
    }
  }
  return false;
}

export const privateKeyDetected = Boolean(key) && looksPrivate(key);

function resolveMode(): AppMode {
  if (url && key && !privateKeyDetected) return "supabase";
  if (privateKeyDetected) return "misconfigured";
  if (import.meta.env.DEV || import.meta.env.VITE_DEMO_MODE === "true") return "demo";
  return "misconfigured";
}

export const APP_MODE: AppMode = resolveMode();
export const SUPABASE_URL = url;
export const SUPABASE_PUBLIC_KEY = privateKeyDetected ? "" : key;

/** The creator's Ko-fi page (decided by the owner). Shown in the footer and on /cafe. */
export const KOFI_URL = "https://ko-fi.com/x04000";
