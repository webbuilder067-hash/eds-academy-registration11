create extension if not exists pgcrypto;

create table if not exists public.registrations (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  gender text not null,
  email text not null,
  phone text not null,
  state text not null,
  course text not null,
  experience text default '',
  cohort text not null default 'Cohort 001',
  amount_kobo integer not null default 3000000,
  payment_reference text unique not null,
  payment_status text not null default 'pending' check (payment_status in ('pending','paid','failed')),
  paystack_transaction_id text,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.registrations enable row level security;
-- No public SELECT/INSERT/UPDATE policies are intentionally created.
-- Only the serverless API using the Supabase service-role key can access records.

-- If you already ran the earlier version of this schema, run this migration too:
alter table public.registrations add column if not exists gender text not null default 'Not provided';
