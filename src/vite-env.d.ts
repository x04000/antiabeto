/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  /** Legacy anon JWT or the new sb_publishable_ key. Both are public by design. */
  readonly VITE_SUPABASE_ANON_KEY?: string;
  /** Alias accepted for the new publishable key format. */
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
  /** "true" to deliberately publish the local demo mode in a production build. */
  readonly VITE_DEMO_MODE?: string;
  readonly VITE_BASE_PATH?: string;
  readonly VITE_SITE_URL?: string;
  /** Optional: external per-tree preview service. Empty = disabled. */
  readonly VITE_SHARE_PREVIEW_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
