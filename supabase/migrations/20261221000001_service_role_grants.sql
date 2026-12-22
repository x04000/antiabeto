-- AntiAbeto: explicit table privileges for the Edge Functions.
--
-- The first migration relied on Supabase's default privileges to give
-- service_role access to new tables. Recent projects no longer grant those
-- automatically, so direct table access from the Edge Functions failed with
-- "permission denied". Granting them explicitly works on old and new projects.
--
-- anon and authenticated still get nothing: the browser never touches tables.

grant usage on schema public to service_role;

grant select, insert, update, delete on table public.trees to service_role;
grant select, insert, update, delete on table public.gifts to service_role;
grant select, insert, update, delete on table public.rate_limit_hits to service_role;

-- rate_limit_hits.id is an identity column.
grant usage, select on all sequences in schema public to service_role;
