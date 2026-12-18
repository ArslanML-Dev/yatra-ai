-- Live SOS location: the SOS screen writes its position here every few
-- seconds, and the alert link (/track/<id>) reads it. The random id is the
-- only way in; a track is readable for 24 hours after its last update.
create table public.sos_tracks (
  id uuid primary key,
  situation text not null check (length(situation) <= 60),
  sender text not null default '' check (length(sender) <= 40),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  accuracy_m int not null default 0,
  started_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.sos_tracks enable row level security;

create or replace function public.upsert_sos_track(p_id uuid, p_situation text, p_sender text, p_lat double precision, p_lng double precision, p_accuracy int)
returns void language sql security definer set search_path = public as $$
  insert into sos_tracks (id, situation, sender, lat, lng, accuracy_m)
  values (p_id, left(p_situation, 60), left(coalesce(p_sender, ''), 40), p_lat, p_lng, greatest(0, p_accuracy))
  on conflict (id) do update set lat = excluded.lat, lng = excluded.lng, accuracy_m = excluded.accuracy_m,
    situation = excluded.situation, updated_at = now()
  where sos_tracks.started_at > now() - interval '24 hours';
$$;

create or replace function public.get_sos_track(p_id uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('situation', situation, 'sender', sender, 'lat', lat, 'lng', lng,
    'accuracyM', accuracy_m, 'startedAt', started_at, 'updatedAt', updated_at)
  from sos_tracks where id = p_id and updated_at > now() - interval '24 hours';
$$;

revoke all on function public.upsert_sos_track(uuid, text, text, double precision, double precision, int) from public;
revoke all on function public.get_sos_track(uuid) from public;
grant execute on function public.upsert_sos_track(uuid, text, text, double precision, double precision, int) to anon;
grant execute on function public.get_sos_track(uuid) to anon;
