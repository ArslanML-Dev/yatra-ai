-- Small businesses: a listing, a ₹1 check, a link to confirm, and money owed to them.
-- new -> paid (₹1 reached the UPI ID) -> verified (they opened the link we sent to their phone). Only verified ones are shown.

alter table public.vendors add column flagged_at timestamptz;
alter table public.payments add column stars smallint check (stars between 1 and 5);

create or replace function private.vendor_card(v public.vendors) returns jsonb language sql stable set search_path = public as $$
  select jsonb_build_object('id', v.id, 'name', v.name, 'vpa', v.vpa, 'category', v.category, 'city', v.city, 'hours', v.hours, 'about', v.about,
    'state', v.state, 'since', (v.verified_at at time zone 'Asia/Kolkata')::date,
    'stars', (select round(avg(stars), 1) from payments where vendor_id = v.id and stars is not null),
    'rated', (select count(*) from payments where vendor_id = v.id and stars is not null));
$$;

create or replace function public.vendor_add(p_key text, p_vendor jsonb, p_photos text[], p_manage text) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  fresh uuid;
  v jsonb;
  pics bytea[];
begin
  perform private.must_be_site(p_key);
  select jsonb_object_agg(key, private.pick_tidy(value)) into v from jsonb_each_text(p_vendor);
  if (select count(*) from vendors) >= 1000 then return jsonb_build_object('error', 'full'); end if;
  if exists (select 1 from vendors where lower(vpa) = lower(v->>'vpa') and state in ('new', 'paid', 'verified'))
    or (select count(*) from vendors where phone = v->>'phone' and state <> 'expired') >= 3 then return jsonb_build_object('error', 'twice'); end if;
  if not (private.pick_text_ok(v->>'name') and private.pick_text_ok(v->>'about') and private.pick_text_ok(v->>'hours') and private.pick_text_ok(v->>'city')) then return jsonb_build_object('error', 'text'); end if;
  select array_agg(decode(x, 'base64') order by n) into pics from unnest(p_photos) with ordinality as t(x, n);
  if coalesce(cardinality(pics), 0) <> 3 or exists (select 1 from unnest(pics) x where not private.pick_photo_ok(x)) then return jsonb_build_object('error', 'photo'); end if;
  insert into vendors (manage_hash, name, vpa, phone, category, city, hours, about)
    values (sha256(convert_to(p_manage, 'UTF8')), v->>'name', v->>'vpa', v->>'phone', v->>'category', v->>'city', v->>'hours', v->>'about') returning id into fresh;
  insert into vendor_photos select fresh, n, x from unnest(pics) with ordinality as t(x, n);
  return jsonb_build_object('id', fresh);
exception when check_violation or not_null_violation or invalid_parameter_value then return jsonb_build_object('error', 'text');
end;
$$;

-- A listing as anyone sees it. With the owner's secret it also carries their numbers, in paise.
create or replace function public.vendor_read(p_key text, p_id uuid, p_manage text default null) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v vendors%rowtype;
begin
  perform private.must_be_site(p_key);
  select * into v from vendors where id = p_id and state <> 'removed';
  if p_manage is not null then
    if v.manage_hash is distinct from sha256(convert_to(p_manage, 'UTF8')) then return null; end if;
    return private.vendor_card(v) || (select jsonb_build_object('scans', v.scans, 'bookings', count(*) filter (where state <> 'refunded'),
      'revenue', coalesce(sum(amount - fee) filter (where state = 'settled'), 0), 'coming', coalesce(sum(amount - fee) filter (where state in ('paid', 'held')), 0))
      from payments where vendor_id = p_id and kind = 'vendor' and state not in ('created', 'failed'));
  end if;
  return case when v.state = 'verified' then private.vendor_card(v) end;
end;
$$;

create or replace function public.vendor_list(p_key text) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform private.must_be_site(p_key);
  return (select coalesce(jsonb_agg(private.vendor_card(v) order by v.verified_at desc), '[]'::jsonb) from vendors v where state = 'verified');
end;
$$;

create or replace function public.vendor_photo(p_key text, p_id uuid, p_n int) returns text language plpgsql stable security definer set search_path = public as $$
begin
  perform private.must_be_site(p_key);
  return (select encode(jpeg, 'base64') from vendor_photos p join vendors v on v.id = p.vendor_id where v.id = p_id and n = p_n and v.state = 'verified');
end;
$$;

create or replace function public.vendor_scan(p_key text, p_id uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  perform private.must_be_site(p_key);
  update vendors set scans = scans + 1 where id = p_id and state = 'verified';
end;
$$;

-- The owner takes the listing down. Money records stay, as the law asks; the rest goes.
create or replace function public.vendor_remove(p_key text, p_id uuid, p_manage text) returns text language plpgsql security definer set search_path = public as $$
begin
  perform private.must_be_site(p_key);
  if exists (select 1 from payments where vendor_id = p_id and state in ('paid', 'held')) then return 'money'; end if;
  delete from vendors where id = p_id and manage_hash = sha256(convert_to(p_manage, 'UTF8'));
  return case when found then 'ok' else 'no' end;
end;
$$;

-- The ₹1 arrived, or a new link is needed; a new link doesn't restart the clock. Keeps the hash of the confirming link and hands back what is needed to send it.
create or replace function private.vendor_paid(p_id uuid, p_confirm text) returns jsonb language sql set search_path = public as $$
  update vendors set state = 'paid', confirm_hash = sha256(convert_to(p_confirm, 'UTF8')), checked_at = case when state = 'paid' then checked_at else now() end, reminded_at = case when state = 'paid' then reminded_at end
    where id = p_id and state in ('new', 'paid', 'expired') returning jsonb_build_object('id', id, 'name', name, 'phone', phone);
$$;
create or replace function public.vendor_paid(p_key text, p_id uuid, p_confirm text) returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform private.must_be_site(p_key);
  return private.vendor_paid(p_id, p_confirm);
end;
$$;
create or replace function public.vendor_confirm(p_key text, p_id uuid, p_confirm text) returns boolean language plpgsql security definer set search_path = public as $$
begin
  perform private.must_be_site(p_key);
  update vendors set state = 'verified', verified_at = coalesce(verified_at, now())
    where id = p_id and state in ('paid', 'verified') and confirm_hash = sha256(convert_to(p_confirm, 'UTF8'));
  return found;
end;
$$;
-- 48 hours without an answer: one reminder. 48 more: the listing expires. Each reminder is handed out once.
create or replace function public.vendor_nudge(p_key text) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  due jsonb;
begin
  perform private.must_be_site(p_key);
  update vendors set state = 'expired' where (state = 'paid' and reminded_at < now() - interval '48 hours') or (state = 'new' and created_at < now() - interval '30 days');
  with r as (update vendors set reminded_at = now() where state = 'paid' and reminded_at is null and checked_at < now() - interval '48 hours' returning id, name, phone)
    select coalesce(jsonb_agg(to_jsonb(r)), '[]'::jsonb) into due from r;
  return due;
end;
$$;

-- Money. created -> paid (Razorpay has it) -> settled (sent on). A payout that bounces waits a day (held), is tried once more, then goes back.
create or replace function public.pay_new(p_key text, p_id uuid, p_kind text, p_vendor uuid, p_who text, p_amount int, p_order text) returns boolean language plpgsql security definer set search_path = public as $$
declare
  since timestamptz;
begin
  perform private.must_be_site(p_key);
  if p_kind = 'vendor' then
    select verified_at into since from vendors where id = p_vendor and state = 'verified' and flagged_at is null;
    if since is null then return false; end if;
  end if;
  insert into payments (id, kind, vendor_id, who, amount, fee, order_id)
    values (p_id, p_kind, p_vendor, p_who, p_amount, case when p_kind = 'vendor' and since < now() - interval '30 days' then round(p_amount * 0.03) else 0 end, p_order);
  return true;
end;
$$;
-- Razorpay may tell us more than once; only the first counts.
create or replace function public.pay_paid(p_key text, p_order text, p_payment text, p_amount int) returns boolean language plpgsql security definer set search_path = public as $$
begin
  perform private.must_be_site(p_key);
  update payments set state = 'paid', payment_id = p_payment, changed_at = now(), next_try_at = case when kind = 'vendor' then now() end
    where order_id = p_order and state = 'created' and amount = p_amount;
  return found;
end;
$$;
-- Hands out what needs a payout or a refund, and looks again in 5 minutes in case the server stops half way.
create or replace function public.pay_due(p_key text) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  due jsonb;
begin
  perform private.must_be_site(p_key);
  with d as (select id from payments where next_try_at <= now() order by next_try_at limit 10 for update skip locked),
    u as (update payments p set next_try_at = now() + interval '5 minutes' from d where p.id = d.id returning p.*)
    select coalesce(jsonb_agg(jsonb_build_object('id', u.id, 'payment', u.payment_id, 'send', u.amount - u.fee, 'tries', u.tries, 'refund', u.tries >= 2 or v.id is null, 'vpa', v.vpa, 'name', v.name, 'phone', v.phone)), '[]'::jsonb)
    into due from u left join vendors v on v.id = u.vendor_id;
  return due;
end;
$$;
-- 'sent' the payout was accepted, 'settled' it arrived, 'bounced' it came back, 'refunded' the traveller has the money again.
create or replace function public.pay_mark(p_key text, p_id uuid, p_what text, p_transfer text default null) returns void language plpgsql security definer set search_path = public as $$
declare
  p payments%rowtype;
begin
  perform private.must_be_site(p_key);
  select * into p from payments where id = p_id and state in ('paid', 'held') for update;
  if not found or (p_what in ('settled', 'bounced') and p.transfer_id is not null and p.transfer_id is distinct from coalesce(p_transfer, p.transfer_id)) then return; end if;
  if p_what = 'sent' then update payments set transfer_id = p_transfer, next_try_at = null, changed_at = now() where id = p_id;
  elsif p_what = 'settled' then update payments set state = 'settled', transfer_id = coalesce(p_transfer, transfer_id), next_try_at = null, changed_at = now() where id = p_id;
  elsif p_what = 'bounced' then update payments set state = 'held', transfer_id = null, tries = tries + 1, changed_at = now(), next_try_at = now() + case when tries = 0 then interval '24 hours' else interval '0' end where id = p_id;
  elsif p_what = 'refunded' then
    update payments set state = 'refunded', next_try_at = null, changed_at = now() where id = p_id;
    update vendors set flagged_at = now() where id = p.vendor_id;
  end if;
end;
$$;
-- Only someone who paid can rate, once. The payment's id is their secret.
create or replace function public.pay_rate(p_key text, p_id uuid, p_stars int) returns boolean language plpgsql security definer set search_path = public as $$
begin
  perform private.must_be_site(p_key);
  update payments set stars = p_stars where id = p_id and kind = 'vendor' and state in ('paid', 'held', 'settled') and stars is null and p_stars between 1 and 5;
  return found;
end;
$$;

revoke all on function private.vendor_card(public.vendors), private.vendor_paid(uuid, text) from public, anon, authenticated;
do $$ declare f text; begin
  foreach f in array array['vendor_add(text, jsonb, text[], text)', 'vendor_read(text, uuid, text)', 'vendor_list(text)', 'vendor_photo(text, uuid, int)', 'vendor_scan(text, uuid)',
    'vendor_remove(text, uuid, text)', 'vendor_paid(text, uuid, text)', 'vendor_confirm(text, uuid, text)', 'vendor_nudge(text)', 'pay_new(text, uuid, text, uuid, text, int, text)',
    'pay_paid(text, text, text, int)', 'pay_due(text)', 'pay_mark(text, uuid, text, text)', 'pay_rate(text, uuid, int)'] loop
    execute 'revoke all on function public.' || f || ' from public, authenticated';
    execute 'grant execute on function public.' || f || ' to anon';
  end loop;
end $$;

-- Only when money is waiting: ask the site to try again. The address takes no input, so it needs no secret.
select cron.schedule('yatra-pay-retry', '*/5 * * * *', $$
  select net.http_post('https://yatra-ai-xi.vercel.app/api/pay/retry', timeout_milliseconds => 30000) where exists (select 1 from public.payments where next_try_at <= now())
$$);
