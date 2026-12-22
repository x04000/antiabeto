/** Absolute URLs that work on GitHub Pages subpaths and custom domains (HashRouter). */
export function appBaseUrl(): string {
  return new URL(import.meta.env.BASE_URL, window.location.origin).toString();
}

/**
 * Hook for per-tree link previews (not active by default).
 * GitHub Pages serves one static index.html, so every shared link shows the general
 * Open Graph tags. If VITE_SHARE_PREVIEW_URL is set (e.g. "https://preview.example.com/a/"),
 * shared links point there instead: an external worker can answer crawlers with per-tree
 * meta tags and redirect people to the HashRouter URL. See README, "Previews por árbol".
 */
const SHARE_PREVIEW_URL = (import.meta.env.VITE_SHARE_PREVIEW_URL ?? "").trim();

/** The app URL of a tree. Always works; used for navigation and as the preview fallback. */
export function publicTreeUrl(slug: string): string {
  return `${appBaseUrl()}#/a/${encodeURIComponent(slug)}`;
}

/** The URL people share (WhatsApp, Web Share, copy). Same as publicTreeUrl unless the preview hook is configured. */
export function shareTreeUrl(slug: string): string {
  if (!SHARE_PREVIEW_URL) return publicTreeUrl(slug);
  return `${SHARE_PREVIEW_URL.replace(/\/?$/, "/")}${encodeURIComponent(slug)}`;
}

export function ownerUrl(slug: string, token: string): string {
  return `${appBaseUrl()}#/admin/${encodeURIComponent(slug)}?k=${encodeURIComponent(token)}`;
}

export function whatsappUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for browsers without async clipboard permissions.
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    area.remove();
    return ok;
  }
}

export const canWebShare = () => typeof navigator !== "undefined" && typeof navigator.share === "function";

/** Returns "shared", "cancelled" or "unsupported". */
export async function webShare(data: ShareData): Promise<"shared" | "cancelled" | "unsupported"> {
  if (!canWebShare()) return "unsupported";
  if (data.files && navigator.canShare && !navigator.canShare(data)) return "unsupported";
  try {
    await navigator.share(data);
    return "shared";
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") return "cancelled";
    return "unsupported";
  }
}

/** "Entrar a mi AntiAbeto": recover access with the address + key or password. */
export function loginUrl(): string {
  return `${appBaseUrl()}#/entrar`;
}
