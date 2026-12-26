\set QUIET on
create function pg_temp.expect(ok boolean, what text) returns void language plpgsql as $$
begin if ok is not true then raise exception 'FAILED: %', what; end if; end $$;
create temp table v (name text primary key, val text);
grant all on v to anon;
create function pg_temp.code(shift int) returns text language sql as $$
  select private.totp(extensions.pgp_sym_decrypt_bytea(secret, private.two_step_key()), floor(extract(epoch from clock_timestamp()) / 30)::bigint + shift) from account_two_step $$;

-- RFC 6238 test vector: T = 59 s, last six digits.
select pg_temp.expect(private.totp('12345678901234567890'::bytea, 1) = '287082', 'RFC 6238 code');

select save_preferences('11111111-1111-4111-8111-111111111111', '{"a":1}');
insert into v select 'a', session_signup('Asha', 'right-password', '11111111-1111-4111-8111-111111111111', 'Chrome on Android')->>'token';
select pg_temp.expect(length((select val from v where name = 'a')) = 64, 'sign-up opens a session');
select pg_temp.expect(session_signup('asha', 'right-password', gen_random_uuid(), 'x')->>'error' = 'taken', 'a name is used once');
select pg_temp.expect(session_read((select val from v where name = 'a'))->'preferences' = '{"a":1}', 'the device''s choices come along');
select pg_temp.expect(session_save((select val from v where name = 'a'), '{"trip":1}', null), 'saving works');
select pg_temp.expect(session_read((select val from v where name = 'a'))->'progress' = '{"trip":1}', 'and reads back');
select pg_temp.expect(session_read('nonsense') is null, 'a made-up token opens nothing');

-- A wrong name and a wrong password look the same.
select pg_temp.expect(session_login('asha', 'wrong', null, 'x') = session_login('nobody', 'wrong', null, 'x'), 'one answer for every failed login');

-- Two-step sign-in.
select pg_temp.expect(length(session_two_step((select val from v where name = 'a'), 'start', null)->>'secret') = 40, 'secret made');
select pg_temp.expect(session_login('asha', 'right-password', null, 'x') ? 'token', 'not asked for before it is on');
insert into v select 'backup', session_two_step((select val from v where name = 'a'), 'on', pg_temp.code(0))->'codes'->>0;
select pg_temp.expect(length((select val from v where name = 'backup')) = 10, 'turned on with backup codes');
select pg_temp.expect(session_login('asha', 'right-password', null, 'x')->>'error' = 'code', 'asks for the code');
select pg_temp.expect(session_login('asha', 'right-password', pg_temp.code(0), 'x')->>'error' = 'wrong-code', 'a code works once');
select pg_temp.expect(session_login('asha', 'right-password', pg_temp.code(1), 'x') ? 'token', 'the next code works');
select pg_temp.expect(session_login('asha', 'right-password', (select val from v where name = 'backup'), 'x') ? 'token', 'a backup code works');
select pg_temp.expect(session_login('asha', 'right-password', (select val from v where name = 'backup'), 'x')->>'error' = 'wrong-code', 'once');
do $$ begin for i in 1..5 loop perform session_login('asha', 'right-password', '000000', 'x'); end loop; end $$;
select pg_temp.expect((select locked_until > now() from account_two_step), 'guessing codes locks them');

-- Tokens are renewed daily; the old one works briefly, then closes the session.
update account_sessions set renewed_at = now() - interval '2 days' where token_hash = private.sha((select val from v where name = 'a'));
insert into v select 'b', session_read((select val from v where name = 'a'))->>'token';
select pg_temp.expect((select val from v where name = 'b') <> (select val from v where name = 'a'), 'a new token');
select pg_temp.expect(session_read((select val from v where name = 'a')) is not null, 'the old one works for two minutes');
update account_sessions set renewed_at = now() - interval '5 minutes' where token_hash = private.sha((select val from v where name = 'b'));
select pg_temp.expect(session_read((select val from v where name = 'a')) is null, 'then it does not');
select pg_temp.expect(session_read((select val from v where name = 'b')) is null, 'and the session is closed');

-- Google sign-in, devices, sign out everywhere.
insert into auth.users values ('22222222-2222-4222-8222-222222222222', 'x');
set test.uid = '22222222-2222-4222-8222-222222222222';
insert into v select 'g1', session_link(gen_random_uuid(), null, 'Safari on iPhone')->>'token';
insert into v select 'g2', session_link(gen_random_uuid(), null, 'Firefox on Linux')->>'token';
select pg_temp.expect(jsonb_array_length(session_list((select val from v where name = 'g1'))->'devices') = 2, 'both devices listed');
select session_close((select val from v where name = 'g1'), null, true) \g /dev/null
select pg_temp.expect(session_read((select val from v where name = 'g2')) is null, 'the other device is out');
select pg_temp.expect(session_read((select val from v where name = 'g1')) is not null, 'this one stays');

-- The security record.
select pg_temp.expect(private.broken_event() is null, 'record is whole');
do $$ begin
  update account_events set label = 'forged' where id = 2;
  raise exception 'FAILED: the record could be edited';
exception when others then if sqlerrm like 'FAILED%' then raise; end if; end $$;
alter table account_events disable trigger all;
update account_events set label = 'forged' where id = 2;
select pg_temp.expect(private.broken_event() = 2, 'a forced edit shows');

select private.copy_accounts() \g /dev/null
select pg_temp.expect((select count(*) from private.daily_copies) = 5, 'nightly copy');

-- What the public key may touch.
set role anon;
do $$ begin perform 1 from account_sessions; raise exception 'FAILED: anon reads sessions'; exception when insufficient_privilege then null; end $$;
do $$ begin perform private.new_token(); raise exception 'FAILED: anon uses helpers'; exception when insufficient_privilege then null; end $$;
do $$ begin perform get_progress(gen_random_uuid()); raise exception 'FAILED: anon reads by key'; exception when insufficient_privilege then null; end $$;
select session_read('x') \g /dev/null
