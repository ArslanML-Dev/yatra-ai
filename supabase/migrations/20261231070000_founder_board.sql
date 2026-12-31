-- The founder's page: every number in one read, and the few things only he may do. All need the owner's own sign-in.

create or replace function public.founder_board() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  places jsonb;
begin
  perform private.must_be_owner();
  -- Places travellers have verified, by city.
  select coalesce(jsonb_object_agg(city, n), '{}'::jsonb) into places from (
    select p.city, count(*) as n from traveller_picks p where p.state = 'live'
      and (select count(*) from traveller_pick_likes where pick_id = p.id and private.pick_voice(who)) >= (select likes from private.pick_bar()) group by p.city) c;
  return jsonb_build_object(
    'messages', (select coalesce(sum(messages), 0) from bot_people), 'people', (select count(*) from bot_people), 'whatsapp', (select count(*) from bot_people where channel = 'whatsapp'),
    'trips', (select count(*) from bot_trips), 'went', (select count(*) from bot_trips where went), 'waiting', (select count(*) from bot_queue),
    'picks', (select count(*) from traveller_picks where state = 'live'), 'verified', places,
    'vendorPaid', (select count(*) from payments where kind = 'vendor' and state in ('paid', 'held', 'settled')),
    'proPaid', (select count(*) from payments where kind = 'pro' and state in ('paid', 'settled')),
    'earned', (select coalesce(sum(case when kind = 'pro' then amount else fee end), 0) from payments where (kind = 'pro' and state in ('paid', 'settled')) or (kind = 'vendor' and state = 'settled')),
    'stuck', (select count(*) from payments where state = 'held'),
    -- A listed business that was paid through us and is also a traveller's place, so the next trips send people to it.
    'loops', (select count(*) from vendors v where state = 'verified' and exists (select 1 from payments where vendor_id = v.id and state = 'settled')
      and exists (select 1 from traveller_picks where state = 'live' and lower(name) = lower(v.name))),
    'vendors', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'vpa', vpa, 'phone', phone, 'city', city, 'about', about, 'state', state, 'flagged', flagged_at is not null, 'on', created_at::date) order by created_at desc), '[]'::jsonb)
      from (select * from vendors where state <> 'expired' order by created_at desc limit 100) v),
    'notes', (select coalesce(jsonb_agg(jsonb_build_object('title', title, 'went', went, 'rating', rating, 'note', note) order by created_at desc), '[]'::jsonb) from (select * from bot_trips where went is not null order by created_at desc limit 30) t),
    'ideas', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'place', place, 'dates', dates, 'about', about) order by id), '[]'::jsonb) from (select * from festival_ideas order by id limit 50) i),
    'posts', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'channel', channel, 'words', words) order by id), '[]'::jsonb) from channel_posts where posted_at is null),
    'jobs', (select coalesce(jsonb_agg(jsonb_build_object('job', job, 'ok', ok, 'note', note, 'at', at) order by job), '[]'::jsonb) from (select distinct on (job) * from job_runs order by job, at desc) j),
    'checked', (select coalesce(jsonb_agg(place_id), '[]'::jsonb) from founder_checks));
end;
$$;

create or replace function public.founder_do(p_what text, p_id text, p_extra text default null) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform private.must_be_owner();
  if p_what = 'rupee-sent' then return private.vendor_paid(p_id::uuid, p_extra);
  elsif p_what = 'vendor-remove' then
    update vendors set state = 'removed' where id = p_id::uuid;
    delete from vendor_photos where vendor_id = p_id::uuid;
  elsif p_what = 'vendor-clear' then update vendors set flagged_at = null where id = p_id::uuid;
  elsif p_what = 'posted' then update channel_posts set posted_at = now() where id = p_id::bigint;
  elsif p_what = 'idea-done' then delete from festival_ideas where id = p_id::bigint;
  else return null; end if;
  return '{"ok": true}'::jsonb;
end;
$$;
revoke all on function public.founder_board(), public.founder_do(text, text, text) from public, anon;
grant execute on function public.founder_board(), public.founder_do(text, text, text) to authenticated;
