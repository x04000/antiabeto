// POST /functions/v1/public-tree
// Public, read-only data. Never returns postcards, senders or gift contents.
//   { slug }                      -> tree summary + gift counter
//   { action: "popular" }         -> global aggregate popularity of catalog items
//   { action: "check-slug", slug} -> { available }
import { GIFTS_BY_ID } from "../_shared/catalog.ts";
import { slugError } from "../_shared/validation.ts";
import { clientFingerprint, db, HttpError, rateLimit, serve, str, treeSummary } from "../_shared/http.ts";

serve(async (req, body) => {
  const fp = await clientFingerprint(req);
  await rateLimit(`public:${fp}`, 240, 600);

  const action = str(body, "action") || "tree";

  if (action === "popular") {
    const { data, error } = await db().rpc("popular_gifts", { p_limit: 8 });
    if (error) throw new Error(`popular_failed: ${error.message}`);
    return {
      popular: (data ?? [])
        .filter((r: { catalog_id: string }) => GIFTS_BY_ID[r.catalog_id])
        .map((r: { catalog_id: string; total: number }) => ({ catalog_id: r.catalog_id, total: Number(r.total) })),
    };
  }

  const slug = str(body, "slug").toLowerCase();

  if (action === "check-slug") {
    const err = slugError(slug);
    if (err) return { available: false, reason: err };
    const { count, error } = await db().from("trees").select("id", { count: "exact", head: true }).eq("slug", slug);
    if (error) throw new Error(`check_slug_failed: ${error.message}`);
    return { available: (count ?? 0) === 0, reason: (count ?? 0) === 0 ? null : "Esa dirección ya está pillada." };
  }

  if (!slug || slugError(slug)) throw new HttpError(404, "not_found", "Este AntiAbeto no existe.");
  const tree = await treeSummary(slug);
  if (!tree || tree.status !== "active") throw new HttpError(404, "not_found", "Este AntiAbeto no existe o lo han talado.");

  return {
    tree: {
      slug: tree.slug,
      name: tree.name,
      theme: tree.theme,
      reveal_at: tree.reveal_at,
      allow_anonymous: tree.allow_anonymous,
      gift_count: tree.gift_count,
      is_revealed: tree.is_revealed,
    },
    server_now: tree.server_now,
  };
});
