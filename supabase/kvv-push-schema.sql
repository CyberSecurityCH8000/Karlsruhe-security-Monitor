-- Backend-only pending KVV preparation. No dispatcher or subscription activation.
-- Does not alter any existing DWD, Julia or GDACS table, policy, grant or cron.
begin;
create table public.kvv_push_subscriptions (
  endpoint text primary key check (length(endpoint) between 1 and 1800 and endpoint like 'https://%'),
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{87}$'),
  auth_secret text not null check (auth_secret ~ '^[A-Za-z0-9_-]{22}$'),
  scope text not null check (scope in ('waldstadt', 'alle')),
  baseline jsonb not null check (jsonb_typeof(baseline) = 'object' and octet_length(baseline::text) <= 120000),
  revision uuid not null default gen_random_uuid(),
  enabled boolean not null default false check (enabled = false),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.kvv_push_subscriptions enable row level security;
-- RLS alone does not guard TRUNCATE. Restrict NEW object's default grants too.
revoke all on table public.kvv_push_subscriptions from public, anon, authenticated;
grant select, insert, update, delete on table public.kvv_push_subscriptions to service_role;
comment on table public.kvv_push_subscriptions is 'Pending KVV preparation only; cannot enable or send. Access through validated edge handler only.';
commit;
