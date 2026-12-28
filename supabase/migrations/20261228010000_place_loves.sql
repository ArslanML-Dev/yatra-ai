-- How many travellers saved each of Yatra's own places, like stars on GitHub.
-- The heart on a place saves it; when signed in, it also counts here once.
create table public.place_loves (
  place text not null check (place ~ '^[a-z0-9-]{2,80}$'),
  who uuid not null, -- the account's sync key; never sent to anyone
  at timestamptz not null default now(),
  primary key (place, who)
);
create index place_loves_who on public.place_loves (who, at desc);
alter table public.place_loves enable row level security;
revoke all on public.place_loves from anon, authenticated;

-- { place: count }, from accounts that count (private.pick_voice). Fewer than
-- five are left out, so a new place never looks unwanted.
create or replace function public.loves_list() returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(place, n), '{}'::jsonb)
  from (select place, count(*) as n from place_loves where private.pick_voice(who) group by place having count(*) >= 5) l;
$$;

-- False when signed out or over the limit of 300 places an account.
create or replace function public.loves_set(p_token text, p_places text[], p_on boolean) returns boolean language plpgsql security definer set search_path = public as $$
declare
  me uuid := (private.find_session(p_token)).sync_key;
begin
  if me is null or p_places is null or cardinality(p_places) not between 1 and 100 then return false; end if;
  if not p_on then
    delete from place_loves where who = me and place = any (p_places);
    return true;
  end if;
  if (select count(*) from place_loves where who = me) + cardinality(p_places) > 300 then return false; end if;
  insert into place_loves (place, who) select distinct p, me from unnest(p_places) p where p ~ '^[a-z0-9-]{2,80}$' on conflict do nothing;
  return true;
end;
$$;

revoke all on function public.loves_list(), public.loves_set(text, text[], boolean) from public, anon, authenticated;
grant execute on function public.loves_list(), public.loves_set(text, text[], boolean) to anon;
