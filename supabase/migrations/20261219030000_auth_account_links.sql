-- Sign in with Google or email (Supabase Auth). Each signed-in user owns one
-- sync key, the same kind the username accounts use, so trip progress and
-- preferences follow them. auth.uid() comes from the user's own token, so
-- only a signed-in user can reach their key.
create table public.traveller_auth_links (
  auth_user_id uuid primary key references auth.users(id) on delete cascade,
  sync_key uuid not null unique,
  created_at timestamptz not null default now()
);
alter table public.traveller_auth_links enable row level security;

create or replace function public.link_auth_account(p_device_id uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  key uuid;
begin
  if uid is null then
    raise exception 'not_signed_in';
  end if;
  select sync_key into key from traveller_auth_links where auth_user_id = uid;
  if key is null then
    -- First sign-in: keep this device's progress, unless that key already
    -- belongs to another account.
    insert into traveller_auth_links (auth_user_id, sync_key)
    values (uid, case when exists (select 1 from traveller_auth_links where sync_key = p_device_id)
                      or exists (select 1 from traveller_accounts where sync_key = p_device_id)
                 then gen_random_uuid() else p_device_id end)
    returning sync_key into key;
  end if;
  return key;
end;
$$;

revoke all on function public.link_auth_account(uuid) from public;
revoke all on function public.link_auth_account(uuid) from anon;
grant execute on function public.link_auth_account(uuid) to authenticated;
