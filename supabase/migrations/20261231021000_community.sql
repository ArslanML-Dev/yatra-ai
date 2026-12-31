-- Community rules: five likes verify a place, three "not worth it" hide it, and people earn a level.
-- Also price, seasons and a second photo on each place, and 60 cities instead of one.

insert into public.traveller_pick_cities values
  ('agra', 'Agra', 'Uttar Pradesh', 26.93, 27.43, 77.74, 78.28),
  ('varanasi', 'Varanasi', 'Uttar Pradesh', 25.07, 25.57, 82.72, 83.26),
  ('ayodhya', 'Ayodhya', 'Uttar Pradesh', 26.55, 27.05, 81.93, 82.47),
  ('prayagraj', 'Prayagraj', 'Uttar Pradesh', 25.19, 25.69, 81.58, 82.12),
  ('kanpur', 'Kanpur', 'Uttar Pradesh', 26.20, 26.70, 80.06, 80.60),
  ('mathura', 'Mathura', 'Uttar Pradesh', 27.25, 27.75, 77.41, 77.95),
  ('jhansi', 'Jhansi', 'Uttar Pradesh', 25.20, 25.70, 78.30, 78.84),
  ('delhi', 'Delhi', 'Delhi', 28.38, 28.88, 76.95, 77.49),
  ('jaipur', 'Jaipur', 'Rajasthan', 26.66, 27.16, 75.52, 76.06),
  ('udaipur', 'Udaipur', 'Rajasthan', 24.33, 24.83, 73.44, 73.98),
  ('jodhpur', 'Jodhpur', 'Rajasthan', 26.02, 26.52, 72.75, 73.29),
  ('jaisalmer', 'Jaisalmer', 'Rajasthan', 26.67, 27.17, 70.64, 71.18),
  ('pushkar', 'Pushkar', 'Rajasthan', 26.24, 26.74, 74.28, 74.82),
  ('bikaner', 'Bikaner', 'Rajasthan', 27.77, 28.27, 73.04, 73.58),
  ('amritsar', 'Amritsar', 'Punjab', 31.38, 31.88, 74.60, 75.14),
  ('chandigarh', 'Chandigarh', 'Chandigarh', 30.48, 30.98, 76.51, 77.05),
  ('rishikesh', 'Rishikesh', 'Uttarakhand', 29.84, 30.34, 78.00, 78.54),
  ('haridwar', 'Haridwar', 'Uttarakhand', 29.70, 30.20, 77.89, 78.43),
  ('dehradun', 'Dehradun', 'Uttarakhand', 30.07, 30.57, 77.76, 78.30),
  ('nainital', 'Nainital', 'Uttarakhand', 29.13, 29.63, 79.19, 79.73),
  ('shimla', 'Shimla', 'Himachal Pradesh', 30.85, 31.35, 76.90, 77.44),
  ('manali', 'Manali', 'Himachal Pradesh', 31.99, 32.49, 76.92, 77.46),
  ('srinagar', 'Srinagar', 'Jammu and Kashmir', 33.83, 34.33, 74.53, 75.07),
  ('leh', 'Leh', 'Ladakh', 33.90, 34.40, 77.31, 77.85),
  ('mumbai', 'Mumbai', 'Maharashtra', 18.78, 19.28, 72.59, 73.13),
  ('pune', 'Pune', 'Maharashtra', 18.27, 18.77, 73.59, 74.13),
  ('nashik', 'Nashik', 'Maharashtra', 19.75, 20.25, 73.52, 74.06),
  ('aurangabad', 'Chhatrapati Sambhajinagar', 'Maharashtra', 19.63, 20.13, 75.07, 75.61),
  ('goa', 'Goa', 'Goa', 15.15, 15.65, 73.68, 74.22),
  ('ahmedabad', 'Ahmedabad', 'Gujarat', 22.77, 23.27, 72.30, 72.84),
  ('bhuj', 'Bhuj', 'Gujarat', 22.99, 23.49, 69.40, 69.94),
  ('bhopal', 'Bhopal', 'Madhya Pradesh', 23.01, 23.51, 77.14, 77.68),
  ('indore', 'Indore', 'Madhya Pradesh', 22.47, 22.97, 75.59, 76.13),
  ('gwalior', 'Gwalior', 'Madhya Pradesh', 25.97, 26.47, 77.91, 78.45),
  ('khajuraho', 'Khajuraho', 'Madhya Pradesh', 24.58, 25.08, 79.65, 80.19),
  ('orchha', 'Orchha', 'Madhya Pradesh', 25.10, 25.60, 78.37, 78.91),
  ('patna', 'Patna', 'Bihar', 25.35, 25.85, 84.86, 85.40),
  ('gaya', 'Gaya', 'Bihar', 24.50, 25.00, 84.73, 85.27),
  ('ranchi', 'Ranchi', 'Jharkhand', 23.10, 23.60, 85.05, 85.59),
  ('kolkata', 'Kolkata', 'West Bengal', 22.32, 22.82, 88.09, 88.63),
  ('darjeeling', 'Darjeeling', 'West Bengal', 26.79, 27.29, 87.99, 88.53),
  ('gangtok', 'Gangtok', 'Sikkim', 27.08, 27.58, 88.34, 88.88),
  ('guwahati', 'Guwahati', 'Assam', 25.91, 26.41, 91.48, 92.02),
  ('shillong', 'Shillong', 'Meghalaya', 25.32, 25.82, 91.61, 92.15),
  ('bhubaneswar', 'Bhubaneswar', 'Odisha', 20.03, 20.53, 85.55, 86.09),
  ('puri', 'Puri', 'Odisha', 19.56, 20.06, 85.56, 86.10),
  ('hyderabad', 'Hyderabad', 'Telangana', 17.15, 17.65, 78.20, 78.74),
  ('visakhapatnam', 'Visakhapatnam', 'Andhra Pradesh', 17.46, 17.96, 83.01, 83.55),
  ('tirupati', 'Tirupati', 'Andhra Pradesh', 13.38, 13.88, 79.15, 79.69),
  ('bengaluru', 'Bengaluru', 'Karnataka', 12.72, 13.22, 77.32, 77.86),
  ('mysuru', 'Mysuru', 'Karnataka', 12.05, 12.55, 76.38, 76.92),
  ('hampi', 'Hampi', 'Karnataka', 15.08, 15.58, 76.19, 76.73),
  ('chennai', 'Chennai', 'Tamil Nadu', 12.81, 13.31, 79.98, 80.52),
  ('madurai', 'Madurai', 'Tamil Nadu', 9.67, 10.17, 77.85, 78.39),
  ('thanjavur', 'Thanjavur', 'Tamil Nadu', 10.54, 11.04, 78.87, 79.41),
  ('puducherry', 'Puducherry', 'Puducherry', 11.68, 12.18, 79.55, 80.09),
  ('kochi', 'Kochi', 'Kerala', 9.71, 10.21, 76.00, 76.54),
  ('thiruvananthapuram', 'Thiruvananthapuram', 'Kerala', 8.26, 8.76, 76.68, 77.22),
  ('munnar', 'Munnar', 'Kerala', 9.84, 10.34, 76.79, 77.33);

alter table public.traveller_picks
  add column price text not null default '' check (length(price) <= 40),
  add column seasons text[] not null default '{}',
  add column festival text not null default '' check (length(festival) <= 40),
  add column photos smallint not null default 1,
  add column was_live boolean not null default false;
update public.traveller_picks set was_live = true where state = 'live';
alter table public.traveller_pick_photos add column jpeg2 bytea check (length(jpeg2) <= 153600);
alter table public.traveller_pick_photos alter column jpeg2 set storage external;

create table public.traveller_pick_downs (
  pick_id uuid not null references public.traveller_picks on delete cascade,
  who uuid not null, at timestamptz not null default now(), primary key (pick_id, who)
);
create index traveller_pick_downs_who on public.traveller_pick_downs (who);
alter table public.traveller_pick_downs enable row level security;
revoke all on public.traveller_pick_downs from anon, authenticated;

create or replace function private.pick_bar() returns table (likes int, reviews int, stars numeric)
language sql immutable set search_path = '' as $$ select 5, 0, 4.0 $$;

-- A JPEG without the hidden camera details, which can hold a home address.
create or replace function private.pick_photo_ok(p bytea) returns boolean language sql immutable set search_path = '' as $$
  select length(p) <= 153600 and substr(p, 1, 3) = '\xffd8ff' and position('\x457869660000'::bytea in p) = 0;
$$;

-- 5 for a place on show, 1 for each like it gets, 1 for each review written. 10 is an Explorer, 50 a Guide, 200 a Legend.
create or replace function private.pick_points(p_who uuid) returns int language sql stable set search_path = public as $$
  select (5 * (select count(*) from traveller_picks where who = p_who and state = 'live')
    + (select count(*) from traveller_pick_likes l join traveller_picks p on p.id = l.pick_id where p.who = p_who and p.state = 'live')
    + (select count(*) from traveller_pick_reviews where who = p_who and not hidden))::int;
$$;

create or replace function private.pick_card(p public.traveller_picks) returns jsonb language sql stable set search_path = public as $$
  select jsonb_build_object(
    'id', p.id, 'kind', p.kind, 'name', p.name, 'why', p.why, 'area', p.area, 'cityId', c.id, 'city', c.name, 'region', c.region, 'lat', p.lat, 'lng', p.lng,
    'by', p.by_name, 'price', p.price, 'seasons', to_jsonb(p.seasons), 'festival', p.festival, 'photos', p.photos, 'downs', (select count(*) from traveller_pick_downs where pick_id = p.id), 'own', p.own, 'on', (p.created_at at time zone 'Asia/Kolkata')::date,
    'likes', l.everyone, 'reviews', r.everyone, 'stars', r.stars,
    'counted', jsonb_build_object('likes', l.counted, 'reviews', r.counted),
    'bar', jsonb_build_object('likes', b.likes, 'reviews', b.reviews),
    'listed', p.state = 'live' and l.counted >= b.likes and r.counted >= b.reviews and coalesce(r.counted_stars, b.stars) >= b.stars)
  from private.pick_bar() b, (select * from traveller_pick_cities where id = p.city) c,
    (select count(*) as everyone, count(*) filter (where private.pick_voice(who)) as counted
      from traveller_pick_likes where pick_id = p.id) l,
    (select count(*) as everyone, round(avg(stars), 1) as stars,
      count(*) filter (where private.pick_voice(who)) as counted, avg(stars) filter (where private.pick_voice(who)) as counted_stars
      from traveller_pick_reviews where pick_id = p.id and not hidden) r;
$$;

create or replace function public.picks_read(p_id uuid) returns jsonb language sql stable security definer set search_path = public as $$
  select private.pick_card(p) || jsonb_build_object('said', (
    select coalesce(jsonb_agg(jsonb_build_object('id', id, 'stars', stars, 'words', words, 'by', by_name, 'on', (at at time zone 'Asia/Kolkata')::date) order by at desc), '[]'::jsonb)
    from (select * from traveller_pick_reviews where pick_id = p.id and not hidden order by at desc limit 50) r))
  || jsonb_build_object('points', private.pick_points(p.who))
  from traveller_picks p where p.id = p_id and p.state = 'live'
  union all
  -- It was on show, and travellers or reports took it off until someone looks.
  select jsonb_build_object('underReview', true, 'name', p.name) from traveller_picks p where p.id = p_id and p.state = 'waiting' and p.was_live;
$$;

drop function public.picks_photo(uuid, text);
create or replace function public.picks_photo(p_id uuid, p_token text, p_n int default 1) returns text language plpgsql security definer set search_path = public as $$
declare
  p traveller_picks%rowtype;
begin
  select * into p from traveller_picks where id = p_id;
  if not found or p.state = 'removed' then return null; end if;
  if p.state <> 'live' and (p_token is null or p.who is distinct from (private.find_session(p_token)).sync_key) then return null; end if;
  return (select encode(case when p_n = 2 then jpeg2 else jpeg end, 'base64') from traveller_pick_photos where pick_id = p_id);
end;
$$;

create or replace function public.picks_mine(p_token text) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  me uuid := (private.find_session(p_token)).sync_key;
begin
  if me is null then return null; end if;
  return jsonb_build_object(
    'points', private.pick_points(me),
    'downs', (select coalesce(jsonb_agg(pick_id), '[]'::jsonb) from traveller_pick_downs where who = me),
    'added', (select coalesce(jsonb_agg(private.pick_card(p) || jsonb_build_object('state', p.state) order by p.created_at desc), '[]'::jsonb) from traveller_picks p where who = me),
    'liked', (select coalesce(jsonb_agg(pick_id), '[]'::jsonb) from traveller_pick_likes where who = me),
    'reviews', (select coalesce(jsonb_agg(jsonb_build_object('pick', pick_id, 'id', id, 'stars', stars, 'words', words, 'hidden', hidden)), '[]'::jsonb) from traveller_pick_reviews where who = me));
end;
$$;

drop function public.picks_add(text, text, text, text, text, double precision, double precision, text, boolean, text);
create or replace function public.picks_add(p_token text, p_kind text, p_name text, p_why text, p_area text, p_lat double precision, p_lng double precision,
  p_by text, p_own boolean, p_photo text, p_photo2 text, p_price text, p_seasons text[], p_festival text) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  me uuid := (private.find_session(p_token)).sync_key;
  pic bytea;
  pic2 bytea;
  town text;
  fresh uuid;
begin
  if me is null then return jsonb_build_object('error', 'signed-out'); end if;
  p_name := private.pick_tidy(p_name); p_why := private.pick_tidy(p_why); p_area := private.pick_tidy(p_area); p_by := private.pick_tidy(p_by); p_price := private.pick_tidy(p_price); p_festival := private.pick_tidy(p_festival);
  if p_kind is null or p_kind not in ('food', 'place', 'stay', 'shop') or length(p_name) not between 3 and 60 or length(p_why) not between 20 and 400 or length(p_area) > 60 or length(p_by) > 24 or length(p_price) > 40 or length(p_festival) > 40
    or not coalesce(p_seasons, '{}') <@ array['monsoon', 'winter', 'summer', 'closed-summer', 'weekends', 'festival']
    or not (private.pick_text_ok(p_name) and private.pick_text_ok(p_why) and private.pick_text_ok(p_area) and private.pick_text_ok(p_by) and private.pick_text_ok(p_price) and private.pick_text_ok(p_festival)) then
    return jsonb_build_object('error', 'text');
  end if;
  select id into town from traveller_pick_cities where p_lat between south and north and p_lng between west and east order by (north - south) * (east - west) limit 1;
  if town is null then return jsonb_build_object('error', 'area'); end if;
  if coalesce(length(p_photo), 0) not between 1000 and 210000 or coalesce(length(p_photo2), 0) not between 1000 and 210000 then return jsonb_build_object('error', 'photo'); end if;
  begin
    pic := decode(p_photo, 'base64');
    pic2 := decode(p_photo2, 'base64');
  exception when others then
    return jsonb_build_object('error', 'photo');
  end;
  -- A JPEG without the hidden camera details, which can hold a home address.
  if not (private.pick_photo_ok(pic) and private.pick_photo_ok(pic2)) or pic = pic2 then return jsonb_build_object('error', 'photo'); end if;

  perform pg_advisory_xact_lock(8427002); -- one at a time, so the counts below hold
  if (select count(*) from traveller_picks where who = me and created_at > now() - interval '7 days') >= 3 then return jsonb_build_object('error', 'many'); end if;
  -- From the fourth place on, earlier ones must have earned five likes that count.
  if (select count(*) from traveller_picks where who = me) >= 3 and (select count(*) from traveller_pick_likes l join traveller_picks p on p.id = l.pick_id where p.who = me and private.pick_voice(l.who)) < 5 then
    return jsonb_build_object('error', 'trust');
  end if;
  if (select count(*) from traveller_picks where state = 'waiting') >= 100 or (select count(*) from traveller_pick_photos) >= 750 then
    return jsonb_build_object('error', 'full');
  end if;
  insert into traveller_picks (who, kind, name, why, area, city, lat, lng, by_name, own, price, seasons, festival, photos, photo_sha)
  values (me, p_kind, p_name, p_why, p_area, town, round(p_lat::numeric, 5), round(p_lng::numeric, 5), p_by, coalesce(p_own, false), p_price, coalesce(p_seasons, '{}'), p_festival, 2, sha256(pic))
  on conflict (photo_sha) do nothing returning id into fresh;
  if fresh is null then return jsonb_build_object('error', 'same-photo'); end if;
  insert into traveller_pick_photos values (fresh, pic, pic2);
  return jsonb_build_object('id', fresh);
end;
$$;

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
    delete from traveller_pick_downs where pick_id = p_id and who = me;
  else
    delete from traveller_pick_likes where pick_id = p_id and who = me;
  end if;
  return private.pick_card(p);
end;
$$;

-- "Not worth it", one per account. Three that count take the place off show until the owner looks.
create or replace function public.picks_down(p_token text, p_id uuid, p_on boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  me uuid := (private.find_session(p_token)).sync_key;
  p traveller_picks%rowtype;
begin
  if me is null then return jsonb_build_object('error', 'signed-out'); end if;
  select * into p from traveller_picks where id = p_id and state = 'live';
  if not found then return jsonb_build_object('error', 'gone'); end if;
  if p.who = me then return jsonb_build_object('error', 'own'); end if;
  if not p_on then
    delete from traveller_pick_downs where pick_id = p_id and who = me;
    return private.pick_card(p);
  end if;
  if (select count(*) from traveller_pick_downs where who = me and at > now() - interval '1 day') >= 10 then return jsonb_build_object('error', 'many'); end if;
  insert into traveller_pick_downs (pick_id, who) values (p_id, me) on conflict do nothing;
  delete from traveller_pick_likes where pick_id = p_id and who = me;
  if (select count(*) from traveller_pick_downs where pick_id = p_id and private.pick_voice(who)) >= 3 then
    update traveller_picks set state = 'waiting', changed_at = now() where id = p_id;
  end if;
  return private.pick_card(p);
end;
$$;

create or replace function public.picks_decide(p_id uuid, p_review uuid, p_keep boolean) returns void language plpgsql security definer set search_path = public as $$
begin
  perform private.must_be_owner();
  if p_review is not null then
    update traveller_pick_reviews set hidden = not p_keep where id = p_review and pick_id = p_id;
    delete from traveller_pick_reports where review_id = p_review;
    return;
  end if;
  update traveller_picks set state = case when p_keep then 'live' else 'removed' end, was_live = was_live or p_keep, changed_at = now() where id = p_id and state <> 'removed';
  delete from traveller_pick_reports where pick_id = p_id and review_id is null;
  delete from traveller_pick_downs where pick_id = p_id;
  if not p_keep then delete from traveller_pick_photos where pick_id = p_id; end if;
end;
$$;

revoke all on function private.pick_photo_ok(bytea), private.pick_points(uuid) from public, anon, authenticated;
do $$ declare f text; begin
  foreach f in array array['picks_photo(uuid, text, int)', 'picks_down(text, uuid, boolean)',
    'picks_add(text, text, text, text, text, double precision, double precision, text, boolean, text, text, text, text[], text)'] loop
    execute 'revoke all on function public.' || f || ' from public, authenticated';
    execute 'grant execute on function public.' || f || ' to anon';
  end loop;
end $$;
