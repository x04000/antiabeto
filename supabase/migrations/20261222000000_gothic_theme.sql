-- AntiAbeto: gothic tree theme ("gotico"). Idempotent: safe to run more than once.
alter table public.trees drop constraint if exists trees_theme_valid;
alter table public.trees add constraint trees_theme_valid check (theme in ('clasico', 'dorado', 'caotico', 'michi', 'gotico'));
