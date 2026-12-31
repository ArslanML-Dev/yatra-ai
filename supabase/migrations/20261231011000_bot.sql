-- The one-sentence bot: limits, saved trips and deleting everything about a person.
-- Every function needs the site's key, so nobody can call them with the public key alone.

-- 'ok', 'day' (used up today) or 'month' (this month's free trip is used and none is paid for). p_free null means trips are free.
create or replace function public.bot_take(p_key text, p_who text, p_channel text, p_day_max int, p_free int) returns text language plpgsql security definer set search_path = public as $$
declare
  today date := (now() at time zone 'Asia/Kolkata')::date;
  p bot_people%rowtype;
begin
  perform private.must_be_site(p_key);
  insert into bot_people (who, channel, day, month) values (p_who, p_channel, today, to_char(today, 'YYYY-MM')) on conflict (who) do nothing;
  update bot_people set messages = messages + 1, last_at = now(),
    used = case when day = today then used else 0 end, day = today,
    trips = case when month = to_char(today, 'YYYY-MM') then trips else 0 end, month = to_char(today, 'YYYY-MM')
    where who = p_who returning * into p;
  if p.used >= p_day_max then return 'day'; end if;
  if p_free is not null and p.trips >= p_free and not exists (select 1 from payments where who = p_who and kind = 'pro' and state = 'paid') then return 'month'; end if;
  update bot_people set used = used + 1 where who = p_who;
  return 'ok';
end;
$$;

create or replace function public.bot_save(p_key text, p_who text, p_channel text, p_title text, p_cities text[], p_plan jsonb, p_owner text, p_phone text, p_ends date, p_free int)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  fresh uuid;
  credit uuid;
begin
  perform private.must_be_site(p_key);
  if length(p_plan::text) > 60000 then raise exception 'too_big'; end if;
  if p_free is not null and (select trips from bot_people where who = p_who) >= p_free then
    select id into credit from payments where who = p_who and kind = 'pro' and state = 'paid' order by created_at limit 1 for update;
    update payments set state = 'settled', changed_at = now() where id = credit;
  end if;
  update bot_people set trips = trips + 1, unclear = 0 where who = p_who;
  insert into bot_trips (who, owner_hash, channel, title, cities, plan, paid, phone, ends_on)
  values (p_who, sha256(convert_to(p_owner, 'UTF8')), p_channel, p_title, p_cities, p_plan, credit is not null, p_phone, p_ends) returning id into fresh;
  return fresh;
end;
$$;

-- How many times in a row this person's message made no sense.
create or replace function public.bot_unclear(p_key text, p_who text, p_yes boolean) returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  perform private.must_be_site(p_key);
  update bot_people set unclear = case when p_yes then unclear + 1 else 0 end where who = p_who returning unclear into n;
  return coalesce(n, 0);
end;
$$;

-- "Delete my data". Payments stay, without the person, because the law asks for the books.
create or replace function public.bot_forget(p_key text, p_who text) returns void language plpgsql security definer set search_path = public as $$
begin
  perform private.must_be_site(p_key);
  delete from bot_trips where who = p_who;
  delete from bot_queue where who = p_who;
  delete from bot_people where who = p_who;
  update payments set who = null where who = p_who;
end;
$$;

do $$ declare f text; begin
  foreach f in array array['bot_take(text, text, text, int, int)', 'bot_save(text, text, text, text, text[], jsonb, text, text, date, int)', 'bot_unclear(text, text, boolean)', 'bot_forget(text, text)'] loop
    execute 'revoke all on function public.' || f || ' from public, authenticated';
    execute 'grant execute on function public.' || f || ' to anon';
  end loop;
end $$;
