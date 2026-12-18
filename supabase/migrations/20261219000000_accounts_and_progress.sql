-- Accounts (username + password) and saved trip progress.
-- An account owns one sync key: the random device id its preferences and
-- progress are stored under. Logging in on another device hands that key
-- to the device, so the traveller continues where they left off.

create extension if not exists pgcrypto with schema extensions;

create table public.traveller_accounts (
  username text primary key check (username ~ '^[a-z0-9_.]{3,24}$'),
  password_hash text not null,
  sync_key uuid not null unique,
  failed_attempts int not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now()
);
alter table public.traveller_accounts enable row level security;

create table public.traveller_progress (
  device_id uuid primary key,
  data jsonb not null default '{}'::jsonb check (octet_length(data::text) <= 131072),
  updated_at timestamptz not null default now()
);
alter table public.traveller_progress enable row level security;
-- No policies on either table: reachable only through the functions below.

create or replace function public.account_signup(p_username text, p_password text, p_device_id uuid)
returns uuid language plpgsql security definer set search_path = public, extensions as $$
begin
  if length(p_password) < 8 or length(p_password) > 72 then
    raise exception 'weak_password';
  end if;
  insert into traveller_accounts (username, password_hash, sync_key)
  values (lower(p_username), crypt(p_password, gen_salt('bf', 10)), p_device_id);
  return p_device_id;
exception when unique_violation then
  raise exception 'taken';
end;
$$;

-- Returns the account's sync key, or null for a wrong name or password.
-- Ten wrong passwords lock the account for 15 minutes.
create or replace function public.account_login(p_username text, p_password text)
returns uuid language plpgsql security definer set search_path = public, extensions as $$
declare
  acc traveller_accounts%rowtype;
begin
  select * into acc from traveller_accounts where username = lower(p_username);
  if not found then
    return null;
  end if;
  if acc.locked_until is not null and acc.locked_until > now() then
    raise exception 'locked';
  end if;
  if acc.password_hash = crypt(p_password, acc.password_hash) then
    update traveller_accounts set failed_attempts = 0, locked_until = null where username = acc.username;
    return acc.sync_key;
  end if;
  update traveller_accounts
  set failed_attempts = case when acc.failed_attempts + 1 >= 10 then 0 else acc.failed_attempts + 1 end,
      locked_until = case when acc.failed_attempts + 1 >= 10 then now() + interval '15 minutes' else null end
  where username = acc.username;
  return null;
end;
$$;

create or replace function public.get_progress(p_device_id uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select data from traveller_progress where device_id = p_device_id;
$$;

create or replace function public.save_progress(p_device_id uuid, p_data jsonb)
returns void language sql security definer set search_path = public as $$
  insert into traveller_progress (device_id, data, updated_at)
  values (p_device_id, p_data, now())
  on conflict (device_id) do update set data = excluded.data, updated_at = now();
$$;

revoke all on function public.account_signup(text, text, uuid) from public;
revoke all on function public.account_login(text, text) from public;
revoke all on function public.get_progress(uuid) from public;
revoke all on function public.save_progress(uuid, jsonb) from public;
grant execute on function public.account_signup(text, text, uuid) to anon;
grant execute on function public.account_login(text, text) to anon;
grant execute on function public.get_progress(uuid) to anon;
grant execute on function public.save_progress(uuid, jsonb) to anon;
