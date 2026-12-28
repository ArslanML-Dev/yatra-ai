-- Traveller picks: places, food, stays and shops that travellers add.
-- 1. The owner checks each new pick once, for safety. It then shows as new.
-- 2. Likes and reviews decide the rest: past the bar in private.pick_bar() it
--    joins the main listings, and leaves them again if support drops.
-- The public key can reach these functions directly, so every rule is here
-- and not only in the website's own server.

-- Where picks are accepted. A new city is one more row here.
create table public.traveller_pick_cities (
  id text primary key,
  name text not null,
  region text not null, -- the state or union territory
  south double precision not null, north double precision not null,
  west double precision not null, east double precision not null
);
insert into public.traveller_pick_cities values ('lucknow', 'Lucknow', 'Uttar Pradesh', 26.6, 27.1, 80.65, 81.25);

create table public.traveller_picks (
  id uuid primary key default gen_random_uuid(),
  who uuid not null, -- the account's sync key; never sent to anyone
  kind text not null check (kind in ('food', 'place', 'stay', 'shop')),
  name text not null check (length(name) between 3 and 60),
  why text not null check (length(why) between 20 and 400),
  area text not null default '' check (length(area) <= 60),
  city text not null references public.traveller_pick_cities, -- worked out from the pin
  lat double precision not null,
  lng double precision not null,
  by_name text not null default '' check (length(by_name) <= 24),
  own boolean not null default false, -- added by someone who owns or works there
  state text not null default 'waiting' check (state in ('waiting', 'live', 'removed')),
  photo_sha bytea not null unique,
  created_at timestamptz not null default now(),
  changed_at timestamptz not null default now()
);
create index traveller_picks_state on public.traveller_picks (state, created_at desc);
create index traveller_picks_city on public.traveller_picks (city);
create index traveller_picks_who on public.traveller_picks (who, created_at desc);

-- Apart from the text, so lists never read pictures.
create table public.traveller_pick_photos (
  pick_id uuid primary key references public.traveller_picks on delete cascade,
  jpeg bytea not null check (length(jpeg) <= 153600)
);
alter table public.traveller_pick_photos alter column jpeg set storage external; -- a JPEG does not compress again

create table public.traveller_pick_likes (
  pick_id uuid not null references public.traveller_picks on delete cascade,
  who uuid not null,
  at timestamptz not null default now(),
  primary key (pick_id, who)
);
create index traveller_pick_likes_who on public.traveller_pick_likes (who, at desc);

create table public.traveller_pick_reviews (
  id uuid primary key default gen_random_uuid(),
  pick_id uuid not null references public.traveller_picks on delete cascade,
  who uuid not null,
  stars smallint not null check (stars between 1 and 5),
  words text not null check (length(words) between 10 and 400),
  by_name text not null default '' check (length(by_name) <= 24),
  hidden boolean not null default false,
  at timestamptz not null default now(),
  unique (pick_id, who)
);
create index traveller_pick_reviews_who on public.traveller_pick_reviews (who, at desc);

create table public.traveller_pick_reports (
  id bigint generated always as identity primary key,
  pick_id uuid not null references public.traveller_picks on delete cascade,
  review_id uuid references public.traveller_pick_reviews on delete cascade,
  who uuid not null,
  reason text not null check (reason in ('wrong', 'photo', 'person', 'rude', 'advert')),
  at timestamptz not null default now(),
  unique nulls not distinct (pick_id, review_id, who)
);
create index traveller_pick_reports_review on public.traveller_pick_reports (review_id);
create index traveller_pick_reports_who on public.traveller_pick_reports (who, at desc);

alter table public.traveller_pick_cities enable row level security;
alter table public.traveller_picks enable row level security;
alter table public.traveller_pick_photos enable row level security;
alter table public.traveller_pick_likes enable row level security;
alter table public.traveller_pick_reviews enable row level security;
alter table public.traveller_pick_reports enable row level security;
revoke all on public.traveller_pick_cities, public.traveller_picks, public.traveller_pick_photos, public.traveller_pick_likes,
  public.traveller_pick_reviews, public.traveller_pick_reports from anon, authenticated;

-- The bar for joining the main listings. Change it here only.
create or replace function private.pick_bar() returns table (likes int, reviews int, stars numeric)
language sql immutable set search_path = '' as $$ select 5, 3, 4.0 $$;

-- Whose support counts: an account opened with Google or a confirmed email, at
-- least a day ago. Usernames are free to make, so they can like but not count.
create or replace function private.pick_voice(p_who uuid) returns boolean language sql stable set search_path = public as $$
  select exists (select 1 from traveller_auth_links where sync_key = p_who and created_at < now() - interval '1 day');
$$;

-- No links, handles or phone numbers: they are how adverts and private details get in.
create or replace function private.pick_text_ok(p text) returns boolean language sql immutable set search_path = '' as $$
  select p !~* '(https?:|www\.|[a-z0-9]\.(com|in|net|org|co|me|shop|app)\M|@)'
    and regexp_replace(p, '[\s().+-]', '', 'g') !~ '[0-9]{10}';
$$;

create or replace function private.pick_tidy(p text) returns text language sql immutable set search_path = '' as $$
  select btrim(regexp_replace(regexp_replace(coalesce(p, ''), '[[:cntrl:]]', ' ', 'g'), '\s+', ' ', 'g'));
$$;

-- One pick as anyone may see it, with its support counted now.
create or replace function private.pick_card(p public.traveller_picks) returns jsonb language sql stable set search_path = public as $$
  select jsonb_build_object(
    'id', p.id, 'kind', p.kind, 'name', p.name, 'why', p.why, 'area', p.area, 'cityId', c.id, 'city', c.name, 'region', c.region, 'lat', p.lat, 'lng', p.lng,
    'by', p.by_name, 'own', p.own, 'on', (p.created_at at time zone 'Asia/Kolkata')::date,
    'likes', l.everyone, 'reviews', r.everyone, 'stars', r.stars,
    'counted', jsonb_build_object('likes', l.counted, 'reviews', r.counted),
    'bar', jsonb_build_object('likes', b.likes, 'reviews', b.reviews),
    'listed', p.state = 'live' and l.counted >= b.likes and r.counted >= b.reviews and r.counted_stars >= b.stars)
  from private.pick_bar() b, (select * from traveller_pick_cities where id = p.city) c,
    (select count(*) as everyone, count(*) filter (where private.pick_voice(who)) as counted
      from traveller_pick_likes where pick_id = p.id) l,
    (select count(*) as everyone, round(avg(stars), 1) as stars,
      count(*) filter (where private.pick_voice(who)) as counted, avg(stars) filter (where private.pick_voice(who)) as counted_stars
      from traveller_pick_reviews where pick_id = p.id and not hidden) r;
$$;

-- Everything on show: the newest 300.
create or replace function public.picks_list() returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(private.pick_card(p) order by p.created_at desc), '[]'::jsonb)
  from (select * from traveller_picks where state = 'live' order by created_at desc limit 300) p;
$$;

-- One pick on show, with its newest reviews.
create or replace function public.picks_read(p_id uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select private.pick_card(p) || jsonb_build_object('said', (
    select coalesce(jsonb_agg(jsonb_build_object('id', id, 'stars', stars, 'words', words, 'by', by_name, 'on', (at at time zone 'Asia/Kolkata')::date) order by at desc), '[]'::jsonb)
    from (select * from traveller_pick_reviews where pick_id = p.id and not hidden order by at desc limit 50) r))
  from traveller_picks p where p.id = p_id and p.state = 'live';
$$;

-- The picture, as base64. Before the check, only the person who added it can load it.
create or replace function public.picks_photo(p_id uuid, p_token text) returns text language plpgsql security definer set search_path = public as $$
declare
  p traveller_picks%rowtype;
begin
  select * into p from traveller_picks where id = p_id;
  if not found or p.state = 'removed' then return null; end if;
  if p.state <> 'live' and (p_token is null or p.who is distinct from (private.find_session(p_token)).sync_key) then return null; end if;
  return (select encode(jpeg, 'base64') from traveller_pick_photos where pick_id = p_id);
end;
$$;

-- What this account has added, liked and reviewed. Null when signed out.
create or replace function public.picks_mine(p_token text) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  me uuid := (private.find_session(p_token)).sync_key;
begin
  if me is null then return null; end if;
  return jsonb_build_object(
    'added', (select coalesce(jsonb_agg(private.pick_card(p) || jsonb_build_object('state', p.state) order by p.created_at desc), '[]'::jsonb) from traveller_picks p where who = me),
    'liked', (select coalesce(jsonb_agg(pick_id), '[]'::jsonb) from traveller_pick_likes where who = me),
    'reviews', (select coalesce(jsonb_agg(jsonb_build_object('pick', pick_id, 'id', id, 'stars', stars, 'words', words, 'hidden', hidden)), '[]'::jsonb) from traveller_pick_reviews where who = me));
end;
$$;

-- { id } or { error }: signed-out, text, photo, same-photo, area, many, full.
create or replace function public.picks_add(p_token text, p_kind text, p_name text, p_why text, p_area text, p_lat double precision, p_lng double precision,
  p_by text, p_own boolean, p_photo text) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  me uuid := (private.find_session(p_token)).sync_key;
  pic bytea;
  town text;
  fresh uuid;
begin
  if me is null then return jsonb_build_object('error', 'signed-out'); end if;
  p_name := private.pick_tidy(p_name); p_why := private.pick_tidy(p_why); p_area := private.pick_tidy(p_area); p_by := private.pick_tidy(p_by);
  if p_kind is null or p_kind not in ('food', 'place', 'stay', 'shop') or length(p_name) not between 3 and 60 or length(p_why) not between 20 and 400 or length(p_area) > 60 or length(p_by) > 24
    or not (private.pick_text_ok(p_name) and private.pick_text_ok(p_why) and private.pick_text_ok(p_area) and private.pick_text_ok(p_by)) then
    return jsonb_build_object('error', 'text');
  end if;
  select id into town from traveller_pick_cities where p_lat between south and north and p_lng between west and east order by (north - south) * (east - west) limit 1;
  if town is null then return jsonb_build_object('error', 'area'); end if;
  if coalesce(length(p_photo), 0) not between 1000 and 210000 then return jsonb_build_object('error', 'photo'); end if;
  begin
    pic := decode(p_photo, 'base64');
  exception when others then
    return jsonb_build_object('error', 'photo');
  end;
  -- A JPEG without the hidden camera details, which can hold a home address.
  if length(pic) > 153600 or substr(pic, 1, 3) <> '\xffd8ff' or position('\x457869660000'::bytea in pic) > 0 then return jsonb_build_object('error', 'photo'); end if;

  perform pg_advisory_xact_lock(8427002); -- one at a time, so the counts below hold
  if (select count(*) from traveller_picks where who = me and created_at > now() - interval '1 day') >= 3 then return jsonb_build_object('error', 'many'); end if;
  if (select count(*) from traveller_picks where state = 'waiting') >= 100 or (select count(*) from traveller_pick_photos) >= 1500 then
    return jsonb_build_object('error', 'full');
  end if;
  insert into traveller_picks (who, kind, name, why, area, city, lat, lng, by_name, own, photo_sha)
  values (me, p_kind, p_name, p_why, p_area, town, round(p_lat::numeric, 5), round(p_lng::numeric, 5), p_by, coalesce(p_own, false), sha256(pic))
  on conflict (photo_sha) do nothing returning id into fresh;
  if fresh is null then return jsonb_build_object('error', 'same-photo'); end if;
  insert into traveller_pick_photos values (fresh, pic);
  return jsonb_build_object('id', fresh);
end;
$$;

-- Takes back a pick this account added, with its picture, likes and reviews.
create or replace function public.picks_take_back(p_token text, p_id uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  me uuid := (private.find_session(p_token)).sync_key;
begin
  if me is null then return jsonb_build_object('error', 'signed-out'); end if;
  delete from traveller_picks where id = p_id and who = me and state <> 'removed';
  return '{}'::jsonb;
end;
$$;

-- One like per account, never for your own pick.
create or replace function public.picks_like(p_token text, p_id uuid, p_on boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  me uuid := (private.find_session(p_token)).sync_key;
  p traveller_picks%rowtype;
begin
  if me is null then return jsonb_build_object('error', 'signed-out'); end if;
  select * into p from traveller_picks where id = p_id and state = 'live';
  if not found then return jsonb_build_object('error', 'gone'); end if;
  if p.who = me then return jsonb_build_object('error', 'own'); end if;
  if p_on then
    if (select count(*) from traveller_pick_likes where who = me and at > now() - interval '1 day') >= 60 then return jsonb_build_object('error', 'many'); end if;
    insert into traveller_pick_likes (pick_id, who) values (p_id, me) on conflict do nothing;
  else
    delete from traveller_pick_likes where pick_id = p_id and who = me;
  end if;
  return private.pick_card(p);
end;
$$;

-- One review per account; sending another replaces it, and no stars takes it back.
create or replace function public.picks_review(p_token text, p_id uuid, p_stars int, p_words text, p_by text) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  me uuid := (private.find_session(p_token)).sync_key;
  p traveller_picks%rowtype;
begin
  if me is null then return jsonb_build_object('error', 'signed-out'); end if;
  if p_stars is null then
    -- A hidden review stays, or taking it back and writing again would undo the check.
    delete from traveller_pick_reviews where pick_id = p_id and who = me and not hidden;
    return '{}'::jsonb;
  end if;
  select * into p from traveller_picks where id = p_id and state = 'live';
  if not found then return jsonb_build_object('error', 'gone'); end if;
  if p.who = me then return jsonb_build_object('error', 'own'); end if;
  p_words := private.pick_tidy(p_words); p_by := private.pick_tidy(p_by);
  if p_stars not between 1 and 5 or length(p_words) not between 10 and 400 or length(p_by) > 24 or not (private.pick_text_ok(p_words) and private.pick_text_ok(p_by)) then
    return jsonb_build_object('error', 'text');
  end if;
  if (select count(*) from traveller_pick_reviews where who = me and at > now() - interval '1 day') >= 10 then return jsonb_build_object('error', 'many'); end if;
  insert into traveller_pick_reviews (pick_id, who, stars, words, by_name) values (p_id, me, p_stars, p_words, p_by)
  on conflict (pick_id, who) do update set stars = excluded.stars, words = excluded.words, by_name = excluded.by_name, at = now();
  return '{}'::jsonb;
end;
$$;

-- Three reports from accounts that count take it off show until the owner looks.
create or replace function public.picks_report(p_token text, p_id uuid, p_review uuid, p_reason text) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  me uuid := (private.find_session(p_token)).sync_key;
  n int;
begin
  if me is null then return jsonb_build_object('error', 'signed-out'); end if;
  if p_reason is null or p_reason not in ('wrong', 'photo', 'person', 'rude', 'advert') then return jsonb_build_object('error', 'text'); end if;
  if not exists (select 1 from traveller_picks where id = p_id and state = 'live')
    or (p_review is not null and not exists (select 1 from traveller_pick_reviews where id = p_review and pick_id = p_id)) then
    return jsonb_build_object('error', 'gone');
  end if;
  if (select count(*) from traveller_pick_reports where who = me and at > now() - interval '1 day') >= 10 then return jsonb_build_object('error', 'many'); end if;
  insert into traveller_pick_reports (pick_id, review_id, who, reason) values (p_id, p_review, me, p_reason) on conflict do nothing;
  select count(*) into n from traveller_pick_reports where pick_id = p_id and review_id is not distinct from p_review and private.pick_voice(who);
  if n >= 3 then
    if p_review is null then update traveller_picks set state = 'waiting', changed_at = now() where id = p_id;
    else update traveller_pick_reviews set hidden = true where id = p_review; end if;
  end if;
  return '{}'::jsonb;
end;
$$;

create or replace function private.must_be_owner() returns void language plpgsql stable set search_path = public as $$
begin
  if not exists (select 1 from usage_admins where auth_user_id = auth.uid()) then raise exception 'not_admin'; end if;
end;
$$;

-- For the owner: picks to check or reported (with pictures), reported reviews, and all that is on show.
create or replace function public.picks_queue() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform private.must_be_owner();
  return jsonb_build_object(
    'waiting', (select count(*) from traveller_picks where state = 'waiting'),
    'picks', (select coalesce(jsonb_agg(private.pick_card(p) || jsonb_build_object('state', p.state,
        'photo', (select encode(jpeg, 'base64') from traveller_pick_photos where pick_id = p.id),
        'reports', (select coalesce(jsonb_agg(reason), '[]'::jsonb) from traveller_pick_reports where pick_id = p.id and review_id is null)) order by p.created_at), '[]'::jsonb)
      from (select * from traveller_picks k where state = 'waiting'
          or (state = 'live' and exists (select 1 from traveller_pick_reports where pick_id = k.id and review_id is null))
        order by created_at limit 10) p),
    'reviews', (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'pick', r.pick_id, 'name', p.name, 'stars', r.stars, 'words', r.words, 'by', r.by_name, 'hidden', r.hidden,
        'reports', (select jsonb_agg(reason) from traveller_pick_reports where review_id = r.id))), '[]'::jsonb)
      from traveller_pick_reviews r join traveller_picks p on p.id = r.pick_id
      where exists (select 1 from traveller_pick_reports where review_id = r.id)),
    'live', public.picks_list());
end;
$$;

-- Keeps or removes a pick, or one review. Keeping clears its reports.
create or replace function public.picks_decide(p_id uuid, p_review uuid, p_keep boolean) returns void language plpgsql security definer set search_path = public as $$
begin
  perform private.must_be_owner();
  if p_review is not null then
    update traveller_pick_reviews set hidden = not p_keep where id = p_review and pick_id = p_id;
    delete from traveller_pick_reports where review_id = p_review;
    return;
  end if;
  update traveller_picks set state = case when p_keep then 'live' else 'removed' end, changed_at = now() where id = p_id and state <> 'removed';
  delete from traveller_pick_reports where pick_id = p_id and review_id is null;
  if not p_keep then delete from traveller_pick_photos where pick_id = p_id; end if;
end;
$$;

revoke all on function private.pick_bar(), private.pick_voice(uuid), private.pick_text_ok(text), private.pick_tidy(text),
  private.pick_card(public.traveller_picks), private.must_be_owner() from public, anon, authenticated;
revoke all on function public.picks_list(), public.picks_read(uuid), public.picks_photo(uuid, text), public.picks_mine(text),
  public.picks_add(text, text, text, text, text, double precision, double precision, text, boolean, text), public.picks_take_back(text, uuid),
  public.picks_like(text, uuid, boolean), public.picks_review(text, uuid, int, text, text), public.picks_report(text, uuid, uuid, text),
  public.picks_queue(), public.picks_decide(uuid, uuid, boolean) from public, anon, authenticated;
grant execute on function public.picks_list(), public.picks_read(uuid), public.picks_photo(uuid, text), public.picks_mine(text),
  public.picks_add(text, text, text, text, text, double precision, double precision, text, boolean, text), public.picks_take_back(text, uuid),
  public.picks_like(text, uuid, boolean), public.picks_review(text, uuid, int, text, text), public.picks_report(text, uuid, uuid, text) to anon;
grant execute on function public.picks_queue(), public.picks_decide(uuid, uuid, boolean) to authenticated;

-- A removed pick keeps its text for 30 days, so the person who added it can see what happened.
select cron.schedule('yatra-picks-cleanup', '20 21 * * *', $$
  delete from public.traveller_picks where state = 'removed' and changed_at < now() - interval '30 days';
$$);
