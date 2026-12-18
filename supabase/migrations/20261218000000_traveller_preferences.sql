-- Traveller preferences, saved automatically per device (no account needed).
create table public.traveller_preferences (
  device_id uuid primary key,
  preferences jsonb not null default '{}'::jsonb check (octet_length(preferences::text) <= 8192),
  updated_at timestamptz not null default now()
);
alter table public.traveller_preferences enable row level security;
-- No policies: the table is reachable only through the two functions below,
-- and only by someone who holds the device's random id.

create or replace function public.get_preferences(p_device_id uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select preferences from traveller_preferences where device_id = p_device_id;
$$;

create or replace function public.save_preferences(p_device_id uuid, p_preferences jsonb)
returns void language sql security definer set search_path = public as $$
  insert into traveller_preferences (device_id, preferences, updated_at)
  values (p_device_id, p_preferences, now())
  on conflict (device_id) do update set preferences = excluded.preferences, updated_at = now();
$$;

revoke all on function public.get_preferences(uuid) from public;
revoke all on function public.save_preferences(uuid, jsonb) from public;
grant execute on function public.get_preferences(uuid) to anon;
grant execute on function public.save_preferences(uuid, jsonb) to anon;
