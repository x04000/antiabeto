/**
 * Input limits and sanitizing shared by the frontend and the Edge Functions.
 * The backend always re-validates: the frontend copy only gives early feedback.
 */

export const LIMITS = {
  treeName: 40,
  senderName: 40,
  messageMin: 3,
  messageMax: 300,
  slugMin: 3,
  slugMax: 40,
  giftsPerTree: 500,
} as const;

/** Slugs that would collide with routes or invite impersonation. */
export const RESERVED_SLUGS = new Set([
  "admin", "crear", "catalogo", "a", "api", "privacidad", "condiciones", "regalar", "demo",
  "antiabeto", "soporte", "ayuda", "login", "panel",
]);

const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g;
const INVISIBLE_CHARS = /[\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF]/g;

/**
 * Normalizes user text: NFC, no control or bidi/zero-width characters,
 * at most two consecutive line breaks, trimmed. Output is plain text; the UI
 * never renders it as HTML, so no escaping is stored.
 */
export function sanitizeText(input: unknown, { multiline = false } = {}): string {
  if (typeof input !== "string") return "";
  let text = input.normalize("NFC").replace(/\r\n?/g, "\n");
  text = text.replace(CONTROL_CHARS, (ch) => (multiline && ch === "\n" ? ch : ""));
  text = text.replace(INVISIBLE_CHARS, "");
  if (multiline) {
    text = text.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n");
  } else {
    text = text.replace(/\s+/g, " ");
  }
  return text.trim();
}

const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;

export function isValidSlug(slug: string): boolean {
  return (
    slug.length >= LIMITS.slugMin &&
    slug.length <= LIMITS.slugMax &&
    SLUG_RE.test(slug) &&
    !slug.includes("--") &&
    !RESERVED_SLUGS.has(slug)
  );
}

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 28)
    .replace(/-+$/g, "");
}

export type SlugProblem = "short" | "long" | "reserved" | "format";

/** Language-neutral check: the frontend turns the code into text in the reader's language. */
export function slugProblem(slug: string): SlugProblem | null {
  if (slug.length < LIMITS.slugMin) return "short";
  if (slug.length > LIMITS.slugMax) return "long";
  if (RESERVED_SLUGS.has(slug)) return "reserved";
  if (!SLUG_RE.test(slug) || slug.includes("--")) return "format";
  return null;
}

const SLUG_MESSAGES: Record<SlugProblem, string> = {
  short: `Mínimo ${LIMITS.slugMin} caracteres.`,
  long: `Máximo ${LIMITS.slugMax} caracteres.`,
  reserved: "Esa dirección está reservada. Prueba otra.",
  format: "Solo minúsculas, números y guiones, sin guion al principio ni al final.",
};

/** Spanish message, used by the Edge Functions. */
export function slugError(slug: string): string | null {
  const p = slugProblem(slug);
  return p ? SLUG_MESSAGES[p] : null;
}
