-- Letter B: store full user/launch documents in jsonb with indexed lookup columns.

alter table public.users
  add column if not exists profile jsonb not null default '{}'::jsonb;

alter table public.launches
  add column if not exists payload jsonb not null default '{}'::jsonb;

alter table public.launches
  add column if not exists owner_auth_user_id text;

create index if not exists launches_owner_auth_user_id_idx
  on public.launches (owner_auth_user_id);

-- Allow launches before internal user uuid mapping is resolved.
alter table public.launches
  alter column owner_user_id drop not null;
