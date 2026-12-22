// Owner credentials, shared by the Edge Functions (Deno) and the demo backend (browser).
// Only Web Crypto is used, so the same file runs in both.
//
// Three kinds of credential reach the server:
//  - Owner key: 25 Crockford base32 characters (125 random bits), shown as
//    XXXXX-XXXXX-XXXXX-XXXXX-XXXXX. Readable, copyable, printable on the key card.
//    Case, spaces, dashes and look-alike letters (O/0, I/L/1) do not matter.
//  - Session: 32 random bytes, base64url. Issued after a password login.
//  - Legacy key: base64url token from trees created before readable keys.
// Only SHA-256 hashes of keys and sessions are stored. Passwords use PBKDF2.

const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const KEY_CHARS = 25;

export const PASSWORD_LIMITS = { min: 10, max: 128 } as const;
export const PBKDF2_ITERATIONS = 600_000;

const encoder = new TextEncoder();

function toHex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function toB64(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

function fromB64(text: string): Uint8Array<ArrayBuffer> {
  const bin = atob(text);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

export async function sha256Hex(text: string): Promise<string> {
  return toHex(await crypto.subtle.digest("SHA-256", encoder.encode(text)));
}

export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** New owner key, e.g. "7K4FQ-M2X9P-AB3CD-EF5GH-JK6MN". Unbiased: 32 divides 256. */
export function generateOwnerKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(KEY_CHARS));
  const chars = [...bytes].map((b) => CROCKFORD[b % 32]).join("");
  return chars.match(/.{5}/g)!.join("-");
}

/** Session token issued after a password login. */
export function generateSessionToken(): string {
  return toB64(crypto.getRandomValues(new Uint8Array(32))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/**
 * The exact string that gets hashed. Typed owner keys are forgiving (case,
 * separators, O/I/L look-alikes); anything else is used as is.
 */
export function canonicalCredential(input: string): string {
  const raw = input.trim();
  const compact = raw.replace(/[\s-]/g, "").toUpperCase().replace(/O/g, "0").replace(/[IL]/g, "1");
  if (compact.length === KEY_CHARS && [...compact].every((c) => CROCKFORD.includes(c))) return compact;
  return raw;
}

/** True when the text looks like a readable owner key (used by the UI to label inputs). */
export function isOwnerKey(input: string): boolean {
  return canonicalCredential(input).length === KEY_CHARS && /^[0-9A-Z]+$/.test(canonicalCredential(input));
}

export async function hashCredential(input: string): Promise<string> {
  return sha256Hex(canonicalCredential(input));
}

export type PasswordProblem = "short" | "long" | "obvious" | "guessable";

/** Language-neutral check: the frontend turns the code into text in the reader's language. */
export function passwordProblem(password: string, context: { slug: string; name: string }): PasswordProblem | null {
  if (password.length < PASSWORD_LIMITS.min) return "short";
  if (password.length > PASSWORD_LIMITS.max) return "long";
  const lower = password.toLocaleLowerCase("es");
  if (lower === context.slug || lower === context.name.toLocaleLowerCase("es")) return "obvious";
  if (/^(.)\1+$/.test(password) || /^(0123456789|1234567890|contraseña|contrasena|password)/i.test(password)) return "guessable";
  return null;
}

const PASSWORD_MESSAGES: Record<PasswordProblem, string> = {
  short: `La contraseña necesita al menos ${PASSWORD_LIMITS.min} caracteres.`,
  long: `La contraseña admite ${PASSWORD_LIMITS.max} caracteres como máximo.`,
  obvious: "La contraseña no puede ser el nombre ni la dirección del árbol. Eso lo sabe todo el mundo.",
  guessable: "Esa contraseña se adivina antes de abrir el primer regalo. Prueba con otra.",
};

/** Spanish message, used by the Edge Functions. */
export function passwordError(password: string, context: { slug: string; name: string }): string | null {
  const p = passwordProblem(password, context);
  return p ? PASSWORD_MESSAGES[p] : null;
}

async function pbkdf2(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password.normalize("NFC")), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
  return new Uint8Array(bits);
}

/** "pbkdf2_sha256$<iterations>$<salt b64>$<hash b64>" */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(password, salt, PBKDF2_ITERATIONS);
  return `pbkdf2_sha256$${PBKDF2_ITERATIONS}$${toB64(salt)}$${toB64(hash)}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, iter, salt, hash] = stored.split("$");
  if (scheme !== "pbkdf2_sha256" || !iter || !salt || !hash) return false;
  const candidate = await pbkdf2(password, fromB64(salt), Number(iter));
  return timingSafeEqual(toB64(candidate), hash);
}
