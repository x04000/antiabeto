// POST /functions/v1/create-tree
// Creates an AntiAbeto. Returns the readable owner key exactly once; only its
// SHA-256 hash is stored.
import { THEMES, type TreeTheme } from "../_shared/catalog.ts";
import { moderateText } from "../_shared/moderation.ts";
import { isValidSlug, LIMITS, sanitizeText, slugError, slugify } from "../_shared/validation.ts";
import { generateOwnerKey, hashCredential } from "../_shared/keys.ts";
import { clientFingerprint, db, HttpError, randomSuffix, rateLimit, serve, str } from "../_shared/http.ts";

const MAX_REVEAL_DAYS = 400;

serve(async (req, body) => {
  if (str(body, "website")) throw new HttpError(400, "rejected", "No se ha podido crear el AntiAbeto.");

  const fp = await clientFingerprint(req);
  await rateLimit(`create:${fp}`, 6, 3600);

  const name = sanitizeText(body.name);
  if (!name) throw new HttpError(400, "name_required", "Falta el nombre de la persona afortunada.");
  if (name.length > LIMITS.treeName) throw new HttpError(400, "name_too_long", `El nombre admite ${LIMITS.treeName} caracteres como máximo.`);
  const nameCheck = moderateText(name);
  if (!nameCheck.ok) throw new HttpError(400, "name_moderated", nameCheck.message);

  const theme = str(body, "theme") as TreeTheme;
  if (!THEMES.includes(theme)) throw new HttpError(400, "bad_theme", "Tema no válido.");

  const revealRaw = Date.parse(str(body, "reveal_at"));
  if (Number.isNaN(revealRaw)) throw new HttpError(400, "bad_reveal", "Fecha de apertura no válida.");
  const now = Date.now();
  if (revealRaw > now + MAX_REVEAL_DAYS * 86_400_000) {
    throw new HttpError(400, "reveal_too_far", "La fecha de apertura está demasiado lejos. Ni la paciencia de un santo.");
  }
  const revealAt = new Date(Math.max(revealRaw, now)).toISOString();
  const allowAnonymous = body.allow_anonymous === true;

  const requestedSlug = sanitizeText(body.slug).toLowerCase();
  if (requestedSlug) {
    const err = slugError(requestedSlug);
    if (err) throw new HttpError(400, "bad_slug", err);
  }

  const token = generateOwnerKey();
  const ownerTokenHash = await hashCredential(token);
  const base = slugify(name) || "antiabeto";

  for (let attempt = 0; attempt < 6; attempt++) {
    const slug = requestedSlug || `${base}-${randomSuffix()}`;
    if (!isValidSlug(slug)) throw new HttpError(400, "bad_slug", "Dirección no válida.");
    const { error } = await db().from("trees").insert({
      slug,
      owner_token_hash: ownerTokenHash,
      name,
      theme,
      reveal_at: revealAt,
      allow_anonymous: allowAnonymous,
    });
    if (!error) return { slug, token, reveal_at: revealAt };
    if (error.code === "23505") {
      if (requestedSlug) throw new HttpError(409, "slug_taken", "Esa dirección ya la tiene otra persona. Prueba con otra.");
      continue;
    }
    throw new Error(`insert_tree_failed: ${error.message}`);
  }
  throw new HttpError(503, "slug_exhausted", "No hemos encontrado una dirección libre. Inténtalo otra vez.");
});
