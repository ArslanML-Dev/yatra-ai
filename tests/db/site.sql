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

-- Small businesses.
set role anon;
create temp table j as select 'data:'::text as x, encode('\xffd8ff0011'::bytea, 'base64') as pic;
create temp table v as select vendor_add('k', '{"name":"Ram Chai Stall","vpa":"ram@okaxis","phone":"9876543210","category":"food","city":"Lucknow","hours":"6 am to 10 pm","about":"Kulhad chai and bun maska since 1982."}', (select array[pic, pic, pic] from j), 'mine') as r;
select pg_temp.expect((select r ? 'id' from v), 'a listing is kept');
select pg_temp.expect(vendor_add('k', '{"name":"Copy","vpa":"RAM@okaxis","phone":"9876543211","category":"food","city":"Lucknow","hours":"x","about":"Another stall with the same id."}', (select array[pic, pic, pic] from j), 'm')->>'error' = 'twice', 'one listing a UPI ID');
select pg_temp.expect(vendor_add('k', '{"name":"Shop","vpa":"nope","phone":"9876543211","category":"food","city":"Lucknow","hours":"x","about":"Another stall with a bad id."}', (select array[pic, pic, pic] from j), 'm')->>'error' = 'text', 'a UPI ID has to look like one');
select pg_temp.expect(vendor_add('k', '{"name":"Shop","vpa":"a.b@upi","phone":"9876543211","category":"food","city":"Lucknow","hours":"x","about":"Another stall with one photo."}', (select array[pic] from j), 'm')->>'error' = 'photo', 'three photos');
create temp table i as select (r->>'id')::uuid as id from v;
select pg_temp.expect(vendor_read('k', (select id from i)) is null and vendor_photo('k', (select id from i), 1) is null and vendor_list('k') = '[]', 'hidden until verified');
select pg_temp.expect(vendor_read('k', (select id from i), 'mine')->>'state' = 'new' and vendor_read('k', (select id from i), 'other') is null, 'only the owner sees it');
select pg_temp.expect(not vendor_confirm('k', (select id from i), 'c1'), 'no confirming before the rupee');
select pg_temp.expect(vendor_paid('k', (select id from i), 'c1')->>'phone' = '9876543210', 'the link goes to their phone');
select pg_temp.expect(not vendor_confirm('k', (select id from i), 'wrong') and vendor_confirm('k', (select id from i), 'c1'), 'their link verifies');
select pg_temp.expect(vendor_list('k')->0->>'name' = 'Ram Chai Stall' and vendor_photo('k', (select id from i), 3) is not null, 'then it shows');
select pg_temp.expect(pay_new('k', '00000000-0000-4000-8000-000000000001', 'vendor', (select id from i), null, 10000, 'plink_1'), 'a payment starts');
select pg_temp.expect(not pay_paid('k', 'plink_1', 'pay_1', 5000) and pay_paid('k', 'plink_1', 'pay_1', 10000) and not pay_paid('k', 'plink_1', 'pay_1', 10000), 'the right amount, once');
create temp table d as select pay_due('k') as x;
select pg_temp.expect((select (x->0->>'send')::int = 10000 and not (x->0->>'refund')::boolean from d) and pay_due('k') = '[]', 'no fee in the first month, handed out once');
select pay_mark('k', '00000000-0000-4000-8000-000000000001', 'sent', 'pout_1') \g /dev/null
select pay_mark('k', '00000000-0000-4000-8000-000000000001', 'bounced', 'pout_1') \g /dev/null
select pg_temp.expect((vendor_read('k', (select id from i), 'mine')->>'coming')::int = 10000 and vendor_remove('k', (select id from i), 'mine') = 'money', 'held, and the listing stays while money waits');
reset role;
select pg_temp.expect((select state = 'held' and next_try_at > now() + interval '23 hours' from payments where order_id = 'plink_1'), 'waits a day');
update payments set next_try_at = now() where order_id = 'plink_1';
select pg_temp.expect(not (pay_due('k')->0->>'refund')::boolean, 'one more try');
select pay_mark('k', '00000000-0000-4000-8000-000000000001', 'bounced') \g /dev/null
select pg_temp.expect((pay_due('k')->0->>'refund')::boolean, 'then back to the traveller');
select pay_mark('k', '00000000-0000-4000-8000-000000000001', 'refunded') \g /dev/null
select pg_temp.expect((select flagged_at is not null from vendors) and not pay_new('k', gen_random_uuid(), 'vendor', (select id from vendors), null, 100, 'plink_2'), 'flagged, and takes no more money');
update vendors set flagged_at = null, verified_at = now() - interval '31 days';
select pay_new('k', '00000000-0000-4000-8000-000000000003', 'vendor', (select id from vendors), null, 10000, 'plink_3') \g /dev/null
select pg_temp.expect((select fee from payments where order_id = 'plink_3') = 300, 'three percent after a month');
select pg_temp.expect(pay_paid('k', 'plink_3', 'pay_3', 10000) and pay_rate('k', '00000000-0000-4000-8000-000000000003', 5) and not pay_rate('k', '00000000-0000-4000-8000-000000000003', 1), 'one rating a payment');
select pay_mark('k', '00000000-0000-4000-8000-000000000003', 'settled', 'pout_3') \g /dev/null
select pg_temp.expect((select (vendor_read('k', id, 'mine')->>'revenue')::int from vendors) = 9700, 'their share');
update vendors set state = 'paid', checked_at = now() - interval '49 hours';
select pg_temp.expect(jsonb_array_length(vendor_nudge('k')) = 1 and vendor_nudge('k') = '[]', 'one reminder');
select vendor_paid('k', id, 'c2') from vendors \g /dev/null
select pg_temp.expect((select reminded_at is not null from vendors), 'a new link does not restart the clock');
update vendors set reminded_at = now() - interval '49 hours';
select vendor_nudge('k') \g /dev/null
select pg_temp.expect((select state from vendors) = 'expired', 'then it expires');
select pg_temp.expect((select vendor_remove('k', id, 'mine') from vendors) = 'ok', 'taken down when they ask');
select pg_temp.expect(not exists (select 1 from vendor_photos), 'photos go too');

-- Shared trips.
set role anon;
select bot_take('k', repeat('c', 40), 'web', 5, null) \g /dev/null
create temp table t as select bot_save('k', repeat('c', 40), 'web', 'Trip', array['Agra'], '{"days": []}', 'own', null, current_date, null) as id;
select pg_temp.expect((select trip_vote('k', id, ' Asha ', true) = 'ok' and trip_vote('k', id, 'Asha', false) = 'ok' and trip_vote('k', id, 'see www.x.com', true) = 'text' from t), 'friends answer');
select pg_temp.expect((select trip_read('k', id)->'votes' = '[{"name": "Asha", "yes": false}]' from t), 'the last answer counts');
select pg_temp.expect((select not trip_split('k', id, 'friend', '{}') and trip_split('k', id, 'own', '{"total": 900}') from t), 'only the maker splits');
select pg_temp.expect((select not trip_after('k', id, null, repeat('d', 40), true, 3, null) and trip_after('k', id, null, repeat('c', 40), true, 3, null) and trip_after('k', id, 'own', null, null, null, 'more chai') from t), 'only the maker says how it went');
reset role;
select pg_temp.expect((select went and rating = 3 and note = 'more chai' from bot_trips where who = repeat('c', 40)), 'answers add up');

-- WhatsApp and jobs.
set role anon;
select pg_temp.expect(bot_first('k', 'wamid.1') and not bot_first('k', 'wamid.1'), 'a message counts once');
select queue_add('k', repeat('f', 40), '919876543210', '2 days in Agra') \g /dev/null
select pg_temp.expect(queue_due('k') = '[]', 'the queue waits ten minutes');
reset role;
update bot_queue set next_at = now();
select pg_temp.expect(jsonb_array_length(queue_due('k')) = 1 and queue_due('k') = '[]', 'then hands it out once');
insert into bot_trips (who, owner_hash, channel, title, plan, phone, ends_on) values (repeat('f', 40), '\x00', 'whatsapp', 'Agra', '{}', '919876543210', current_date - 3);
select pg_temp.expect(jsonb_array_length(after_due('k')) = 1 and after_due('k') = '[]', 'asked once after the trip');
select pg_temp.expect(after_latest('k', repeat('f', 40)) is not null, 'and their answer finds it');
select channel_add('k', '[{"channel": "Foodies", "words": "Found this"}, {"channel": "Foodies", "words": "Found that"}]') \g /dev/null
select channel_add('k', '[{"channel": "Foodies", "words": "Found this"}]') \g /dev/null
select pg_temp.expect((select count(*) = 2 from channel_posts), 'the same post is not written twice');
insert into site_checks values (1, now(), true), (2, now(), true), (3, now(), false), (4, now(), null);
select pg_temp.expect((about_numbers('k')->>'uptime')::numeric = 66.67, 'uptime counts finished checks');
select pg_temp.expect(weekly_copy('k') ? 'traveller_picks' and position('_hash' in weekly_copy('k')::text) = 0, 'the weekly copy has no secrets');
