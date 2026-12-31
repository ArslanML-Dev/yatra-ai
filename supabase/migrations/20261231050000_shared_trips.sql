-- A trip anyone with its link can open: friends say yes or no, the maker splits the cost, and after the trip we ask how it went.

create or replace function public.trip_read(p_key text, p_id uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform private.must_be_site(p_key);
  return (select jsonb_build_object('id', t.id, 'plan', t.plan, 'split', t.split, 'over', t.ends_on <= (now() at time zone 'Asia/Kolkata')::date, 'went', t.went,
    'votes', (select coalesce(jsonb_agg(jsonb_build_object('name', name, 'yes', yes) order by at), '[]'::jsonb) from bot_votes where trip_id = t.id))
    from bot_trips t where id = p_id and plan is not null);
end;
$$;
create or replace function public.trip_vote(p_key text, p_id uuid, p_name text, p_yes boolean) returns text language plpgsql security definer set search_path = public as $$
begin
  perform private.must_be_site(p_key);
  p_name := private.pick_tidy(p_name);
  if length(p_name) not between 1 and 24 or not private.pick_text_ok(p_name) then return 'text'; end if;
  if not exists (select 1 from bot_trips where id = p_id and plan is not null) then return 'gone'; end if;
  if (select count(*) from bot_votes where trip_id = p_id) >= 30 and not exists (select 1 from bot_votes where trip_id = p_id and name = p_name) then return 'full'; end if;
  insert into bot_votes (trip_id, name, yes) values (p_id, p_name, p_yes) on conflict (trip_id, name) do update set yes = excluded.yes, at = now();
  return 'ok';
end;
$$;
-- Only the maker: a friend could otherwise swap in another UPI ID.
create or replace function public.trip_split(p_key text, p_id uuid, p_owner text, p_split jsonb) returns boolean language plpgsql security definer set search_path = public as $$
begin
  perform private.must_be_site(p_key);
  if length(p_split::text) > 2000 then return false; end if;
  update bot_trips set split = p_split where id = p_id and owner_hash = sha256(convert_to(p_owner, 'UTF8'));
  return found;
end;
$$;
-- The three questions after a trip, from the maker's phone or from WhatsApp. Null leaves an answer as it was.
create or replace function public.trip_after(p_key text, p_id uuid, p_owner text, p_who text, p_went boolean, p_rating int, p_note text) returns boolean language plpgsql security definer set search_path = public as $$
begin
  perform private.must_be_site(p_key);
  update bot_trips set went = coalesce(p_went, went), rating = coalesce(p_rating, rating), note = coalesce(left(private.pick_tidy(p_note), 300), note)
    where id = p_id and (owner_hash = sha256(convert_to(p_owner, 'UTF8')) or who = p_who);
  return found;
end;
$$;
do $$ declare f text; begin
  foreach f in array array['trip_read(text, uuid)', 'trip_vote(text, uuid, text, boolean)', 'trip_split(text, uuid, text, jsonb)', 'trip_after(text, uuid, text, text, boolean, int, text)'] loop
    execute 'revoke all on function public.' || f || ' from public, authenticated';
    execute 'grant execute on function public.' || f || ' to anon';
  end loop;
end $$;
