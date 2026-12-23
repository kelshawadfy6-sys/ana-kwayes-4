-- Run this SQL once in your Supabase SQL Editor to store Web Push subscriptions per family member.

create table if not exists public.push_subscriptions (
  endpoint text primary key,
  family_code text not null,
  member_id text not null,
  member_name text not null default '',
  member_name_ar text not null default '',
  subscription jsonb not null,
  user_agent text default '',
  updated_at timestamptz not null default now()
);

create index if not exists idx_push_subscriptions_family_code
  on public.push_subscriptions (family_code);

alter table public.push_subscriptions enable row level security;

-- Allow clients to register/update/remove their own push subscription rows by endpoint.
-- Note: For production hardening with user accounts, restrict these policies to auth.uid().
drop policy if exists "Allow push subscription upsert" on public.push_subscriptions;
create policy "Allow push subscription upsert"
  on public.push_subscriptions
  for all
  using (true)
  with check (true);
