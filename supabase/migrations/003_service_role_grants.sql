-- Restore server-side access for Next.js (service role key).
-- Migration 001 revokes anon/authenticated; service_role must keep explicit grants.

grant usage on schema public to service_role;

grant select, insert, update, delete on table public.users to service_role;
grant select, insert, update, delete on table public.launches to service_role;

-- Future tables in public schema (optional safety net)
alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;
