-- Tables for the one-sentence bot, sharing, small businesses, the blog and the founder's numbers.
-- No table can be read with the public key. Server functions ask for the site's own key first.

create extension if not exists pg_net;

create table private.site_keys (hash bytea primary key); -- sha256 of SERVER_DB_KEY; the key itself lives only in Vercel
alter table private.site_keys enable row level security;
create or replace function private.must_be_site(p_key text) returns void language plpgsql stable set search_path = '' as $$
begin
  if p_key is null or not exists (select 1 from private.site_keys where hash = sha256(convert_to(p_key, 'UTF8'))) then raise exception 'not_site'; end if;
end;
$$;
revoke all on function private.must_be_site(text) from public, anon, authenticated;

-- `who` is a keyed hash of a phone number or a random device id, never the thing itself.
create table public.bot_people (
  who text primary key check (who ~ '^[0-9a-f]{40}$'),
  channel text not null check (channel in ('web', 'whatsapp')),
  first_at timestamptz not null default now(), last_at timestamptz not null default now(),
  day date not null default current_date, used int not null default 0, -- requests today
  month text not null default '', trips int not null default 0, -- free trips this month
  unclear int not null default 0, messages int not null default 0
);

create table public.bot_trips (
  id uuid primary key default gen_random_uuid(),
  who text, owner_hash bytea not null, channel text not null check (channel in ('web', 'whatsapp')),
  title text not null check (length(title) <= 120), cities text[] not null default '{}', plan jsonb,
  paid boolean not null default false, created_at timestamptz not null default now(),
  phone text, ends_on date, asked_at timestamptz, -- only for WhatsApp, to ask the three questions after the trip
  went boolean, rating smallint check (rating between 1 and 3), note text check (length(note) <= 300),
  split jsonb
);
create index bot_trips_who on public.bot_trips (who, created_at desc);
create index bot_trips_ask on public.bot_trips (ends_on) where phone is not null and asked_at is null;

create table public.bot_votes (
  trip_id uuid not null references public.bot_trips on delete cascade,
  name text not null check (length(name) between 1 and 24), yes boolean not null, at timestamptz not null default now(),
  primary key (trip_id, name)
);

create table public.bot_queue (
  id bigint generated always as identity primary key, who text not null, phone text not null,
  words text not null check (length(words) <= 300), at timestamptz not null default now(), tries int not null default 0
);
create table public.bot_seen (id text primary key, at timestamptz not null default now()); -- WhatsApp sends a message twice at times

create table public.vendors (
  id uuid primary key default gen_random_uuid(), manage_hash bytea not null,
  name text not null check (length(name) between 3 and 60), vpa text not null check (vpa ~ '^[a-zA-Z0-9._-]{2,255}@[a-zA-Z][a-zA-Z0-9]{1,64}$'),
  phone text not null check (phone ~ '^[6-9][0-9]{9}$'), category text not null check (category in ('food', 'craft', 'stay', 'guide', 'ride', 'shop')),
  city text not null check (length(city) between 2 and 40), hours text not null check (length(hours) <= 60),
  about text not null check (length(about) between 10 and 160),
  state text not null default 'new' check (state in ('new', 'paid', 'verified', 'expired', 'removed')),
  confirm_hash bytea, checked_at timestamptz, reminded_at timestamptz, verified_at timestamptz,
  scans int not null default 0, created_at timestamptz not null default now()
);
create index vendors_city on public.vendors (city) where state = 'verified';
create unique index vendors_vpa on public.vendors (lower(vpa)) where state in ('new', 'paid', 'verified');
create table public.vendor_photos (
  vendor_id uuid not null references public.vendors on delete cascade, n smallint not null check (n between 1 and 3),
  jpeg bytea not null check (length(jpeg) <= 153600), primary key (vendor_id, n)
);
alter table public.vendor_photos alter column jpeg set storage external;

-- Amounts in paise. No card numbers and no UPI PINs ever reach this server.
create table public.payments (
  id uuid primary key default gen_random_uuid(), kind text not null check (kind in ('pro', 'vendor', 'check')),
  vendor_id uuid references public.vendors on delete set null, who text,
  amount int not null check (amount > 0), fee int not null default 0,
  state text not null default 'created' check (state in ('created', 'paid', 'held', 'settled', 'refunded', 'failed')),
  order_id text unique, payment_id text unique, transfer_id text, tries int not null default 0,
  next_try_at timestamptz, created_at timestamptz not null default now(), changed_at timestamptz not null default now()
);
create index payments_retry on public.payments (next_try_at) where next_try_at is not null;
create index payments_vendor on public.payments (vendor_id);

create table public.festival_ideas (
  id bigint generated always as identity primary key, name text not null check (length(name) between 3 and 60),
  place text not null check (length(place) between 2 and 60), dates text not null check (length(dates) between 3 and 60),
  about text not null default '' check (length(about) <= 200), at timestamptz not null default now()
);
create table public.founder_checks (place_id text primary key check (length(place_id) <= 80), at timestamptz not null default now());

create table public.articles (
  slug text primary key check (slug ~ '^[a-z0-9-]{3,80}$'), title text not null, summary text not null,
  body jsonb not null, on_day date not null default (now() at time zone 'Asia/Kolkata')::date
);
create table public.channel_posts (
  id bigint generated always as identity primary key, channel text not null, words text not null,
  made_at timestamptz not null default now(), posted_at timestamptz
);
create table public.job_runs (
  id bigint generated always as identity primary key, job text not null, ok boolean not null, note text not null default '', at timestamptz not null default now()
);
create index job_runs_job on public.job_runs (job, at desc);
create table public.site_checks (request_id bigint primary key, at timestamptz not null default now(), ok boolean);
create index site_checks_at on public.site_checks (at desc);

do $$ declare t text; begin
  foreach t in array array['bot_people', 'bot_trips', 'bot_votes', 'bot_queue', 'bot_seen', 'vendors', 'vendor_photos', 'payments',
    'festival_ideas', 'founder_checks', 'articles', 'channel_posts', 'job_runs', 'site_checks'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- Every 10 minutes the database asks the live site if it is well. This gives the uptime on /about, and keeps the free project awake.
create or replace function private.check_site() returns void language plpgsql set search_path = '' as $$
begin
  update public.site_checks c set ok = coalesce(r.status_code = 200, false)
    from net._http_response r where r.id = c.request_id and c.ok is null;
  update public.site_checks set ok = false where ok is null and at < now() - interval '25 minutes';
  insert into public.site_checks (request_id) values (net.http_get('https://yatra-ai-xi.vercel.app/api/health', timeout_milliseconds => 10000)) on conflict do nothing;
  delete from public.site_checks where at < now() - interval '90 days';
end;
$$;
revoke all on function private.check_site() from public, anon, authenticated;
select cron.schedule('yatra-site-check', '*/10 * * * *', 'select private.check_site()');
select cron.schedule('yatra-bot-cleanup', '40 21 * * *', $$
  delete from public.bot_seen where at < now() - interval '7 days';
  delete from public.bot_queue where at < now() - interval '1 day';
  delete from public.bot_people where last_at < now() - interval '180 days';
  update public.bot_trips set plan = null, split = null, who = null, phone = null where plan is not null and created_at < now() - interval '180 days';
  update public.bot_trips set phone = null where asked_at < now() - interval '7 days' and phone is not null;
  delete from public.job_runs where at < now() - interval '90 days';
$$);
