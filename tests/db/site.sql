-- Functions only the site's own server may call.
\set QUIET on
create function pg_temp.expect(ok boolean, what text) returns void language plpgsql as $$
begin if ok is not true then raise exception 'FAILED: %', what; end if; end $$;
insert into private.site_keys values (sha256('k'));
do $$ begin perform bot_take('wrong', repeat('a', 40), 'web', 5, null); raise exception 'FAILED: any key works'; exception when others then if sqlerrm <> 'not_site' then raise; end if; end $$;
set role anon;
select pg_temp.expect((select array_agg(bot_take('k', repeat('a', 40), 'web', 5, null)) from generate_series(1, 6)) = array['ok', 'ok', 'ok', 'ok', 'ok', 'day'], 'five a day');
select pg_temp.expect(bot_take('k', repeat('b', 40), 'web', 5, 1) = 'ok', 'the free one');
create temp table s as select bot_save('k', repeat('b', 40), 'web', 'Trip', array['Agra'], '{"days": []}', 'own', null, null, 1) as id;
select pg_temp.expect(bot_take('k', repeat('b', 40), 'web', 5, 1) = 'month', 'one free a month');
select pg_temp.expect(bot_take('k', repeat('b', 40), 'web', 5, null) = 'ok', 'free while payments are off');
select pg_temp.expect(bot_unclear('k', repeat('b', 40), true) = 1 and bot_unclear('k', repeat('b', 40), true) = 2, 'unclear in a row');
reset role;
insert into payments (kind, who, amount, state) values ('pro', repeat('b', 40), 4900, 'paid');
select pg_temp.expect(bot_take('k', repeat('b', 40), 'web', 5, 1) = 'ok', 'a paid trip opens');
select bot_save('k', repeat('b', 40), 'web', 'Trip', array['Agra'], '{"days": []}', 'own', null, null, 1) \g /dev/null
select pg_temp.expect((select state from payments) = 'settled' and bot_take('k', repeat('b', 40), 'web', 5, 1) = 'month', 'and is used once');
select bot_forget('k', repeat('b', 40)) \g /dev/null
select pg_temp.expect(not exists (select 1 from bot_trips) and (select who from payments) is null, 'everything about a person goes');
