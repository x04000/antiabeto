import type { CategoryId, PostalStyle, TreeTheme } from "@shared/catalog.ts";

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

export interface PublicTree {
  slug: string;
  name: string;
  theme: TreeTheme;
  reveal_at: string;
  allow_anonymous: boolean;
  gift_count: number;
  is_revealed: boolean;
}

export interface PublicTreeResponse {
  tree: PublicTree;
  server_now: string;
}

export interface CreateTreeInput {
  name: string;
  slug?: string;
  theme: TreeTheme;
  reveal_at: string;
  allow_anonymous: boolean;
  /** Honeypot. Humans leave it empty. */
  website?: string;
}

export interface CreateTreeResult {
  slug: string;
  /** The readable owner key (XXXXX-XXXXX-...). Shown once. */
  token: string;
  reveal_at: string;
}

export interface SendGiftInput {
  slug: string;
  catalog_id: string;
  message: string;
  sender_name: string;
  anonymous: boolean;
  postal_style: PostalStyle;
  website?: string;
  elapsed_ms: number;
}

export interface OwnerGift {
  id: string;
  catalog_id: string;
  category: CategoryId;
  gift_name: string;
  gift_description: string;
  postal_message: string;
  postal_style: PostalStyle;
  sender_name: string | null;
  is_anonymous: boolean;
  created_at: string;
}

export interface OwnerDashboard {
  tree: {
    slug: string;
    name: string;
    theme: TreeTheme;
    created_at: string;
    reveal_at: string;
    allow_anonymous: boolean;
    status: string;
  };
  is_revealed: boolean;
  server_now: string;
  /** How this device is logged in: with the owner key, or a session opened with the password. */
  access: { via: "key" | "session"; has_password: boolean };
  stats: {
    total: number;
    senders: number;
    named_senders: number;
    anonymous: number;
    by_category: Record<CategoryId, number>;
    top_gift: { catalog_id: string; name: string; count: number } | null;
  };
  gifts: OwnerGift[] | null;
}

export interface PopularEntry {
  catalog_id: string;
  total: number;
}

export interface TreeUpdate {
  reveal_at?: string;
  allow_anonymous?: boolean;
}

export interface Backend {
  readonly mode: "supabase" | "demo";
  createTree(input: CreateTreeInput): Promise<CreateTreeResult>;
  getTree(slug: string): Promise<PublicTreeResponse>;
  checkSlug(slug: string): Promise<{ available: boolean; reason: string | null }>;
  popular(): Promise<PopularEntry[]>;
  sendGift(input: SendGiftInput): Promise<{ ok: true; id: string }>;
  dashboard(slug: string, token: string): Promise<OwnerDashboard>;
  updateTree(slug: string, token: string, patch: TreeUpdate): Promise<OwnerDashboard>;
  deleteGift(slug: string, token: string, giftId: string): Promise<OwnerDashboard>;
  deleteTree(slug: string, token: string, confirm: string): Promise<{ deleted: true }>;
  /** Password login. Returns a session credential to use as `token`. */
  login(slug: string, password: string): Promise<{ session: string }>;
  /** null removes the password. Closes the other password sessions. */
  setPassword(slug: string, token: string, password: string | null): Promise<OwnerDashboard>;
  /** Replaces the owner key. The old key and its key cards stop working. */
  rotateKey(slug: string, token: string): Promise<{ key: string; dashboard: OwnerDashboard }>;
  /** Closes this session (no-op when logged in with the key). */
  logout(slug: string, token: string): Promise<{ ok: true }>;
}
