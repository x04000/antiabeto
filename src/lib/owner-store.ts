/**
 * Remembers owner tokens on this device so the private panel survives a reload
 * after the token is removed from the address bar. Namespaced by mode so demo
 * tokens never mix with production ones.
 */
import { APP_MODE } from "./config";

const PREFIX = `antiabeto:${APP_MODE}:owner:`;

export function rememberOwner(slug: string, token: string) {
  try {
    localStorage.setItem(PREFIX + slug, token);
  } catch {
    /* private mode: the link still works */
  }
}

export function recallOwner(slug: string): string | null {
  try {
    return localStorage.getItem(PREFIX + slug);
  } catch {
    return null;
  }
}

export function forgetOwner(slug: string) {
  try {
    localStorage.removeItem(PREFIX + slug);
  } catch {
    /* ignore */
  }
}

const OPENED_PREFIX = `antiabeto:${APP_MODE}:opened:`;

/** Which gifts the owner already unwrapped (purely cosmetic, per device). */
export function loadOpened(slug: string): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(OPENED_PREFIX + slug) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
}

export function saveOpened(slug: string, ids: Set<string>) {
  try {
    localStorage.setItem(OPENED_PREFIX + slug, JSON.stringify([...ids]));
  } catch {
    /* ignore */
  }
}
