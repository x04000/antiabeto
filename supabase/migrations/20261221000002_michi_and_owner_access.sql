-- AntiAbeto: michi theme, optional owner password and login sessions.
--
-- Access model stays the same: the browser never touches these tables, only
-- the Edge Functions (service_role) do.

-- New theme.
alter table public.trees drop constraint if exists trees_theme_valid;
alter table public.trees add constraint trees_theme_valid check (theme in ('clasico', 'dorado', 'caotico', 'michi'));

-- Optional password chosen by the owner. PBKDF2-SHA256, never the password itself.
alter table public.trees add column if not exists owner_password_hash text;
alter table public.trees drop constraint if exists trees_password_hash_format;
alter table public.trees add constraint trees_password_hash_format
  check (owner_password_hash is null or owner_password_hash ~ '^pbkdf2_sha256\$[0-9]+\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$');

comment on column public.trees.owner_password_hash is 'Optional owner password, PBKDF2-SHA256 with per-tree salt. Null = only the owner key works.';

-- A password login creates a session: a random token whose SHA-256 is stored here.
create table if not exists public.owner_sessions (
  id           uuid primary key default gen_random_uuid(),
  tree_id      uuid not null references public.trees(id) on delete cascade,
  token_hash   text not null,
  created_at   timestamptz not null default now(),
  last_used_at timestamptz not null default now(),
  expires_at   timestamptz not null default now() + interval '365 days',

  constraint owner_sessions_hash_unique unique (token_hash),
  constraint owner_sessions_hash_format check (token_hash ~ '^[0-9a-f]{64}$')
);
create index if not exists owner_sessions_tree_idx on public.owner_sessions (tree_id, created_at desc);

comment on table public.owner_sessions is 'Owner sessions opened with the password. Only token hashes. Deleted with the tree.';

alter table public.owner_sessions enable row level security;
revoke all on table public.owner_sessions from anon, authenticated;
drop policy if exists owner_sessions_no_public_access on public.owner_sessions;
create policy owner_sessions_no_public_access on public.owner_sessions for all to anon, authenticated using (false) with check (false);
grant select, insert, update, delete on table public.owner_sessions to service_role;
