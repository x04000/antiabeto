/**
 * Postcard moderation. Shared by the frontend (instant feedback) and the
 * send-gift Edge Function (the actual gate). Rule based, no AI, no network.
 *
 * It blocks four families of content:
 *  - threats and incitement to self-harm
 *  - personal data (emails, phone numbers, ID numbers, IBAN, links)
 *  - discriminatory slurs
 *  - severe harassment
 *
 * Friendly roasting ("no tienes remedio") is the whole point of the product
 * and must keep passing. Lists favour precision over recall; owners can still
 * delete any postcard from their panel.
 */

export type ModerationReason = "amenaza" | "datos_personales" | "discriminacion" | "acoso";

export type ModerationResult =
  | { ok: true }
  | { ok: false; reason: ModerationReason; message: string };

const MESSAGES: Record<ModerationReason, string> = {
  amenaza: "La postal incluye algo que parece una amenaza. Aquí regalamos estupideces, no sustos.",
  datos_personales:
    "La postal incluye datos personales (teléfono, correo, documento, cuenta o enlace). Quítalos antes de enviarla.",
  discriminacion: "La postal incluye un insulto discriminatorio. Ríete de sus manías, no de quién es.",
  acoso: "La postal pasa de broma a ataque. Prueba con algo más gamberro y menos cruel.",
};

const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", $: "s" };

/** lowercase, no accents, leetspeak undone, repeated letters collapsed, words separated by single spaces. */
export function normalizeForModeration(text: string): string {
  return ` ${text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[01345@$7]/g, (c) => LEET[c] ?? c)
    .replace(/([a-z])\1{2,}/g, "$1")
    .replace(/[^a-zñ]+/g, " ")
    .trim()} `;
}

/** Letters only. Catches "m.a.t.a.r.t.e" or "s u i c i d a t e". Only used for long, unambiguous terms. */
function compact(normalized: string): string {
  return normalized.replace(/ /g, "");
}

const THREATS = [
  "te voy a matar", "te mato", "te matare", "voy a matarte", "te vamos a matar", "matarte",
  "ojala te mueras", "ojala te murieras", "muerete", "deberias morirte", "suicidate", "matate",
  "tirate por un puente", "te voy a pegar", "te voy a romper la cara", "te reviento", "te rajo",
  "pegarte un tiro", "te voy a buscar", "se donde vives", "te voy a violar", "violarte",
  "kill yourself", "kys", "te voy a hacer dano", "vas a acabar mal",
];
// Compact lists only hold terms that cannot appear across a normal word boundary
// ("se muere. Te quiero" must not match "muerete").
const THREATS_COMPACT = ["tevoyamatar", "suicidate", "tevoyaviolar", "killyourself", "sedondevives"];

const SLURS = [
  "maricon", "maricones", "marica", "bollera", "sudaca", "sudacas", "negrata", "panchito", "travelo",
  "mongolo", "mongola", "retrasado mental", "retrasada mental", "subnormal", "puto negro", "puta negra",
  "moro de mierda", "mora de mierda", "gitano de mierda", "gitana de mierda", "judio de mierda",
  "chino de mierda", "china de mierda", "gay de mierda", "lesbiana de mierda", "trans de mierda",
  "panchita", "machupichu", "sidoso", "sidosa",
];
const SLURS_COMPACT = ["negrata", "subnormal"];

const HARASSMENT = [
  "zorra", "guarra", "eres una puta", "puta de mierda", "hijo de puta", "hija de puta", "gorda de mierda",
  "gordo de mierda", "foca asquerosa", "nadie te quiere", "das asco", "das pena de verdad", "eres basura",
  "no vales para nada", "eres un fracaso como persona", "ojala te dejen", "te odio de verdad",
  "eres escoria", "asquerosa", "asqueroso",
];

const EMAIL_RE = /[a-z0-9._%+-]+\s*(@|\(at\)|\[at\])\s*[a-z0-9.-]+\.[a-z]{2,}/i;
const URL_RE = /(https?:\/\/|www\.|t\.me\/|wa\.me\/)/i;
/** Case sensitive on purpose: "aburrido.Es broma" (a missing space) must not count as a domain. */
const DOMAIN_RE = /\b[a-z0-9-]{2,}\.(com|es|net|org|io|me|ly|link|xyz|info|co)\b/;
const IBAN_RE = /\b[a-z]{2}\d{2}(?:[ -]?[a-z0-9]{4}){3,}/i;
const DNI_RE = /\b\d{8}\s?-?[a-z]\b/i;
const NIE_RE = /\b[xyz]\s?-?\d{7}\s?-?[a-z]\b/i;
/** 9 or more digits, possibly split by spaces, dots, dashes or parentheses, optionally with +prefix. */
const PHONE_RE = /(\+?\d[\s.\-()]*){9,}/;

function includesPhrase(normalized: string, phrases: string[]): boolean {
  return phrases.some((p) => normalized.includes(` ${p} `));
}

export function moderateText(raw: string): ModerationResult {
  const text = raw ?? "";
  if (EMAIL_RE.test(text) || URL_RE.test(text) || DOMAIN_RE.test(text) || IBAN_RE.test(text) || DNI_RE.test(text) || NIE_RE.test(text)) {
    return fail("datos_personales");
  }
  if (PHONE_RE.test(text)) return fail("datos_personales");

  const normalized = normalizeForModeration(text);
  const letters = compact(normalized);

  if (includesPhrase(normalized, THREATS) || THREATS_COMPACT.some((t) => letters.includes(t))) {
    return fail("amenaza");
  }
  if (includesPhrase(normalized, SLURS) || SLURS_COMPACT.some((t) => letters.includes(t))) {
    return fail("discriminacion");
  }
  if (includesPhrase(normalized, HARASSMENT)) return fail("acoso");
  return { ok: true };
}

function fail(reason: ModerationReason): ModerationResult {
  return { ok: false, reason, message: MESSAGES[reason] };
}
