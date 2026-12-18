-- Free automatic SOS alerts over Telegram. When a traveller adds a trusted
-- contact, the app makes a random code; the contact opens
-- t.me/<bot>?start=<code> once and the bot's webhook stores their chat id
-- here. An alert then reaches every linked contact with one tap.
create table public.sos_telegram_links (
  code text primary key check (code ~ '^[A-Za-z0-9_-]{16,40}$'),
  chat_id bigint,
  contact_name text not null default '' check (length(contact_name) <= 40),
  linked_at timestamptz
);
alter table public.sos_telegram_links enable row level security;

create or replace function public.link_telegram(p_code text, p_chat_id bigint, p_name text)
returns boolean language sql security definer set search_path = public as $$
  with up as (
    insert into sos_telegram_links (code, chat_id, contact_name, linked_at)
    values (p_code, p_chat_id, left(coalesce(p_name, ''), 40), now())
    on conflict (code) do update set chat_id = excluded.chat_id, contact_name = excluded.contact_name, linked_at = now()
    returning 1
  ) select exists(select 1 from up);
$$;

create or replace function public.telegram_chats(p_codes text[])
returns bigint[] language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(chat_id), '{}') from sos_telegram_links
  where code = any(p_codes[1:5]) and chat_id is not null;
$$;

create or replace function public.telegram_linked(p_codes text[])
returns text[] language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(code), '{}') from sos_telegram_links
  where code = any(p_codes[1:5]) and chat_id is not null;
$$;

-- The codes are random secrets shared only between the traveller and the
-- contact; every function needs one.
revoke all on function public.link_telegram(text, bigint, text) from public;
revoke all on function public.telegram_chats(text[]) from public;
revoke all on function public.telegram_linked(text[]) from public;
grant execute on function public.link_telegram(text, bigint, text) to anon;
grant execute on function public.telegram_chats(text[]) to anon;
grant execute on function public.telegram_linked(text[]) to anon;
