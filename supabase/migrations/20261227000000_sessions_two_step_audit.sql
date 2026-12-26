-- 1. Signed-in devices: each login gets its own token, kept in an HttpOnly
--    cookie. The database stores only the token's SHA-256, so a copy of this
--    table can't sign anyone in. The account's sync key no longer leaves here.
-- 2. Optional two-step sign-in (authenticator codes and backup codes).
-- 3. An append-only record of security events, each row sealed with a hash of
--    the row before it, so a changed or removed row shows.
-- 4. Nightly copies of the account tables, kept for a week.

create table public.account_sessions (
  id uuid primary key default gen_random_uuid(),
  sync_key uuid not null,
  token_hash bytea not null unique,
  -- The token before the last renewal, still good for two minutes.
  old_hash bytea,
  renewed_at timestamptz not null default now(),
  label text not null check (length(label) <= 60),
  created_at timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '60 days'
);
create index account_sessions_key on public.account_sessions (sync_key);
create index account_sessions_old on public.account_sessions (old_hash) where old_hash is not null;
create index account_sessions_expiry on public.account_sessions (expires_at);

create table public.account_two_step (
  sync_key uuid primary key,
  -- Encrypted with a key held in Supabase Vault, outside this table.
  secret bytea not null,
  is_on boolean not null default false,
  last_step bigint not null default 0,
  backup_hashes bytea[] not null default '{}',
  failed int not null default 0,
  locked_until timestamptz
);

create table public.account_events (
  id bigint generated always as identity primary key,
  sync_key uuid not null,
  kind text not null check (kind in ('signup', 'login', 'wrong-password', 'wrong-code', 'signout', 'signout-others', 'two-step-on', 'two-step-off', 'token-reused')),
  label text not null default '',
  at timestamptz not null default now(),
  prev_hash bytea,
  hash bytea not null
);
create index account_events_key on public.account_events (sync_key, id desc);

alter table public.account_sessions enable row level security;
alter table public.account_two_step enable row level security;
alter table public.account_events enable row level security;
revoke all on public.account_sessions, public.account_two_step, public.account_events from anon, authenticated;

do $$ begin
  if not exists (select 1 from vault.secrets where name = 'yatra-two-step') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'base64'), 'yatra-two-step');
  end if;
end $$;

-- Helpers live in their own schema, which the web API does not expose.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.sha(p text) returns bytea language sql immutable set search_path = '' as $$
  select sha256(convert_to(p, 'UTF8'));
$$;

create or replace function private.event_hash(p_prev bytea, p_key uuid, p_kind text, p_label text, p_at timestamptz)
returns bytea language sql stable set search_path = '' as $$
  select private.sha(concat_ws('|', coalesce(encode(p_prev, 'hex'), 'start'), p_key, p_kind, p_label, extract(epoch from p_at)));
$$;

create or replace function private.log_event(p_key uuid, p_kind text, p_label text)
returns void language plpgsql set search_path = public as $$
declare
  prev bytea;
  t timestamptz := clock_timestamp();
begin
  perform pg_advisory_xact_lock(8427001); -- one writer at a time, or two rows would share a parent
  select hash into prev from account_events order by id desc limit 1;
  insert into account_events (sync_key, kind, label, at, prev_hash, hash)
  values (p_key, p_kind, left(coalesce(p_label, ''), 60), t, prev, private.event_hash(prev, p_key, p_kind, left(coalesce(p_label, ''), 60), t));
end;
$$;

create or replace function private.refuse_change() returns trigger language plpgsql set search_path = '' as $$
begin
  raise exception 'account_events is append-only';
end;
$$;
create trigger account_events_locked before update or delete or truncate on public.account_events
  for each statement execute function private.refuse_change();

-- The first row whose seal does not fit, or null when the record is whole.
create or replace function private.broken_event() returns bigint language sql stable set search_path = public as $$
  select min(id) from (
    select id, hash, prev_hash, lag(hash) over (order by id) as before,
      private.event_hash(prev_hash, sync_key, kind, label, at) as again
    from account_events) e
  where hash <> again or prev_hash is distinct from before;
$$;

create or replace function private.two_step_key() returns text language sql stable set search_path = '' as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'yatra-two-step';
$$;

-- RFC 6238: a six-digit code for one 30-second step.
create or replace function private.totp(p_secret bytea, p_step bigint) returns text language plpgsql immutable set search_path = '' as $$
declare
  h bytea := extensions.hmac(int8send(p_step), p_secret, 'sha1');
  o int := get_byte(h, 19) & 15;
begin
  return lpad(((((get_byte(h, o) & 127)::bigint << 24) | (get_byte(h, o + 1) << 16) | (get_byte(h, o + 2) << 8) | get_byte(h, o + 3)) % 1000000)::text, 6, '0');
end;
$$;

-- 'ok', 'wrong' or 'locked'. A code works once; so does a backup code.
create or replace function private.check_code(p_key uuid, p_code text) returns text language plpgsql set search_path = public as $$
declare
  t account_two_step%rowtype;
  secret bytea;
  now_step bigint := floor(extract(epoch from clock_timestamp()) / 30);
  code text := lower(regexp_replace(coalesce(p_code, ''), '[^0-9a-zA-Z]', '', 'g'));
  s bigint;
begin
  select * into t from account_two_step where sync_key = p_key for update;
  if not found then return 'wrong'; end if;
  if t.locked_until > now() then return 'locked'; end if;
  if code ~ '^[0-9]{6}$' then
    secret := extensions.pgp_sym_decrypt_bytea(t.secret, private.two_step_key());
    for s in now_step - 1 .. now_step + 1 loop
      if s > t.last_step and private.totp(secret, s) = code then
        update account_two_step set last_step = s, failed = 0, locked_until = null where sync_key = p_key;
        return 'ok';
      end if;
    end loop;
  elsif t.is_on and private.sha(code) = any (t.backup_hashes) then
    update account_two_step set backup_hashes = array_remove(backup_hashes, private.sha(code)), failed = 0, locked_until = null where sync_key = p_key;
    return 'ok';
  end if;
  update account_two_step set
    failed = case when t.failed >= 4 then 0 else t.failed + 1 end,
    locked_until = case when t.failed >= 4 then now() + interval '15 minutes' end
  where sync_key = p_key;
  return 'wrong';
end;
$$;

create or replace function private.new_token() returns text language sql volatile set search_path = '' as $$
  select encode(extensions.gen_random_bytes(32), 'hex');
$$;

-- Called once the password or Google sign-in is right: asks for the second
-- step when it is on, then opens a session.
create or replace function private.open_session(p_key uuid, p_kind text, p_code text, p_label text)
returns jsonb language plpgsql set search_path = public as $$
declare
  token text := private.new_token();
  verdict text;
begin
  if exists (select 1 from account_two_step where sync_key = p_key and is_on) then
    if coalesce(p_code, '') = '' then return jsonb_build_object('error', 'code'); end if;
    verdict := private.check_code(p_key, p_code);
    if verdict <> 'ok' then
      if verdict = 'wrong' then perform private.log_event(p_key, 'wrong-code', p_label); end if;
      return jsonb_build_object('error', 'wrong-code');
    end if;
  end if;
  -- At most ten devices: the one unused for longest makes room.
  delete from account_sessions where id in (
    select id from account_sessions where sync_key = p_key order by last_seen desc offset 9);
  insert into account_sessions (sync_key, token_hash, label) values (p_key, private.sha(token), left(p_label, 60));
  perform private.log_event(p_key, p_kind, p_label);
  return jsonb_build_object('token', token);
end;
$$;

-- An account gets a key of its own and a copy of what this browser had saved.
create or replace function private.key_from_device(p_device_id uuid) returns uuid language plpgsql set search_path = public as $$
declare
  key uuid := gen_random_uuid();
begin
  insert into traveller_preferences (device_id, preferences) select key, preferences from traveller_preferences where device_id = p_device_id;
  return key;
end;
$$;

create or replace function public.session_signup(p_username text, p_password text, p_device_id uuid, p_label text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  key uuid;
begin
  if length(p_password) not between 8 and 72 then return jsonb_build_object('error', 'weak'); end if;
  key := private.key_from_device(p_device_id);
  insert into traveller_accounts (username, password_hash, sync_key)
  values (lower(p_username), crypt(p_password, gen_salt('bf', 10)), key);
  return private.open_session(key, 'signup', null, p_label);
exception when unique_violation then
  return jsonb_build_object('error', 'taken');
end;
$$;

create or replace function public.session_login(p_username text, p_password text, p_code text, p_label text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  acc traveller_accounts%rowtype;
begin
  select * into acc from traveller_accounts where username = lower(p_username) for update;
  if not found then
    -- The same work as for a real name, so the time taken says nothing.
    perform crypt(p_password, gen_salt('bf', 10));
    return jsonb_build_object('error', 'wrong');
  end if;
  if acc.locked_until > now() then return jsonb_build_object('error', 'wrong'); end if;
  if acc.password_hash <> crypt(p_password, acc.password_hash) then
    update traveller_accounts set
      failed_attempts = case when acc.failed_attempts >= 9 then 0 else acc.failed_attempts + 1 end,
      locked_until = case when acc.failed_attempts >= 9 then now() + interval '15 minutes' end
    where username = acc.username;
    perform private.log_event(acc.sync_key, 'wrong-password', p_label);
    return jsonb_build_object('error', 'wrong');
  end if;
  update traveller_accounts set failed_attempts = 0, locked_until = null where username = acc.username;
  return private.open_session(acc.sync_key, 'login', p_code, p_label);
end;
$$;

-- Google or email sign-in: auth.uid() comes from the person's own Supabase token.
create or replace function public.session_link(p_device_id uuid, p_code text, p_label text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  key uuid;
  kind text := 'login';
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  select sync_key into key from traveller_auth_links where auth_user_id = uid;
  if key is null then
    kind := 'signup';
    insert into traveller_auth_links (auth_user_id, sync_key) values (uid, private.key_from_device(p_device_id))
    on conflict (auth_user_id) do update set created_at = traveller_auth_links.created_at
    returning sync_key into key;
  end if;
  return private.open_session(key, kind, p_code, p_label);
end;
$$;

-- The live session behind a token, or no row. A token that was replaced more
-- than two minutes ago can only be a copy, so that session is closed.
create or replace function private.find_session(p_token text) returns account_sessions language plpgsql set search_path = public as $$
declare
  s account_sessions%rowtype;
begin
  select * into s from account_sessions where token_hash = private.sha(p_token) and expires_at > now();
  if found then return s; end if;
  select * into s from account_sessions where old_hash = private.sha(p_token) and expires_at > now();
  if not found then return null; end if;
  if s.renewed_at > now() - interval '2 minutes' then return s; end if;
  delete from account_sessions where id = s.id;
  perform private.log_event(s.sync_key, 'token-reused', s.label);
  return null;
end;
$$;

-- Everything the account keeps. The token is replaced once a day.
create or replace function public.session_read(p_token text) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  s account_sessions%rowtype := private.find_session(p_token);
  fresh text;
begin
  if s.id is null then return null; end if;
  if s.renewed_at < now() - interval '1 day' and s.token_hash = private.sha(p_token) then
    fresh := private.new_token();
    update account_sessions set old_hash = token_hash, token_hash = private.sha(fresh), renewed_at = now(), expires_at = now() + interval '60 days'
    where id = s.id and token_hash = s.token_hash;
    if not found then fresh := null; end if;
  end if;
  update account_sessions set last_seen = now() where id = s.id;
  return jsonb_build_object(
    'token', fresh,
    'progress', (select data from traveller_progress where device_id = s.sync_key),
    'preferences', (select preferences from traveller_preferences where device_id = s.sync_key));
end;
$$;

-- Saves whichever of the two is given. False when the session is over.
create or replace function public.session_save(p_token text, p_progress jsonb, p_preferences jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  s account_sessions%rowtype := private.find_session(p_token);
begin
  if s.id is null then return false; end if;
  if p_progress is not null then perform save_progress(s.sync_key, p_progress); end if;
  if p_preferences is not null then perform save_preferences(s.sync_key, p_preferences); end if;
  return true;
end;
$$;

-- The account page: devices, recent security events, two-step state.
create or replace function public.session_list(p_token text) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  s account_sessions%rowtype := private.find_session(p_token);
begin
  if s.id is null then return null; end if;
  return jsonb_build_object(
    'devices', (select jsonb_agg(jsonb_build_object('id', id, 'label', label, 'since', created_at, 'seen', last_seen, 'here', id = s.id) order by (id = s.id) desc, last_seen desc)
      from account_sessions where sync_key = s.sync_key and expires_at > now()),
    'events', (select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'label', label, 'at', at)), '[]'::jsonb)
      from (select kind, label, at from account_events where sync_key = s.sync_key order by id desc limit 10) e),
    'twoStep', exists (select 1 from account_two_step where sync_key = s.sync_key and is_on),
    'backupCodes', coalesce((select cardinality(backup_hashes) from account_two_step where sync_key = s.sync_key and is_on), 0));
end;
$$;

-- Signs out this device (no id), one other device, or every other device.
create or replace function public.session_close(p_token text, p_id uuid, p_others boolean) returns boolean language plpgsql security definer set search_path = public as $$
declare
  s account_sessions%rowtype := private.find_session(p_token);
  gone text;
begin
  if s.id is null then return false; end if;
  if p_others then
    delete from account_sessions where sync_key = s.sync_key and id <> s.id;
    perform private.log_event(s.sync_key, 'signout-others', s.label);
  else
    delete from account_sessions where sync_key = s.sync_key and id = coalesce(p_id, s.id) returning label into gone;
    if gone is not null then perform private.log_event(s.sync_key, 'signout', gone); end if;
  end if;
  return true;
end;
$$;

-- 'start' makes a secret, 'on' checks the first code and returns backup codes,
-- 'off' needs a current code.
create or replace function public.session_two_step(p_token text, p_action text, p_code text) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  s account_sessions%rowtype := private.find_session(p_token);
  secret bytea;
  codes text[];
  live boolean;
begin
  if s.id is null then return null; end if;
  select is_on into live from account_two_step where sync_key = s.sync_key;
  if p_action = 'start' then
    if live then return jsonb_build_object('error', 'already-on'); end if;
    secret := extensions.gen_random_bytes(20);
    insert into account_two_step (sync_key, secret) values (s.sync_key, extensions.pgp_sym_encrypt_bytea(secret, private.two_step_key()))
    on conflict (sync_key) do update set secret = excluded.secret, last_step = 0;
    return jsonb_build_object('secret', encode(secret, 'hex'));
  end if;
  if p_action not in ('on', 'off') or live is null or live = (p_action = 'on') then return jsonb_build_object('error', 'bad-action'); end if;
  if private.check_code(s.sync_key, p_code) <> 'ok' then return jsonb_build_object('error', 'wrong-code'); end if;
  if p_action = 'off' then
    delete from account_two_step where sync_key = s.sync_key;
    perform private.log_event(s.sync_key, 'two-step-off', s.label);
    return '{}'::jsonb;
  end if;
  select array_agg(encode(extensions.gen_random_bytes(5), 'hex')) into codes from generate_series(1, 8);
  update account_two_step set is_on = true, backup_hashes = (select array_agg(private.sha(c)) from unnest(codes) c) where sync_key = s.sync_key;
  perform private.log_event(s.sync_key, 'two-step-on', s.label);
  return jsonb_build_object('codes', to_jsonb(codes));
end;
$$;

revoke all on all functions in schema private from public, anon, authenticated;
revoke all on function public.session_signup(text, text, uuid, text), public.session_login(text, text, text, text), public.session_link(uuid, text, text),
  public.session_read(text), public.session_save(text, jsonb, jsonb), public.session_list(text), public.session_close(text, uuid, boolean),
  public.session_two_step(text, text, text) from public, anon, authenticated;
grant execute on function public.session_signup(text, text, uuid, text), public.session_login(text, text, text, text),
  public.session_read(text), public.session_save(text, jsonb, jsonb), public.session_list(text), public.session_close(text, uuid, boolean),
  public.session_two_step(text, text, text) to anon;
grant execute on function public.session_link(uuid, text, text) to authenticated;

-- How long each kind of request takes, as counts per band ("ai/plan 800" is 800 ms or less).
alter table public.usage_counts drop constraint usage_counts_kind_check;
alter table public.usage_counts add constraint usage_counts_kind_check check (kind in ('visit', 'page', 'place', 'search', 'ai', 'error', 'speed'));

-- The owner's report also says whether the security record is whole.
create or replace function public.usage_report(p_days int)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  since date := (now() at time zone 'Asia/Kolkata')::date - (least(greatest(p_days, 1), 90) - 1);
begin
  if not exists (select 1 from usage_admins where auth_user_id = auth.uid()) then
    raise exception 'not_admin';
  end if;
  return jsonb_build_object(
    'since', since,
    'recordWhole', private.broken_event() is null,
    'accounts', (select count(*) from traveller_auth_links) + (select count(*) from traveller_accounts),
    'days', (select coalesce(jsonb_agg(d order by d.day), '[]'::jsonb) from (
      select day, sum(hits) as hits from usage_counts where kind = 'visit' and day >= since group by day) d),
    'totals', (select coalesce(jsonb_agg(t order by t.hits desc, t.label), '[]'::jsonb) from (
      select kind, label, sum(hits) as hits from usage_counts where day >= since group by kind, label) t));
end;
$$;

-- Nightly copies, for undoing a mistake. They sit in the same database, so
-- they do not protect against losing the whole project.
create table private.daily_copies (
  day date not null,
  source text not null,
  rows jsonb not null,
  primary key (day, source)
);
create or replace function private.copy_accounts() returns void language plpgsql set search_path = public as $$
declare
  t text;
begin
  foreach t in array array['traveller_accounts', 'traveller_auth_links', 'traveller_progress', 'traveller_preferences', 'account_two_step'] loop
    execute format('insert into private.daily_copies (day, source, rows) select current_date, %L, coalesce(jsonb_agg(to_jsonb(x)), ''[]''::jsonb) from public.%I x on conflict (day, source) do update set rows = excluded.rows', t, t);
  end loop;
  delete from private.daily_copies where day < current_date - 6;
end;
$$;
revoke all on private.daily_copies from public, anon, authenticated;
revoke all on function private.copy_accounts() from public, anon, authenticated;
select cron.schedule('yatra-daily-copy', '40 20 * * *', 'select private.copy_accounts()');

-- The same name replaces the older job.
select cron.schedule('yatra-cleanup', '*/15 * * * *', $$
  delete from public.api_hits where expires_at < now();
  delete from public.sos_tracks where updated_at < now() - interval '24 hours';
  delete from public.account_sessions where expires_at < now();
  delete from public.usage_counts where day < current_date - 400;
$$);
