import { isOwnerKey } from "@shared/keys.ts";
import { ApiError, type Backend } from "@/lib/api";

/** Pulls "?k=" out of a pasted private link. */
export function tokenFromLink(input: string): string | null {
  const match = input.trim().match(/[?&]k=([^&#\s]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

/** Accepts a bare address or any AntiAbeto link (public or private) and returns the address. */
export function slugFromInput(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/#\/(?:a|admin)\/([^/?#\s]+)/);
  return (match ? decodeURIComponent(match[1]) : trimmed.replace(/^\/+|\/+$/g, "")).toLowerCase();
}

function looksLikeKey(text: string): boolean {
  return isOwnerKey(text) || /^[A-Za-z0-9_-]{40,}$/.test(text.trim());
}

/**
 * Turns what the owner typed (private link, key or password) into a credential the
 * backend accepts. Keys are checked as keys; anything else is a password login that
 * returns a session. Throws ApiError 401 when nothing opens the tree.
 */
export async function resolveCredential(api: Backend, slug: string, input: string): Promise<string> {
  const fromLink = tokenFromLink(input);
  if (fromLink) return fromLink;
  const value = input.trim();
  if (looksLikeKey(value)) {
    try {
      await api.dashboard(slug, value);
      return value;
    } catch (err) {
      if (!(err instanceof ApiError && err.status === 401)) throw err;
      // A long password can look like a key: try it as a password before giving up.
    }
  }
  const { session } = await api.login(slug, input);
  return session;
}
