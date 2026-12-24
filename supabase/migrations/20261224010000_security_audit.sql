-- Fixes from the security audit of 24 December 2026.

-- 1. The tracking link could be used to move the pin, not only to see it.
--    The sender's phone now holds a second key, and only that key can write.
alter table public.sos_tracks add column write_key uuid;

drop function public.upsert_sos_track(uuid, text, text, double precision, double precision, int);
create function public.upsert_sos_track(p_id uuid, p_situation text, p_sender text, p_lat double precision, p_lng double precision, p_accuracy int, p_key uuid default null)
returns void language sql security definer set search_path = public as $$
  insert into sos_tracks (id, situation, sender, lat, lng, accuracy_m, write_key)
  values (p_id, left(p_situation, 60), left(coalesce(p_sender, ''), 40), p_lat, p_lng, greatest(0, p_accuracy), p_key)
  on conflict (id) do update set lat = excluded.lat, lng = excluded.lng, accuracy_m = excluded.accuracy_m,
    situation = excluded.situation, updated_at = now()
  where sos_tracks.started_at > now() - interval '24 hours'
    and sos_tracks.write_key is not distinct from excluded.write_key;
$$;
revoke all on function public.upsert_sos_track(uuid, text, text, double precision, double precision, int, uuid) from public, anon, authenticated;
grant execute on function public.upsert_sos_track(uuid, text, text, double precision, double precision, int, uuid) to anon;

-- 2. A second lock on every table. Row-level security already refuses direct
--    reads and writes; now the roles have no table rights at all. The site
--    only uses the functions, which run with their owner's rights.
revoke all on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
