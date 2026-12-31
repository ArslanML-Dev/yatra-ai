-- WhatsApp messages, the daily and weekly jobs, and the numbers on /about.

-- True the first time a message is seen. WhatsApp sends some twice.
create or replace function public.bot_first(p_key text, p_id text) returns boolean language plpgsql security definer set search_path = public as $$
begin
  perform private.must_be_site(p_key);
  insert into bot_seen (id) values (left(p_id, 200)) on conflict do nothing;
  return found;
end;
$$;

-- Trips asked for while the AI was down. Tried every 10 minutes, for up to an hour.
create or replace function public.queue_add(p_key text, p_who text, p_phone text, p_words text) returns void language plpgsql security definer set search_path = public as $$
begin
  perform private.must_be_site(p_key);
  if (select count(*) from bot_queue) < 500 and (select count(*) from bot_queue where who = p_who) < 3 then
    insert into bot_queue (who, phone, words) values (p_who, p_phone, left(p_words, 300));
  end if;
end;
$$;
create or replace function public.queue_due(p_key text) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  due jsonb;
begin
  perform private.must_be_site(p_key);
  delete from bot_queue where tries >= 6;
  with d as (select id from bot_queue where next_at <= now() order by id limit 5 for update skip locked),
    u as (update bot_queue q set next_at = now() + interval '10 minutes', tries = tries + 1 from d where q.id = d.id returning q.*)
    select coalesce(jsonb_agg(jsonb_build_object('id', id, 'phone', phone, 'words', words) order by id), '[]'::jsonb) into due from u;
  return due;
end;
$$;
create or replace function public.queue_done(p_key text, p_id bigint) returns void language plpgsql security definer set search_path = public as $$
begin
  perform private.must_be_site(p_key);
  delete from bot_queue where id = p_id;
end;
$$;

-- Trips that are over and not asked about yet; each is handed out once.
create or replace function public.after_due(p_key text) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  due jsonb;
begin
  perform private.must_be_site(p_key);
  with d as (select id from bot_trips where phone is not null and asked_at is null and ends_on < (now() at time zone 'Asia/Kolkata')::date order by ends_on limit 50 for update skip locked),
    u as (update bot_trips t set asked_at = now() from d where t.id = d.id returning t.id, t.phone, t.title)
    select coalesce(jsonb_agg(to_jsonb(u)), '[]'::jsonb) into due from u;
  return due;
end;
$$;
-- The trip a person was last asked about, for their free-text answer.
create or replace function public.after_latest(p_key text, p_who text) returns uuid language plpgsql stable security definer set search_path = public as $$
begin
  perform private.must_be_site(p_key);
  return (select id from bot_trips where who = p_who and asked_at is not null order by asked_at desc limit 1);
end;
$$;

create or replace function public.channel_add(p_key text, p_posts jsonb) returns void language plpgsql security definer set search_path = public as $$
begin
  perform private.must_be_site(p_key);
  delete from channel_posts where posted_at is null and made_at < now() - interval '21 days';
  insert into channel_posts (channel, words) select left(x->>'channel', 40), left(x->>'words', 1000) from jsonb_array_elements(p_posts) x
    where not exists (select 1 from channel_posts c where c.words = left(x->>'words', 1000));
end;
$$;
create or replace function public.job_note(p_key text, p_job text, p_ok boolean, p_note text) returns void language plpgsql security definer set search_path = public as $$
begin
  perform private.must_be_site(p_key);
  insert into job_runs (job, ok, note) values (left(p_job, 40), p_ok, left(p_note, 300));
end;
$$;

create or replace function public.about_numbers(p_key text) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform private.must_be_site(p_key);
  return jsonb_build_object(
    'uptime', (select round(100.0 * count(*) filter (where ok) / nullif(count(*), 0), 2) from site_checks where ok is not null and at > now() - interval '30 days'),
    'checks', (select count(*) from site_checks where ok is not null and at > now() - interval '30 days'),
    'last', (select ok from site_checks where ok is not null order by at desc limit 1),
    'picks', (select count(*) from traveller_picks where state = 'live'),
    'trips', (select count(*) from bot_trips),
    'vendors', (select count(*) from vendors where state = 'verified'));
end;
$$;

-- What people gave us, without photos, for the weekly copy in Arslan's own Google Drive. No sessions, no location, no keys.
create or replace function public.weekly_copy(p_key text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  t text;
  rows jsonb;
  out_ jsonb := '{}';
begin
  perform private.must_be_site(p_key);
  foreach t in array array['traveller_picks', 'traveller_pick_likes', 'traveller_pick_reviews', 'traveller_pick_downs', 'vendors', 'payments', 'festival_ideas', 'founder_checks', 'bot_trips', 'bot_votes'] loop
    execute format('select coalesce(jsonb_agg(to_jsonb(x) - ''manage_hash'' - ''confirm_hash'' - ''owner_hash'' - ''phone''), ''[]''::jsonb) from public.%I x', t) into rows;
    out_ := out_ || jsonb_build_object(t, rows);
  end loop;
  return out_ || jsonb_build_object('vendor_phones', (select coalesce(jsonb_object_agg(id, phone), '{}'::jsonb) from vendors));
end;
$$;

do $$ declare f text; begin
  foreach f in array array['bot_first(text, text)', 'queue_add(text, text, text, text)', 'queue_due(text)', 'queue_done(text, bigint)', 'after_due(text)', 'after_latest(text, text)',
    'channel_add(text, jsonb)', 'job_note(text, text, boolean, text)', 'about_numbers(text)', 'weekly_copy(text)'] loop
    execute 'revoke all on function public.' || f || ' from public, authenticated';
    execute 'grant execute on function public.' || f || ' to anon';
  end loop;
end $$;

select cron.schedule('yatra-bot-queue', '*/5 * * * *', $$
  select net.http_post('https://yatra-ai-xi.vercel.app/api/bot/queue', timeout_milliseconds => 60000) where exists (select 1 from public.bot_queue where next_at <= now())
$$);
