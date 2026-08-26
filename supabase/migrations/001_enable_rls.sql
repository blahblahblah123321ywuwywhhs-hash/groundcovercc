-- GroundCover Supabase RLS baseline
-- Run in Supabase SQL editor or via `supabase db push` before connecting the app.
-- Never expose SUPABASE_SERVICE_ROLE_KEY to the browser.

-- Example tables — adjust names to match your schema when you migrate off /tmp storage.

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  auth_user_id text not null unique,
  email text not null unique,
  username text unique,
  mode text check (mode in ('user', 'dev')),
  rap_dev_status text default 'none',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.launches (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references public.users(id) on delete cascade,
  mint text not null unique,
  pool_address text not null unique,
  symbol text not null,
  name text not null,
  created_at timestamptz not null default now()
);

alter table public.users enable row level security;
alter table public.launches enable row level security;

-- Block all direct anon/authenticated reads by default.
-- App should use server routes with service role OR user-scoped JWT claims.

revoke all on public.users from anon, authenticated;
revoke all on public.launches from anon, authenticated;

-- Service role bypasses RLS — keep it server-only in Vercel env vars.

create policy "users_select_own"
  on public.users
  for select
  to authenticated
  using (auth.uid()::text = auth_user_id);

create policy "users_update_own"
  on public.users
  for update
  to authenticated
  using (auth.uid()::text = auth_user_id)
  with check (auth.uid()::text = auth_user_id);

create policy "launches_select_public"
  on public.launches
  for select
  to authenticated
  using (true);

create policy "launches_insert_owner"
  on public.launches
  for insert
  to authenticated
  with check (
    owner_user_id in (
      select id from public.users where auth_user_id = auth.uid()::text
    )
  );

create policy "launches_update_owner"
  on public.launches
  for update
  to authenticated
  using (
    owner_user_id in (
      select id from public.users where auth_user_id = auth.uid()::text
    )
  );

-- Recommended: disable public schema exposure in Supabase Dashboard → API Settings
-- if you only access Postgres through Next.js server routes.
