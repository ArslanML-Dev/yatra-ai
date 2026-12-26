-- The parts of a Supabase project the migrations lean on.
set client_min_messages = warning;
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated; end if;
end $$;
create schema extensions; create extension pgcrypto with schema extensions;
create schema auth; create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
create schema vault; create table vault.secrets (name text, secret text);
create view vault.decrypted_secrets as select name, secret as decrypted_secret from vault.secrets;
create function vault.create_secret(s text, n text) returns void language sql as $$ insert into vault.secrets values (n, s) $$;
create schema cron; create table cron.job (jobname text primary key, command text);
create function cron.schedule(n text, t text, c text) returns void language sql as $$
  insert into cron.job values (n, c) on conflict (jobname) do update set command = excluded.command $$;
grant usage on schema public, auth to anon, authenticated;
