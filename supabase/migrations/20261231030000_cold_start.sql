-- The founder's fifty and ideas for the festival calendar.

-- Places Arslan has confirmed in person, and whether the badge has done its job: 50 places verified by travellers.
create or replace function public.founder_list() returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'places', (select coalesce(jsonb_agg(place_id), '[]'::jsonb) from founder_checks),
    'retired', (select count(*) from traveller_picks p where p.state = 'live'
      and (select count(*) from traveller_pick_likes where pick_id = p.id and private.pick_voice(who)) >= (select likes from private.pick_bar())) >= 50);
$$;
create or replace function public.founder_check(p_place text, p_on boolean) returns void language plpgsql security definer set search_path = public as $$
begin
  perform private.must_be_owner();
  if p_on then insert into founder_checks (place_id) values (p_place) on conflict do nothing;
  else delete from founder_checks where place_id = p_place; end if;
end;
$$;
create or replace function public.festival_idea(p_key text, p_name text, p_place text, p_dates text, p_about text) returns text language plpgsql security definer set search_path = public as $$
begin
  perform private.must_be_site(p_key);
  p_name := private.pick_tidy(p_name); p_place := private.pick_tidy(p_place); p_dates := private.pick_tidy(p_dates); p_about := private.pick_tidy(p_about);
  if length(p_name) not between 3 and 60 or length(p_place) not between 2 and 60 or length(p_dates) not between 3 and 60 or length(p_about) > 200
    or not private.pick_text_ok(p_name || ' ' || p_place || ' ' || p_about) then return 'text'; end if;
  if (select count(*) from festival_ideas) >= 500 then return 'full'; end if;
  insert into festival_ideas (name, place, dates, about) values (p_name, p_place, p_dates, p_about);
  return 'ok';
end;
$$;
revoke all on function public.founder_list(), public.founder_check(text, boolean), public.festival_idea(text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.founder_list(), public.festival_idea(text, text, text, text, text) to anon;
grant execute on function public.founder_check(text, boolean) to authenticated;
