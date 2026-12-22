// POST /functions/v1/owner
// Every private operation of the tree owner. The owner token is checked on
// every call (requireOwner) and the reveal decision uses the database clock.
//
//   { slug, token, action: "dashboard" }
//   { slug, token, action: "update", reveal_at?, allow_anonymous? }
//   { slug, token, action: "delete-gift", gift_id }
//   { slug, token, action: "delete-tree", confirm: "<slug>" }
//   { slug, token, action: "set-password", password: string | null }
//   { slug, token, action: "rotate-key" }        -> { key, dashboard }
//   { slug, token, action: "logout" }            -> closes this session
//   { slug, password, action: "login" }          -> { session } (no token needed)
//
// "token" is the owner key or a session opened with the password.
// Before reveal_at, the response only contains counts per category and the
// number of senders. Gift contents, postcards and sender names stay hidden.
import { CATEGORIES, GIFTS_BY_ID } from "../_shared/catalog.ts";
import {
  clientFingerprint, db, HttpError, rateLimit, requireOwner, serve, str, treeSummary, type OwnerAccess, type TreeRow,
} from "../_shared/http.ts";
import {
  generateOwnerKey, generateSessionToken, hashCredential, hashPassword, passwordError, PASSWORD_LIMITS, verifyPassword,
} from "../_shared/keys.ts";

const MAX_SESSIONS_PER_TREE = 20;

const MAX_REVEAL_DAYS = 400;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface GiftRow {
  id: string;
  catalog_id: string;
  category: string;
  gift_name: string;
  gift_description: string;
  postal_message: string;
  postal_style: string;
  sender_name: string | null;
  is_anonymous: boolean;
  created_at: string;
}

async function dashboard(tree: TreeRow, via: OwnerAccess["via"]) {
  const summary = await treeSummary(tree.slug);
  if (!summary) throw new HttpError(404, "not_found", "Este AntiAbeto ya no existe.");
  const revealed = summary.is_revealed;

  const { data, error } = await db()
    .from("gifts")
    .select("id, catalog_id, category, gift_name, gift_description, postal_message, postal_style, sender_name, is_anonymous, created_at")
    .eq("tree_id", tree.id)
    .eq("moderation_status", "approved")
    .order("created_at", { ascending: true });
  if (error) throw new Error(`gifts_failed: ${error.message}`);
  const rows = (data ?? []) as GiftRow[];

  const byCategory = Object.fromEntries(CATEGORIES.map((c) => [c.id, 0])) as Record<string, number>;
  const byGift = new Map<string, number>();
  const namedSenders = new Set<string>();
  let anonymous = 0;
  for (const g of rows) {
    byCategory[g.category] = (byCategory[g.category] ?? 0) + 1;
    byGift.set(g.catalog_id, (byGift.get(g.catalog_id) ?? 0) + 1);
    if (g.is_anonymous || !g.sender_name) anonymous++;
    else namedSenders.add(g.sender_name.trim().toLocaleLowerCase("es"));
  }

  let topGift: { catalog_id: string; name: string; count: number } | null = null;
  if (revealed) {
    for (const [catalogId, count] of byGift) {
      if (!topGift || count > topGift.count) {
        const snapshot = rows.find((r) => r.catalog_id === catalogId);
        topGift = { catalog_id: catalogId, name: snapshot?.gift_name ?? GIFTS_BY_ID[catalogId]?.name ?? catalogId, count };
      }
    }
  }

  return {
    tree: {
      slug: tree.slug,
      name: tree.name,
      theme: tree.theme,
      created_at: tree.created_at,
      reveal_at: summary.reveal_at,
      allow_anonymous: summary.allow_anonymous,
      status: summary.status,
    },
    is_revealed: revealed,
    server_now: summary.server_now,
    access: { via, has_password: Boolean(tree.owner_password_hash) },
    stats: {
      total: rows.length,
      senders: namedSenders.size + anonymous,
      named_senders: namedSenders.size,
      anonymous,
      by_category: byCategory,
      top_gift: topGift,
    },
    gifts: revealed
      ? rows.map((g) => ({ ...g, sender_name: g.is_anonymous ? null : g.sender_name }))
      : null,
  };
}

/** Password login: no owner credential yet, so it is rate limited per client and per tree. */
async function login(req: Request, slug: string, password: string) {
  const fp = await clientFingerprint(req);
  const fail = () => new HttpError(401, "bad_password", "Contraseña incorrecta o este AntiAbeto no tiene contraseña. Prueba con tu llave.");
  if (!slug || !password || password.length > PASSWORD_LIMITS.max) {
    await rateLimit(`login-fail:${fp}`, 10, 900);
    throw fail();
  }
  const { data, error } = await db().from("trees").select("id, owner_password_hash").eq("slug", slug).maybeSingle();
  if (error) throw new Error(`login_lookup_failed: ${error.message}`);
  const ok = data?.owner_password_hash ? await verifyPassword(password, data.owner_password_hash) : false;
  if (!data || !ok) {
    await rateLimit(`login-fail:${fp}`, 10, 900);
    if (data) await rateLimit(`login-fail-tree:${data.id}`, 25, 3600);
    throw fail();
  }
  const session = generateSessionToken();
  const { error: insErr } = await db().from("owner_sessions").insert({ tree_id: data.id, token_hash: await hashCredential(session) });
  if (insErr) throw new Error(`session_insert_failed: ${insErr.message}`);
  // Keep only the most recent sessions.
  const { data: old } = await db()
    .from("owner_sessions")
    .select("id")
    .eq("tree_id", data.id)
    .order("created_at", { ascending: false })
    .range(MAX_SESSIONS_PER_TREE, MAX_SESSIONS_PER_TREE + 50);
  if (old?.length) await db().from("owner_sessions").delete().in("id", old.map((r) => r.id));
  return { session };
}

/** Closes every session of the tree except the one making the request. */
async function revokeOtherSessions(access: OwnerAccess) {
  let q = db().from("owner_sessions").delete().eq("tree_id", access.tree.id);
  if (access.via === "session") q = q.neq("token_hash", access.credentialHash);
  const { error } = await q;
  if (error) throw new Error(`revoke_failed: ${error.message}`);
}

serve(async (req, body) => {
  const slug = str(body, "slug").toLowerCase();
  const action = str(body, "action") || "dashboard";
  if (action === "login") return login(req, slug, str(body, "password"));

  const access = await requireOwner(req, slug, str(body, "token"));
  const { tree, via } = access;

  switch (action) {
    case "dashboard":
      return dashboard(tree, via);

    case "update": {
      const patch: Record<string, unknown> = {};
      if (body.reveal_at !== undefined) {
        const t = Date.parse(str(body, "reveal_at"));
        if (Number.isNaN(t)) throw new HttpError(400, "bad_reveal", "Fecha de apertura no válida.");
        if (t > Date.now() + MAX_REVEAL_DAYS * 86_400_000) throw new HttpError(400, "reveal_too_far", "Esa fecha está demasiado lejos.");
        patch.reveal_at = new Date(Math.max(t, Date.now())).toISOString();
      }
      if (body.allow_anonymous !== undefined) {
        if (typeof body.allow_anonymous !== "boolean") throw new HttpError(400, "bad_flag", "Valor no válido.");
        patch.allow_anonymous = body.allow_anonymous;
      }
      if (Object.keys(patch).length === 0) throw new HttpError(400, "nothing_to_update", "No hay nada que cambiar.");
      const { error } = await db().from("trees").update(patch).eq("id", tree.id);
      if (error) throw new Error(`update_failed: ${error.message}`);
      return dashboard({ ...tree, ...patch } as TreeRow, via);
    }

    case "set-password": {
      // null removes the password. Any change closes the other password sessions.
      let hash: string | null = null;
      if (body.password !== null) {
        const password = str(body, "password");
        const err = passwordError(password, { slug: tree.slug, name: tree.name });
        if (err) throw new HttpError(400, "weak_password", err);
        hash = await hashPassword(password);
      }
      const { error } = await db().from("trees").update({ owner_password_hash: hash }).eq("id", tree.id);
      if (error) throw new Error(`password_update_failed: ${error.message}`);
      await revokeOtherSessions(access);
      return dashboard({ ...tree, owner_password_hash: hash }, via);
    }

    case "rotate-key": {
      // The old key (and every printed key card) stops working. Sessions stay open.
      const key = generateOwnerKey();
      const hash = await hashCredential(key);
      const { error } = await db().from("trees").update({ owner_token_hash: hash }).eq("id", tree.id);
      if (error) throw new Error(`rotate_failed: ${error.message}`);
      return { key, dashboard: await dashboard({ ...tree, owner_token_hash: hash }, via) };
    }

    case "logout": {
      if (via === "session") {
        await db().from("owner_sessions").delete().eq("tree_id", tree.id).eq("token_hash", access.credentialHash);
      }
      return { ok: true };
    }

    case "delete-gift": {
      const giftId = str(body, "gift_id");
      if (!UUID_RE.test(giftId)) throw new HttpError(400, "bad_gift_id", "Regalo no válido.");
      const summary = await treeSummary(tree.slug);
      if (!summary?.is_revealed) {
        throw new HttpError(403, "not_revealed", "Todavía no puedes ver tus regalos, así que tampoco puedes tirarlos.");
      }
      const { error, count } = await db()
        .from("gifts")
        .delete({ count: "exact" })
        .eq("id", giftId)
        .eq("tree_id", tree.id);
      if (error) throw new Error(`delete_failed: ${error.message}`);
      if (!count) throw new HttpError(404, "gift_not_found", "Ese regalo ya no está en el árbol.");
      return dashboard(tree, via);
    }

    case "delete-tree": {
      if (str(body, "confirm") !== tree.slug) throw new HttpError(400, "confirm_mismatch", "Confirma escribiendo la dirección de tu AntiAbeto.");
      const { error } = await db().from("trees").delete().eq("id", tree.id);
      if (error) throw new Error(`delete_tree_failed: ${error.message}`);
      return { deleted: true };
    }

    default:
      throw new HttpError(400, "bad_action", "Acción no válida.");
  }
});
