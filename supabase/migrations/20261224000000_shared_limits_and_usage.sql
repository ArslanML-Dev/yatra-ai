-- 1. Request limits every server shares.
-- 2. Anonymous daily totals for the private admin page.
-- 3. A cleanup job, so short-lived rows really are deleted.

-- One row per caller and time window. `bucket` is a keyed hash made on the
-- server, never an IP address. Unlogged: losing it in a crash is harmless.
create unlogged table public.api_hits (
  bucket text not null check (bucket ~ '^[0-9a-f]{40}$'),
  slot bigint not null,
  hits int not null,
  expires_at timestamptz not null,
  primary key (bucket, slot)
);
alter table public.api_hits enable row level security;

-- Counts one call. Returns 0 when it may go ahead, or the seconds to wait.
-- The last window counts in proportion to how much of it is still in view.
create or replace function public.take_api_slot(p_bucket text, p_max int, p_window_s int)
returns int language plpgsql security definer set search_path = public as $$
declare
  now_s double precision := extract(epoch from clock_timestamp());
  cur bigint;
  gone double precision;
  mine int;
  before int;
begin
  if p_window_s not between 1 and 3600 or p_max not between 1 and 100000 then
    raise exception 'bad_limit';
  end if;
  cur := floor(now_s / p_window_s);
  gone := now_s - cur * p_window_s;
  insert into api_hits (bucket, slot, hits, expires_at)
  values (p_bucket, cur, 1, to_timestamp((cur + 2) * p_window_s))
  on conflict (bucket, slot) do update set hits = api_hits.hits + 1
  returning hits into mine;
  select hits into before from api_hits where bucket = p_bucket and slot = cur - 1;
  if mine + coalesce(before, 0) * (1 - gone / p_window_s) > p_max then
    -- A refused call does not use up the next one.
    update api_hits set hits = hits - 1 where bucket = p_bucket and slot = cur;
    return greatest(1, ceil(p_window_s - gone)::int);
  end if;
  return 0;
end;
$$;

-- Totals only: a day, what was counted, and how many times. Nothing here
-- says who, and no two rows can be tied to one person.
create table public.usage_counts (
  day date not null,
  kind text not null check (kind in ('visit', 'page', 'place', 'search', 'ai', 'error')),
  label text not null check (label ~ '^[a-z0-9][a-z0-9 /_-]{0,79}$'),
  hits int not null default 0,
  primary key (day, kind, label)
);
alter table public.usage_counts enable row level security;

create or replace function public.count_usage(p_events jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if jsonb_typeof(p_events) <> 'array' or jsonb_array_length(p_events) > 20 then
    raise exception 'bad_events';
  end if;
  -- A flood of made-up labels can't fill the table.
  if (select count(*) from usage_counts where day = today) > 2000 then
    return;
  end if;
  insert into usage_counts (day, kind, label, hits)
  select today, e->>'kind', e->>'label', count(*)
  from jsonb_array_elements(p_events) e
  group by 2, 3
  order by 2, 3
  on conflict (day, kind, label) do update set hits = usage_counts.hits + excluded.hits;
end;
$$;

-- Who may read the totals. Add a person by hand, in the SQL editor:
--   insert into usage_admins select id from auth.users where email = '...';
create table public.usage_admins (
  auth_user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.usage_admins enable row level security;

create or replace function public.usage_report(p_days int)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  since date := (now() at time zone 'Asia/Kolkata')::date - (least(greatest(p_days, 1), 90) - 1);
begin
  if not exists (select 1 from usage_admins where auth_user_id = auth.uid()) then
    raise exception 'not_admin';
  end if;
  return jsonb_build_object(
    'since', since,
    'accounts', (select count(*) from traveller_auth_links) + (select count(*) from traveller_accounts),
    'days', (select coalesce(jsonb_agg(d order by d.day), '[]'::jsonb) from (
      select day, sum(hits) as hits from usage_counts where kind = 'visit' and day >= since group by day) d),
    'totals', (select coalesce(jsonb_agg(t order by t.hits desc, t.label), '[]'::jsonb) from (
      select kind, label, sum(hits) as hits from usage_counts where day >= since group by kind, label) t));
end;
$$;

revoke all on table public.api_hits, public.usage_counts, public.usage_admins from anon, authenticated;
revoke all on function public.take_api_slot(text, int, int) from public, anon, authenticated;
revoke all on function public.count_usage(jsonb) from public, anon, authenticated;
revoke all on function public.usage_report(int) from public, anon, authenticated;
grant execute on function public.take_api_slot(text, int, int) to anon;
grant execute on function public.count_usage(jsonb) to anon;
grant execute on function public.usage_report(int) to authenticated;

-- The privacy page promises live SOS positions are deleted after 24 hours.
-- Until now they were only hidden.
create extension if not exists pg_cron;
select cron.schedule('yatra-cleanup', '*/15 * * * *', $$
  delete from public.api_hits where expires_at < now();
  delete from public.sos_tracks where updated_at < now() - interval '24 hours';
$$);
