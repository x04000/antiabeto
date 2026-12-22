-- AntiAbeto: initial schema
-- Tables, indexes, constraints, RLS and private helper functions.
--
-- Access model
--   * The browser only ever holds the public anon/publishable key.
--   * RLS is enabled on every table and NO policy grants anon/authenticated
--     anything, so the public key cannot read or write a single row directly.
--   * All reads and writes go through Edge Functions, which use the
--     service_role key stored as a Supabase secret, validate the owner token
--     and check reveal dates against the database clock.

create extension if not exists pgcrypto;

-- ─────────────────────────────── trees ───────────────────────────────
create table if not exists public.trees (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null,
  owner_token_hash text not null,
  name             text not null,
  theme            text not null default 'clasico',
  created_at       timestamptz not null default now(),
  reveal_at        timestamptz not null,
  status           text not null default 'active',
  allow_anonymous  boolean not null default false,

  constraint trees_slug_unique unique (slug),
  constraint trees_slug_format check (slug ~ '^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$' and char_length(slug) between 3 and 40),
  constraint trees_name_length check (char_length(name) between 1 and 40),
  constraint trees_theme_valid check (theme in ('clasico', 'dorado', 'caotico')),
  constraint trees_status_valid check (status in ('active', 'archived')),
  constraint trees_token_hash_format check (owner_token_hash ~ '^[0-9a-f]{64}$')
);

comment on table public.trees is 'One AntiAbeto per row. owner_token_hash is SHA-256 of the private owner token; the token itself is never stored.';

-- ─────────────────────────────── gifts ───────────────────────────────
create table if not exists public.gifts (
  id                uuid primary key default gen_random_uuid(),
  tree_id           uuid not null references public.trees(id) on delete cascade,
  catalog_id        text not null,
  category          text not null,
  -- Snapshot of the catalog entry at send time: catalog edits never change history.
  gift_name         text not null,
  gift_description  text not null,
  postal_message    text not null,
  postal_style      text not null default 'clasica',
  sender_name       text,
  is_anonymous      boolean not null default false,
  created_at        timestamptz not null default now(),
  moderation_status text not null default 'approved',

  constraint gifts_category_valid check (category in ('objetos','premios','kits','poderes','predicciones','experiencias','titulos')),
  constraint gifts_message_length check (char_length(postal_message) between 3 and 300),
  constraint gifts_sender_length check (sender_name is null or char_length(sender_name) between 1 and 40),
  constraint gifts_sender_presence check (is_anonymous or sender_name is not null),
  constraint gifts_style_valid check (postal_style in ('clasica','vintage','lujo','certificado','cutre')),
  constraint gifts_moderation_valid check (moderation_status in ('approved','flagged','removed'))
);

comment on table public.gifts is 'Gifts sent to a tree. Postcards and senders are only returned to the owner once reveal_at has passed (enforced in Edge Functions).';

create index if not exists gifts_tree_created_idx on public.gifts (tree_id, created_at desc);
create index if not exists gifts_catalog_idx on public.gifts (catalog_id);

-- ─────────────────────────── rate limiting ───────────────────────────
-- Stores only an HMAC of the client IP plus an action name, kept for 24h at most.
create table if not exists public.rate_limit_hits (
  id        bigint generated always as identity primary key,
  bucket    text not null,
  hit_at    timestamptz not null default now()
);
create index if not exists rate_limit_bucket_idx on public.rate_limit_hits (bucket, hit_at desc);

-- ──────────────────────────────── RLS ────────────────────────────────
alter table public.trees enable row level security;
alter table public.gifts enable row level security;
alter table public.rate_limit_hits enable row level security;

-- Belt and braces: no table privileges at all for the public roles.
revoke all on table public.trees from anon, authenticated;
revoke all on table public.gifts from anon, authenticated;
revoke all on table public.rate_limit_hits from anon, authenticated;

-- Explicit deny-all policies document the intent (RLS with no policy already denies).
drop policy if exists trees_no_public_access on public.trees;
create policy trees_no_public_access on public.trees for all to anon, authenticated using (false) with check (false);
drop policy if exists gifts_no_public_access on public.gifts;
create policy gifts_no_public_access on public.gifts for all to anon, authenticated using (false) with check (false);
drop policy if exists rate_limit_no_public_access on public.rate_limit_hits;
create policy rate_limit_no_public_access on public.rate_limit_hits for all to anon, authenticated using (false) with check (false);

-- ─────────────────────── private helper functions ───────────────────────

-- Atomic rate limit check. Returns true when the call is allowed (and records it).
create or replace function public.rate_limit_hit(p_bucket text, p_max integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  recent integer;
begin
  perform pg_advisory_xact_lock(hashtext(p_bucket));
  delete from public.rate_limit_hits where hit_at < now() - interval '24 hours';
  select count(*) into recent
    from public.rate_limit_hits
   where bucket = p_bucket and hit_at > now() - make_interval(secs => p_window_seconds);
  if recent >= p_max then
    return false;
  end if;
  insert into public.rate_limit_hits (bucket) values (p_bucket);
  return true;
end;
$$;

-- Global gift popularity across all trees. Only aggregate counts, never content.
create or replace function public.popular_gifts(p_limit integer default 8)
returns table (catalog_id text, total bigint)
language sql
stable
security definer
set search_path = public
as $$
  select g.catalog_id, count(*) as total
    from public.gifts g
   where g.moderation_status = 'approved'
   group by g.catalog_id
   order by total desc, g.catalog_id
   limit least(greatest(p_limit, 1), 20);
$$;

-- Public tree summary: exactly the fields the public page needs, plus the
-- reveal decision taken with the database clock.
create or replace function public.public_tree_summary(p_slug text)
returns table (
  slug text, name text, theme text, reveal_at timestamptz, allow_anonymous boolean,
  status text, gift_count bigint, is_revealed boolean, server_now timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select t.slug, t.name, t.theme, t.reveal_at, t.allow_anonymous, t.status,
         (select count(*) from public.gifts g where g.tree_id = t.id and g.moderation_status = 'approved'),
         t.reveal_at <= now(),
         now()
    from public.trees t
   where t.slug = p_slug;
$$;

-- These helpers are for the Edge Functions (service_role) only.
revoke all on function public.rate_limit_hit(text, integer, integer) from public, anon, authenticated;
revoke all on function public.popular_gifts(integer) from public, anon, authenticated;
revoke all on function public.public_tree_summary(text) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, integer, integer) to service_role;
grant execute on function public.popular_gifts(integer) to service_role;
grant execute on function public.public_tree_summary(text) to service_role;
