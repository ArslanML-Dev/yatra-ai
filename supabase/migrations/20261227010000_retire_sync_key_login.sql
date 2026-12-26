-- Run after the site that uses sessions is live. The older functions handed
-- the account's permanent key to the browser and took it back as proof.
drop function public.account_signup(text, text, uuid);
drop function public.account_login(text, text);
drop function public.link_auth_account(uuid);
revoke all on function public.get_progress(uuid) from public, anon, authenticated;
revoke all on function public.save_progress(uuid, jsonb) from public, anon, authenticated;

-- Older sign-ins left the key in the browser, so every account gets a new one.
do $$
declare
  old uuid;
  fresh uuid;
begin
  for old in select sync_key from traveller_auth_links union select sync_key from traveller_accounts loop
    fresh := gen_random_uuid();
    update traveller_auth_links set sync_key = fresh where sync_key = old;
    update traveller_accounts set sync_key = fresh where sync_key = old;
    update traveller_progress set device_id = fresh where device_id = old;
    update traveller_preferences set device_id = fresh where device_id = old;
    update account_sessions set sync_key = fresh where sync_key = old;
    update account_two_step set sync_key = fresh where sync_key = old;
  end loop;
end $$;
