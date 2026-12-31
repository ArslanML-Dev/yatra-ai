-- Traveller picks: who may add, like, review, report and decide.
\set QUIET on
create function pg_temp.expect(ok boolean, what text) returns void language plpgsql as $$
begin if ok is not true then raise exception 'FAILED: %', what; end if; end $$;
create temp table t (n int primary key, token text);
grant select on t to anon;
-- Accounts 0 to 5 use Google and are two days old; 6 is a new username.
do $$ declare u uuid; begin
  for i in 0..5 loop
    u := gen_random_uuid();
    insert into auth.users values (u, i || '@x');
    perform set_config('test.uid', u::text, false);
    insert into t values (i, session_link(gen_random_uuid(), null, 'x')->>'token');
  end loop;
  insert into t values (6, session_signup('fresh', 'right-password', gen_random_uuid(), 'x')->>'token');
  update traveller_auth_links set created_at = now() - interval '2 days';
end $$;
create function pg_temp.tok(i int) returns text language sql as $$ select token from t where n = i $$;
create function pg_temp.pic(seed text, extra bytea default '') returns text language sql as $$
  select encode('\xffd8ffe0'::bytea || extra || convert_to(repeat(seed, 2000), 'UTF8'), 'base64') $$;
create function pg_temp.add(i int, seed text, name text default 'Rahim ki chai', why text default 'Kulhad chai and hot samosas by the old gate.', lat float8 default 26.86, extra bytea default '')
returns jsonb language sql as $$ select picks_add(pg_temp.tok(i), 'food', name, why, 'Chowk', lat, 80.91, 'Asha', false, pg_temp.pic(seed, extra), pg_temp.pic(seed || '2'), '₹20', array['winter'], '') $$;

select pg_temp.expect(picks_add('nonsense', 'food', 'Rahim ki chai', 'Kulhad chai and hot samosas.', '', 26.86, 80.91, '', false, pg_temp.pic('a'), pg_temp.pic('b'), '', '{}', '')->>'error' = 'signed-out', 'sign-in needed');
select pg_temp.expect(pg_temp.add(0, 'a', why => 'Call me on 98765 43210 to book a table')->>'error' = 'text', 'no phone numbers');
select pg_temp.expect(pg_temp.add(0, 'a', why => 'Order at www.best-chai.com, it is great')->>'error' = 'text', 'no links');
select pg_temp.expect(pg_temp.add(0, 'a', why => 'Open since 1998 - 2010 and again today, great.')->>'error' is null, 'years are fine');
select pg_temp.expect(pg_temp.add(0, 'b', lat => 28.6)->>'error' = 'area', 'outside every city');
select pg_temp.expect(pg_temp.add(0, 'b', lat => 'NaN')->>'error' = 'area', 'a real position');
select pg_temp.expect(pg_temp.add(0, 'b', extra => '\x457869660000')->>'error' = 'photo', 'no camera details');
select pg_temp.expect(picks_add(pg_temp.tok(0), 'food', 'Rahim ki chai', 'Kulhad chai and hot samosas.', '', 26.86, 80.91, '', false, repeat('!', 2000), pg_temp.pic('b'), '', '{}', '')->>'error' = 'photo', 'a real picture');
select pg_temp.expect(pg_temp.add(1, 'a')->>'error' = 'same-photo', 'one photo, one pick');
create temp table p as select id from traveller_picks;
create function pg_temp.id() returns uuid language sql as $$ select id from p $$;

-- Before the check nobody else sees it.
select pg_temp.expect(picks_list() = '[]' and picks_read(pg_temp.id()) is null, 'waiting is not on show');
select pg_temp.expect(picks_photo(pg_temp.id(), pg_temp.tok(1)) is null and picks_photo(pg_temp.id(), null) is null, 'nor its photo');
select pg_temp.expect(picks_photo(pg_temp.id(), pg_temp.tok(0)) is not null, 'the person who added it sees it');
select pg_temp.expect(picks_like(pg_temp.tok(1), pg_temp.id(), true)->>'error' = 'gone', 'no likes yet');

do $$ begin perform picks_decide(pg_temp.id(), null, true); raise exception 'FAILED: anyone can approve'; exception when others then if sqlerrm <> 'not_admin' then raise; end if; end $$;
insert into usage_admins (auth_user_id) values (current_setting('test.uid')::uuid);
select pg_temp.expect(picks_queue()->'picks'->0->>'photo' is not null, 'the owner sees the photo');
select picks_decide(pg_temp.id(), null, true) \g /dev/null
select pg_temp.expect(jsonb_array_length(picks_list()) = 1 and not (picks_list()->0->>'listed')::boolean, 'on show as new');
select pg_temp.expect(picks_list()::text not like '%' || (select who from traveller_picks) || '%', 'the account key stays private');

select pg_temp.expect(picks_list()->0->>'city' = 'Lucknow' and picks_list()->0->>'region' = 'Uttar Pradesh', 'city and state are kept');
-- The bar.
select pg_temp.expect(picks_like(pg_temp.tok(0), pg_temp.id(), true)->>'error' = 'own', 'no liking your own');
select picks_like(pg_temp.tok(i), pg_temp.id(), true) from generate_series(1, 4) i \g /dev/null
select picks_like(pg_temp.tok(1), pg_temp.id(), true), picks_like(pg_temp.tok(6), pg_temp.id(), true) \g /dev/null
select pg_temp.expect((picks_read(pg_temp.id())->>'likes')::int = 5 and (picks_read(pg_temp.id())->'counted'->>'likes')::int = 4, 'a new username likes but does not count');
select pg_temp.expect(not (picks_read(pg_temp.id())->>'listed')::boolean, 'not there yet');
select pg_temp.expect((picks_like(pg_temp.tok(5), pg_temp.id(), true)->>'listed')::boolean, 'five counted likes verify it');
select picks_review(pg_temp.tok(i), pg_temp.id(), 5, 'Best chai of the trip.', '') from generate_series(1, 3) i \g /dev/null
select picks_review(pg_temp.tok(i), pg_temp.id(), 2, 'Went back, not good now.', '') from generate_series(1, 2) i \g /dev/null
select pg_temp.expect((picks_read(pg_temp.id())->>'reviews')::int = 3 and not (picks_read(pg_temp.id())->>'listed')::boolean, 'a changed mind counts, once');

-- Reports.
select picks_report(pg_temp.tok(i), pg_temp.id(), null, 'wrong') from (values (1), (1), (2), (6)) v(i) \g /dev/null
select pg_temp.expect(jsonb_array_length(picks_list()) = 1, 'two that count are not enough');
select picks_report(pg_temp.tok(3), pg_temp.id(), null, 'photo') \g /dev/null
select pg_temp.expect(picks_list() = '[]' and jsonb_array_length(picks_queue()->'picks'->0->'reports') = 4, 'three hide it for the owner to check');
select picks_decide(pg_temp.id(), null, true) \g /dev/null
create temp table r as select id from traveller_pick_reviews limit 1;
select picks_report(pg_temp.tok(i), pg_temp.id(), (select id from r), 'rude') from generate_series(3, 5) i \g /dev/null
select pg_temp.expect((picks_read(pg_temp.id())->>'reviews')::int = 2 and jsonb_array_length(picks_queue()->'reviews') = 1, 'a reported review is hidden');

-- Limits, taking back, removing.
select pg_temp.add(4, s) from unnest(array['d', 'e', 'f']) s \g /dev/null
select pg_temp.expect(pg_temp.add(4, 'g')->>'error' = 'many', 'three a week');
update traveller_picks set created_at = now() - interval '8 days' where who <> (select who from traveller_picks where id = pg_temp.id());
select pg_temp.expect(pg_temp.add(4, 'g')->>'error' = 'trust', 'the fourth needs five likes first');
select picks_take_back(pg_temp.tok(5), id) from traveller_picks \g /dev/null
select pg_temp.expect((select count(*) from traveller_picks) = 4, 'only your own can be taken back');
select picks_take_back(pg_temp.tok(4), id) from traveller_picks \g /dev/null
select pg_temp.expect((select count(*) from traveller_pick_photos) = 1, 'the photo goes with it');
select picks_down(pg_temp.tok(i), pg_temp.id(), true) from (values (1), (1), (2), (6)) v(i) \g /dev/null
select pg_temp.expect(jsonb_array_length(picks_list()) = 1 and (picks_list()->0->>'downs')::int = 3, 'two that count do not hide it');
select picks_down(pg_temp.tok(3), pg_temp.id(), true) \g /dev/null
select pg_temp.expect(picks_list() = '[]' and (picks_read(pg_temp.id())->>'underReview')::boolean, 'three put it under review');
select picks_decide(pg_temp.id(), null, true) \g /dev/null
select pg_temp.expect((picks_list()->0->>'downs')::int = 0 and (picks_mine(pg_temp.tok(0))->>'points')::int >= 5, 'the owner can put it back, and it earns points');
select pg_temp.expect(picks_photo(pg_temp.id(), null, 2) is not null, 'the second photo');
select picks_decide(pg_temp.id(), null, false) \g /dev/null
select pg_temp.expect(picks_list() = '[]' and (select count(*) from traveller_pick_photos) = 0, 'removed, photo deleted');
select pg_temp.expect(picks_mine(pg_temp.tok(0))->'added'->0->>'state' = 'removed', 'and the person is told');

-- Hearts on Yatranama's own places.
select loves_set(pg_temp.tok(i), array['bara-imambara', 'bara-imambara', 'Bad Id'], true) from generate_series(0, 3) i \g /dev/null
select loves_set(pg_temp.tok(6), array['bara-imambara'], true) \g /dev/null
select pg_temp.expect(loves_list() = '{}', 'four that count, and a new username, show nothing yet');
select loves_set(pg_temp.tok(4), array['bara-imambara'], true), loves_set(pg_temp.tok(4), array['bara-imambara'], true) \g /dev/null
select pg_temp.expect(loves_list() = '{"bara-imambara": 5}', 'five show, once each');
select loves_set(pg_temp.tok(4), array['bara-imambara'], false) \g /dev/null
select pg_temp.expect(loves_list() = '{}', 'and can be taken back');
select pg_temp.expect(not loves_set('nonsense', array['bara-imambara'], true), 'sign-in needed to count');

set role anon;
do $$ begin perform 1 from traveller_picks; raise exception 'FAILED: anon reads picks'; exception when insufficient_privilege then null; end $$;
do $$ begin perform picks_queue(); raise exception 'FAILED: anon opens the queue'; exception when insufficient_privilege then null; end $$;
select picks_list(), picks_mine('x'), picks_photo(gen_random_uuid(), null) \g /dev/null

-- The founder's board.
reset role;
select pg_temp.expect((founder_board()->>'picks')::int >= 0 and founder_do('nothing', '1') is null, 'the owner reads the board');
select founder_check('bara-imambara', true) \g /dev/null
select pg_temp.expect(founder_board()->'checked' = '["bara-imambara"]' and founder_list()->'places' = '["bara-imambara"]' and not (founder_list()->>'retired')::boolean, 'and ticks a place');
select founder_check('bara-imambara', false) \g /dev/null
delete from usage_admins;
do $$ begin perform founder_board(); raise exception 'FAILED: anyone reads the board'; exception when others then if sqlerrm <> 'not_admin' then raise; end if; end $$;
do $$ begin perform founder_do('vendor-remove', gen_random_uuid()::text); raise exception 'FAILED: anyone removes'; exception when others then if sqlerrm <> 'not_admin' then raise; end if; end $$;
