-- Card deposits → SOL fulfillment to user Phantom wallets

create table if not exists public.deposits (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  wallet_address text not null,
  amount_usd_cents integer not null,
  fee_usd_cents integer not null default 0,
  total_usd_cents integer not null,
  amount_sol_lamports bigint not null,
  sol_usd_rate numeric not null,
  stripe_session_id text unique,
  stripe_payment_intent_id text,
  status text not null check (status in (
    'pending', 'paid', 'fulfilling', 'completed', 'failed', 'refunded'
  )),
  tx_signature text,
  failure_reason text,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  completed_at timestamptz
);

create index if not exists deposits_user_id_idx on public.deposits (user_id);
create index if not exists deposits_status_idx on public.deposits (status);
create index if not exists deposits_created_at_idx on public.deposits (created_at desc);

alter table public.deposits enable row level security;
revoke all on public.deposits from anon, authenticated;
grant select, insert, update, delete on table public.deposits to service_role;
