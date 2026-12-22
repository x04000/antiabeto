/**
 * DEMO backend. Only active when Supabase is not configured (see config.ts).
 *
 * Mirrors the Edge Function rules (validation, moderation, owner token hash,
 * reveal gating, snapshots) against this browser's localStorage, under a
 * namespace that production never reads. It is a way to try the product, not
 * a security boundary: in demo mode the reveal date is checked with the
 * device clock, and the data never leaves the device.
 */
import { CATEGORIES, GIFTS_BY_ID, POSTAL_STYLES, THEMES, type CategoryId, type PostalStyle, type TreeTheme } from "@shared/catalog.ts";
import { moderateText } from "@shared/moderation.ts";
import { LIMITS, isValidSlug, sanitizeText, slugError, slugify } from "@shared/validation.ts";
import {
  generateOwnerKey, generateSessionToken, hashCredential, hashPassword, passwordError, verifyPassword,
} from "@shared/keys.ts";
import { ApiError, type Backend, type OwnerDashboard, type OwnerGift } from "./types";

const STORAGE_KEY = "antiabeto:demo:v1";
import { DEMO_SLUG } from "./demo-meta";
export { DEMO_SLUG };
export const DEMO_TOKEN = "demo-llave-privada-de-andrea-2026";

interface DemoTree {
  id: string;
  slug: string;
  owner_token_hash: string;
  name: string;
  theme: TreeTheme;
  created_at: string;
  reveal_at: string;
  status: "active";
  allow_anonymous: boolean;
  owner_password_hash?: string | null;
}
interface DemoSession {
  tree_id: string;
  token_hash: string;
}
interface DemoGift extends OwnerGift {
  tree_id: string;
}
interface DemoDb {
  trees: DemoTree[];
  gifts: DemoGift[];
  sessions?: DemoSession[];
}

function randomSuffix(): string {
  const alphabet = "abcdefghijkmnpqrstuvwxyz23456789";
  return [...crypto.getRandomValues(new Uint8Array(6))].map((b) => alphabet[b % alphabet.length]).join("");
}

function uuid(): string {
  return crypto.randomUUID();
}

/** Next 25 December at 00:00 local time, or a few days from now if Christmas already started. */
export function nextChristmas(now = new Date()): Date {
  const xmas = new Date(now.getFullYear(), 11, 25, 0, 0, 0);
  return xmas.getTime() > now.getTime() ? xmas : new Date(now.getFullYear() + 1, 11, 25, 0, 0, 0);
}

/** Andrea's demo tree: 14 gifts waiting (6 premios, 4 objetos, 2 kits, 2 predicciones). */
const SEED: { catalog_id: string; sender: string | null; style: PostalStyle; message: string; minutesAgo: number }[] = [
  { catalog_id: "neurona-de-repuesto", sender: "Tu prima la del gimnasio", style: "clasica", message: "Querida Andrea: espero que esta neurona te ayude a tomar mejores decisiones. La anterior claramente no estaba funcionando.", minutesAgo: 4300 },
  { catalog_id: "premio-npc-del-ano", sender: "El grupo de los jueves", style: "certificado", message: "Andrea, el jurado ha sido unánime. Nadie dice «qué fuerte» como tú.", minutesAgo: 3900 },
  { catalog_id: "premio-llegar-tarde", sender: "Tu compañera de piso", style: "cutre", message: "Te entregamos el premio. Bueno, cuando llegues.", minutesAgo: 3500 },
  { catalog_id: "calcetin-sin-pareja", sender: "Contabilidad", style: "vintage", message: "Andrea, este calcetín también está solo esta Navidad. Os vais a entender.", minutesAgo: 3100 },
  { catalog_id: "kit-reunion-familiar", sender: "Tu hermano pequeño", style: "clasica", message: "Ánimo con la cena. Si te preguntan por tu vida, señala el pavo.", minutesAgo: 2800 },
  { catalog_id: "premio-fantasma-del-grupo", sender: "El grupo de los jueves", style: "lujo", message: "Sabemos que nos lees, Andrea. El doble check azul no miente.", minutesAgo: 2500 },
  { catalog_id: "prediccion-gimnasio-lunes", sender: "La vecina del cuarto", style: "vintage", message: "El lunes empiezas. El lunes de 2031, pero empiezas.", minutesAgo: 2200 },
  { catalog_id: "piedra-apoyo-emocional", sender: null, style: "clasica", message: "Esta piedra te escuchará cuando nadie más quiera hacerlo. O sea, siempre.", minutesAgo: 1900 },
  { catalog_id: "premio-drama-innecesario", sender: "Tu ex compañera de Erasmus", style: "certificado", message: "Este premio es tuyo. Ahora haz un discurso de veinte minutos llorando.", minutesAgo: 1600 },
  { catalog_id: "reloj-llegar-a-tiempo", sender: "Tu compañera de piso", style: "cutre", message: "Este reloj marca la hora real. Te lo digo por si nunca la habías visto.", minutesAgo: 1300 },
  { catalog_id: "premio-ahora-voy", sender: "Alguien que te quiere regular", style: "lujo", message: "Sigo esperando ese «ahora voy» de marzo.", minutesAgo: 900 },
  { catalog_id: "kit-otra-resaca", sender: "El grupo de los jueves", style: "cutre", message: "Este kit tiene más uso que tu agenda. Ábrelo el 1 de enero.", minutesAgo: 600 },
  { catalog_id: "premio-campeon-excusas", sender: "Contabilidad", style: "certificado", message: "Ninguna excusa tuya ha sido verdad este año. Y aun así, te creímos todas.", minutesAgo: 300 },
  { catalog_id: "prediccion-encontraras-el-amor", sender: null, style: "vintage", message: "Este año encontrarás el amor. Revisa también debajo del sofá.", minutesAgo: 60 },
];

let cache: DemoDb | null = null;

async function load(): Promise<DemoDb> {
  if (cache) return cache;
  const raw = typeof localStorage !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
  if (raw) {
    try {
      cache = JSON.parse(raw) as DemoDb;
      return cache;
    } catch {
      /* corrupt: reseed */
    }
  }
  cache = await seed();
  save();
  return cache;
}

function save() {
  if (cache && typeof localStorage !== "undefined") localStorage.setItem(STORAGE_KEY, JSON.stringify(cache));
}

async function seed(): Promise<DemoDb> {
  const treeId = uuid();
  const now = Date.now();
  const tree: DemoTree = {
    id: treeId,
    slug: DEMO_SLUG,
    owner_token_hash: await hashCredential(DEMO_TOKEN),
    name: "Andrea",
    theme: "clasico",
    created_at: new Date(now - 5000 * 60_000).toISOString(),
    reveal_at: nextChristmas().toISOString(),
    status: "active",
    allow_anonymous: true,
  };
  const gifts: DemoGift[] = SEED.map((s) => {
    const g = GIFTS_BY_ID[s.catalog_id];
    return {
      id: uuid(),
      tree_id: treeId,
      catalog_id: g.id,
      category: g.category,
      gift_name: g.name,
      gift_description: g.description,
      postal_message: s.message,
      postal_style: s.style,
      sender_name: s.sender,
      is_anonymous: s.sender === null,
      created_at: new Date(now - s.minutesAgo * 60_000).toISOString(),
    };
  });
  return { trees: [tree], gifts };
}

/** Wipes demo data and reseeds Andrea's tree. */
export async function resetDemo(): Promise<void> {
  cache = await seed();
  save();
}

const delay = (ms = 280) => new Promise((r) => setTimeout(r, ms));

function findTree(db: DemoDb, slug: string): DemoTree {
  const tree = db.trees.find((t) => t.slug === slug);
  if (!tree) throw new ApiError(404, "not_found", "Este AntiAbeto no existe o lo han talado.");
  return tree;
}

interface DemoAccess {
  tree: DemoTree;
  via: "key" | "session";
  hash: string;
}

async function requireAccess(db: DemoDb, slug: string, token: string): Promise<DemoAccess> {
  const tree = db.trees.find((t) => t.slug === slug);
  const hash = token ? await hashCredential(token) : "";
  if (tree && hash && hash === tree.owner_token_hash) return { tree, via: "key", hash };
  if (tree && hash && (db.sessions ?? []).some((s) => s.tree_id === tree.id && s.token_hash === hash)) return { tree, via: "session", hash };
  throw new ApiError(401, "invalid_token", "Esta llave no abre este AntiAbeto.");
}

async function requireOwner(db: DemoDb, slug: string, token: string): Promise<DemoTree> {
  return (await requireAccess(db, slug, token)).tree;
}

function isRevealed(tree: DemoTree): boolean {
  return Date.parse(tree.reveal_at) <= Date.now();
}

function buildDashboard(db: DemoDb, tree: DemoTree, via: DemoAccess["via"] = "key"): OwnerDashboard {
  const rows = db.gifts.filter((g) => g.tree_id === tree.id).sort((a, b) => a.created_at.localeCompare(b.created_at));
  const revealed = isRevealed(tree);
  const byCategory = Object.fromEntries(CATEGORIES.map((c) => [c.id, 0])) as Record<CategoryId, number>;
  const byGift = new Map<string, number>();
  const named = new Set<string>();
  let anonymous = 0;
  for (const g of rows) {
    byCategory[g.category]++;
    byGift.set(g.catalog_id, (byGift.get(g.catalog_id) ?? 0) + 1);
    if (g.is_anonymous || !g.sender_name) anonymous++;
    else named.add(g.sender_name.trim().toLocaleLowerCase("es"));
  }
  let top: OwnerDashboard["stats"]["top_gift"] = null;
  if (revealed) {
    for (const [id, count] of byGift) {
      if (!top || count > top.count) top = { catalog_id: id, name: rows.find((r) => r.catalog_id === id)!.gift_name, count };
    }
  }
  return {
    tree: {
      slug: tree.slug,
      name: tree.name,
      theme: tree.theme,
      created_at: tree.created_at,
      reveal_at: tree.reveal_at,
      allow_anonymous: tree.allow_anonymous,
      status: tree.status,
    },
    is_revealed: revealed,
    server_now: new Date().toISOString(),
    access: { via, has_password: Boolean(tree.owner_password_hash) },
    stats: { total: rows.length, senders: named.size + anonymous, named_senders: named.size, anonymous, by_category: byCategory, top_gift: top },
    gifts: revealed ? rows.map(({ tree_id: _t, ...g }) => ({ ...g, sender_name: g.is_anonymous ? null : g.sender_name })) : null,
  };
}

export const demoBackend: Backend = {
  mode: "demo",

  async createTree(input) {
    await delay();
    const db = await load();
    if (input.website) throw new ApiError(400, "rejected", "No se ha podido crear el AntiAbeto.");
    const name = sanitizeText(input.name);
    if (!name) throw new ApiError(400, "name_required", "Falta el nombre de la persona afortunada.");
    if (name.length > LIMITS.treeName) throw new ApiError(400, "name_too_long", `El nombre admite ${LIMITS.treeName} caracteres como máximo.`);
    const nameCheck = moderateText(name);
    if (!nameCheck.ok) throw new ApiError(400, "name_moderated", nameCheck.message);
    if (!THEMES.includes(input.theme)) throw new ApiError(400, "bad_theme", "Tema no válido.");
    const reveal = Date.parse(input.reveal_at);
    if (Number.isNaN(reveal)) throw new ApiError(400, "bad_reveal", "Fecha de apertura no válida.");
    if (reveal > Date.now() + 400 * 86_400_000) throw new ApiError(400, "reveal_too_far", "La fecha de apertura está demasiado lejos. Ni la paciencia de un santo.");

    const requested = sanitizeText(input.slug ?? "").toLowerCase();
    if (requested) {
      const err = slugError(requested);
      if (err) throw new ApiError(400, "bad_slug", err);
      if (db.trees.some((t) => t.slug === requested)) throw new ApiError(409, "slug_taken", "Esa dirección ya la tiene otra persona. Prueba con otra.");
    }
    let slug = requested;
    while (!slug || db.trees.some((t) => t.slug === slug)) slug = `${slugify(name) || "antiabeto"}-${randomSuffix()}`;
    if (!isValidSlug(slug)) throw new ApiError(400, "bad_slug", "Dirección no válida.");

    const token = generateOwnerKey();
    const tree: DemoTree = {
      id: uuid(),
      slug,
      owner_token_hash: await hashCredential(token),
      name,
      theme: input.theme,
      created_at: new Date().toISOString(),
      reveal_at: new Date(Math.max(reveal, Date.now())).toISOString(),
      status: "active",
      allow_anonymous: input.allow_anonymous === true,
    };
    db.trees.push(tree);
    save();
    return { slug, token, reveal_at: tree.reveal_at };
  },

  async getTree(slug) {
    await delay(200);
    const db = await load();
    const tree = findTree(db, slug);
    return {
      tree: {
        slug: tree.slug,
        name: tree.name,
        theme: tree.theme,
        reveal_at: tree.reveal_at,
        allow_anonymous: tree.allow_anonymous,
        gift_count: db.gifts.filter((g) => g.tree_id === tree.id).length,
        is_revealed: isRevealed(tree),
      },
      server_now: new Date().toISOString(),
    };
  },

  async checkSlug(slug) {
    await delay(150);
    const db = await load();
    const err = slugError(slug);
    if (err) return { available: false, reason: err };
    const taken = db.trees.some((t) => t.slug === slug);
    return { available: !taken, reason: taken ? "Esa dirección ya está pillada." : null };
  },

  async popular() {
    await delay(120);
    const db = await load();
    const counts = new Map<string, number>();
    for (const g of db.gifts) counts.set(g.catalog_id, (counts.get(g.catalog_id) ?? 0) + 1);
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 8)
      .map(([catalog_id, total]) => ({ catalog_id, total }));
  },

  async sendGift(input) {
    await delay(450);
    const db = await load();
    if (input.website) throw new ApiError(400, "rejected", "No se ha podido enviar el regalo.");
    if (!(input.elapsed_ms >= 2500)) throw new ApiError(429, "too_fast", "Has escrito la postal más rápido que un bot. Dale unos segundos más.");
    const tree = findTree(db, input.slug);
    const gift = GIFTS_BY_ID[input.catalog_id];
    if (!gift) throw new ApiError(400, "bad_gift", "Ese regalo no está en el catálogo.");
    if (!POSTAL_STYLES.includes(input.postal_style)) throw new ApiError(400, "bad_style", "Estilo de postal no válido.");
    const message = sanitizeText(input.message, { multiline: true });
    if (message.length < LIMITS.messageMin) throw new ApiError(400, "message_short", "La postal necesita al menos unas palabras.");
    if (message.length > LIMITS.messageMax) throw new ApiError(400, "message_long", `La postal admite ${LIMITS.messageMax} caracteres como máximo.`);
    const check = moderateText(message);
    if (!check.ok) throw new ApiError(422, `moderated_${check.reason}`, check.message);
    if (input.anonymous && !tree.allow_anonymous) throw new ApiError(400, "anonymous_disabled", "En este AntiAbeto hay que firmar. Nada de esconderse.");
    let sender: string | null = null;
    if (!input.anonymous) {
      sender = sanitizeText(input.sender_name);
      if (!sender) throw new ApiError(400, "sender_required", "Firma la postal para que sepa a quién echarle la culpa.");
      if (sender.length > LIMITS.senderName) throw new ApiError(400, "sender_long", `La firma admite ${LIMITS.senderName} caracteres como máximo.`);
      const sc = moderateText(sender);
      if (!sc.ok) throw new ApiError(422, `moderated_${sc.reason}`, sc.message);
    }
    if (db.gifts.filter((g) => g.tree_id === tree.id).length >= LIMITS.giftsPerTree) {
      throw new ApiError(409, "tree_full", "Este AntiAbeto ya no admite más regalos. Ni el árbol aguanta tanto.");
    }
    if (db.gifts.some((g) => g.tree_id === tree.id && g.postal_message === message)) {
      throw new ApiError(409, "duplicate", "Esa misma postal ya está en el árbol. Sé original, aunque sea un poco.");
    }
    const id = uuid();
    db.gifts.push({
      id,
      tree_id: tree.id,
      catalog_id: gift.id,
      category: gift.category,
      gift_name: gift.name,
      gift_description: gift.description,
      postal_message: message,
      postal_style: input.postal_style,
      sender_name: sender,
      is_anonymous: input.anonymous,
      created_at: new Date().toISOString(),
    });
    save();
    return { ok: true, id };
  },

  async dashboard(slug, token) {
    await delay();
    const db = await load();
    const access = await requireAccess(db, slug, token);
    return buildDashboard(db, access.tree, access.via);
  },

  async updateTree(slug, token, patch) {
    await delay();
    const db = await load();
    const tree = await requireOwner(db, slug, token);
    if (patch.reveal_at !== undefined) {
      const t = Date.parse(patch.reveal_at);
      if (Number.isNaN(t)) throw new ApiError(400, "bad_reveal", "Fecha de apertura no válida.");
      if (t > Date.now() + 400 * 86_400_000) throw new ApiError(400, "reveal_too_far", "Esa fecha está demasiado lejos.");
      tree.reveal_at = new Date(Math.max(t, Date.now())).toISOString();
    }
    if (patch.allow_anonymous !== undefined) tree.allow_anonymous = patch.allow_anonymous;
    save();
    return buildDashboard(db, tree);
  },

  async deleteGift(slug, token, giftId) {
    await delay();
    const db = await load();
    const tree = await requireOwner(db, slug, token);
    if (!isRevealed(tree)) throw new ApiError(403, "not_revealed", "Todavía no puedes ver tus regalos, así que tampoco puedes tirarlos.");
    const before = db.gifts.length;
    db.gifts = db.gifts.filter((g) => !(g.id === giftId && g.tree_id === tree.id));
    if (db.gifts.length === before) throw new ApiError(404, "gift_not_found", "Ese regalo ya no está en el árbol.");
    save();
    return buildDashboard(db, tree);
  },

  async deleteTree(slug, token, confirm) {
    await delay();
    const db = await load();
    const tree = await requireOwner(db, slug, token);
    if (confirm !== tree.slug) throw new ApiError(400, "confirm_mismatch", "Confirma escribiendo la dirección de tu AntiAbeto.");
    db.trees = db.trees.filter((t) => t.id !== tree.id);
    db.gifts = db.gifts.filter((g) => g.tree_id !== tree.id);
    db.sessions = (db.sessions ?? []).filter((s) => s.tree_id !== tree.id);
    save();
    return { deleted: true };
  },

  async login(slug, password) {
    await delay();
    const db = await load();
    const tree = db.trees.find((t) => t.slug === slug);
    const ok = tree?.owner_password_hash ? await verifyPassword(password, tree.owner_password_hash) : false;
    if (!tree || !ok) throw new ApiError(401, "bad_password", "Contraseña incorrecta o este AntiAbeto no tiene contraseña. Prueba con tu llave.");
    const session = generateSessionToken();
    db.sessions = [...(db.sessions ?? []), { tree_id: tree.id, token_hash: await hashCredential(session) }];
    save();
    return { session };
  },

  async setPassword(slug, token, password) {
    await delay();
    const db = await load();
    const access = await requireAccess(db, slug, token);
    if (password !== null) {
      const err = passwordError(password, { slug: access.tree.slug, name: access.tree.name });
      if (err) throw new ApiError(400, "weak_password", err);
    }
    access.tree.owner_password_hash = password === null ? null : await hashPassword(password);
    db.sessions = (db.sessions ?? []).filter((s) => s.tree_id !== access.tree.id || (access.via === "session" && s.token_hash === access.hash));
    save();
    return buildDashboard(db, access.tree, access.via);
  },

  async rotateKey(slug, token) {
    await delay();
    const db = await load();
    const access = await requireAccess(db, slug, token);
    const key = generateOwnerKey();
    access.tree.owner_token_hash = await hashCredential(key);
    save();
    return { key, dashboard: buildDashboard(db, access.tree, access.via) };
  },

  async logout(slug, token) {
    const db = await load();
    const tree = db.trees.find((t) => t.slug === slug);
    if (tree) {
      const hash = await hashCredential(token);
      db.sessions = (db.sessions ?? []).filter((s) => !(s.tree_id === tree.id && s.token_hash === hash));
      save();
    }
    return { ok: true as const };
  },
};

/** For tests only. */
export function __resetDemoCache() {
  cache = null;
}
