-- Artist follow graph (fan -> Rap Dev artist)

create table if not exists public.follows (
  id uuid primary key default gen_random_uuid(),
  follower_user_id text not null,
  artist_user_id text not null,
  created_at timestamptz not null default now(),
  unique (follower_user_id, artist_user_id)
);

create index if not exists follows_artist_user_id_idx on public.follows (artist_user_id);
create index if not exists follows_follower_user_id_idx on public.follows (follower_user_id);
create index if not exists follows_created_at_idx on public.follows (created_at desc);

alter table public.follows enable row level security;
revoke all on public.follows from anon, authenticated;

grant all on public.follows to service_role;
