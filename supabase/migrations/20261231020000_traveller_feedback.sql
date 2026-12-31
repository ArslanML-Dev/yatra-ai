-- What travellers say about a place's timings or a trip plan. Anyone may answer,
-- signed in or not, so nothing here says who did. Only the owner can read it.
create table public.traveller_feedback (
  id bigint generated always as identity primary key,
  about text not null check (about ~ '^(trip|[a-z0-9-]{2,80})$'),
  good boolean not null,
  words text not null default '' check (length(words) <= 300),
  at timestamptz not null default now()
);
create index traveller_feedback_at on public.traveller_feedback (at desc);
alter table public.traveller_feedback enable row level security;
revoke all on public.traveller_feedback from anon, authenticated;

-- False when it isn't valid, or the day already has 500 answers (that is someone playing, not travellers).
create or replace function public.feedback_add(p_about text, p_good boolean, p_words text) returns boolean language plpgsql security definer set search_path = public as $$
declare
  w text := trim(coalesce(p_words, ''));
begin
  if p_good is null or p_about is null or p_about !~ '^(trip|[a-z0-9-]{2,80})$' or length(w) > 300 then return false; end if;
  if (select count(*) from traveller_feedback where at > now() - interval '1 day') >= 500 then return false; end if;
  insert into traveller_feedback (about, good, words) values (p_about, p_good, w);
  return true;
end;
$$;

-- For the owner: the count for each place or for trips, and the last 50 answers that came with words.
create or replace function public.feedback_report() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform private.must_be_owner();
  return jsonb_build_object(
    'totals', (select coalesce(jsonb_agg(t order by t.bad desc, t.good desc), '[]'::jsonb) from
      (select about, count(*) filter (where good) as good, count(*) filter (where not good) as bad from traveller_feedback group by about) t),
    'words', (select coalesce(jsonb_agg(w), '[]'::jsonb) from
      (select id, about, good, words, at::date as day from traveller_feedback where words <> '' order by at desc limit 50) w));
end;
$$;

revoke all on function public.feedback_add(text, boolean, text), public.feedback_report() from public, anon, authenticated;
grant execute on function public.feedback_add(text, boolean, text) to anon;
grant execute on function public.feedback_report() to authenticated;

-- Answers are kept for a year. Timings older than that say little.
select cron.schedule('yatra-feedback-cleanup', '40 21 * * *', $$ delete from public.traveller_feedback where at < now() - interval '1 year' $$);
