// POST /functions/v1/send-gift
// Validates, moderates and stores a gift with its postcard. The gift data is
// copied from the server-side catalog, never trusted from the client.
import { GIFTS_BY_ID, POSTAL_STYLES, type PostalStyle } from "../_shared/catalog.ts";
import { moderateText } from "../_shared/moderation.ts";
import { LIMITS, sanitizeText } from "../_shared/validation.ts";
import { clientFingerprint, db, HttpError, rateLimit, serve, str, treeSummary } from "../_shared/http.ts";

const MIN_COMPOSE_MS = 2500;

serve(async (req, body) => {
  // Honeypot field and a minimum compose time stop the laziest bots.
  if (str(body, "website")) throw new HttpError(400, "rejected", "No se ha podido enviar el regalo.");
  const elapsed = Number(body.elapsed_ms);
  if (!Number.isFinite(elapsed) || elapsed < MIN_COMPOSE_MS) {
    throw new HttpError(429, "too_fast", "Has escrito la postal más rápido que un bot. Dale unos segundos más.");
  }

  const slug = str(body, "slug").toLowerCase();
  const tree = await treeSummary(slug);
  if (!tree || tree.status !== "active") throw new HttpError(404, "not_found", "Este AntiAbeto no existe.");

  const fp = await clientFingerprint(req);
  await rateLimit(`gift:${fp}`, 15, 600);
  await rateLimit(`gift:${fp}:${slug}`, 6, 600);

  if (tree.gift_count >= LIMITS.giftsPerTree) {
    throw new HttpError(409, "tree_full", "Este AntiAbeto ya no admite más regalos. Ni el árbol aguanta tanto.");
  }

  const gift = GIFTS_BY_ID[str(body, "catalog_id")];
  if (!gift) throw new HttpError(400, "bad_gift", "Ese regalo no está en el catálogo.");

  const style = str(body, "postal_style") as PostalStyle;
  if (!POSTAL_STYLES.includes(style)) throw new HttpError(400, "bad_style", "Estilo de postal no válido.");

  const message = sanitizeText(body.message, { multiline: true });
  if (message.length < LIMITS.messageMin) throw new HttpError(400, "message_short", "La postal necesita al menos unas palabras.");
  if (message.length > LIMITS.messageMax) throw new HttpError(400, "message_long", `La postal admite ${LIMITS.messageMax} caracteres como máximo.`);
  const msgCheck = moderateText(message);
  if (!msgCheck.ok) throw new HttpError(422, `moderated_${msgCheck.reason}`, msgCheck.message);

  const anonymous = body.anonymous === true;
  if (anonymous && !tree.allow_anonymous) {
    throw new HttpError(400, "anonymous_disabled", "En este AntiAbeto hay que firmar. Nada de esconderse.");
  }
  let senderName: string | null = null;
  if (!anonymous) {
    senderName = sanitizeText(body.sender_name);
    if (!senderName) throw new HttpError(400, "sender_required", "Firma la postal para que sepa a quién echarle la culpa.");
    if (senderName.length > LIMITS.senderName) throw new HttpError(400, "sender_long", `La firma admite ${LIMITS.senderName} caracteres como máximo.`);
    const senderCheck = moderateText(senderName);
    if (!senderCheck.ok) throw new HttpError(422, `moderated_${senderCheck.reason}`, senderCheck.message);
  }

  const { data: treeRow, error: treeErr } = await db().from("trees").select("id").eq("slug", slug).single();
  if (treeErr || !treeRow) throw new Error(`tree_lookup_failed: ${treeErr?.message}`);

  // Duplicate protection: the same postcard twice in 24h on the same tree.
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const { count: dupes, error: dupErr } = await db()
    .from("gifts")
    .select("id", { count: "exact", head: true })
    .eq("tree_id", treeRow.id)
    .eq("postal_message", message)
    .gte("created_at", since);
  if (dupErr) throw new Error(`dup_check_failed: ${dupErr.message}`);
  if ((dupes ?? 0) > 0) throw new HttpError(409, "duplicate", "Esa misma postal ya está en el árbol. Sé original, aunque sea un poco.");

  const { data, error } = await db()
    .from("gifts")
    .insert({
      tree_id: treeRow.id,
      catalog_id: gift.id,
      category: gift.category,
      gift_name: gift.name,
      gift_description: gift.description,
      postal_message: message,
      postal_style: style,
      sender_name: senderName,
      is_anonymous: anonymous,
      moderation_status: "approved",
    })
    .select("id")
    .single();
  if (error) throw new Error(`insert_gift_failed: ${error.message}`);

  return { ok: true, id: data.id };
});
