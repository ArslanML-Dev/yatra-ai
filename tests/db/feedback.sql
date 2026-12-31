-- Traveller feedback: anyone may answer, only the owner reads.
create or replace function pg_temp.expect(ok boolean, what text) returns void language plpgsql as $$
begin if ok is not true then raise exception 'FAILED: %', what; end if; end $$;

select pg_temp.expect(feedback_add('bara-imambara', true, ''), 'a yes is enough');
select pg_temp.expect(feedback_add('bara-imambara', false, '  Shut at 4 PM  '), 'a no with words');
select pg_temp.expect(feedback_add('trip', true, null), 'and trips');
select pg_temp.expect(not feedback_add('Bad Id!', true, '') and not feedback_add('trip', null, '') and not feedback_add('trip', true, repeat('a', 301)), 'nonsense is refused');
select pg_temp.expect((select words from traveller_feedback where not good) = 'Shut at 4 PM', 'words are trimmed');
insert into traveller_feedback (about, good) select 'trip', true from generate_series(1, 497);
select pg_temp.expect(not feedback_add('trip', true, ''), '500 a day is the most');
delete from traveller_feedback where about = 'trip';

do $$ begin perform feedback_report(); raise exception 'FAILED: a stranger reads the feedback'; exception when others then if sqlerrm <> 'not_admin' then raise; end if; end $$;
insert into auth.users values ('00000000-0000-4000-8000-00000000000f', 'owner@x');
insert into usage_admins select id from auth.users where email = 'owner@x';
select set_config('test.uid', '00000000-0000-4000-8000-00000000000f', false) \g /dev/null
select pg_temp.expect((feedback_report()->'totals'->0->>'bad')::int = 1 and jsonb_array_length(feedback_report()->'words') = 1, 'the owner sees both');

set role anon;
do $$ begin perform 1 from traveller_feedback; raise exception 'FAILED: anon reads feedback'; exception when insufficient_privilege then null; end $$;
do $$ begin perform feedback_report(); raise exception 'FAILED: anon opens the report'; exception when insufficient_privilege then null; end $$;
select feedback_add('la-martiniere', true, '') \g /dev/null
