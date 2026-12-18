-- Telegram alerts were removed; alerts go by WhatsApp, SMS and email.
drop function if exists public.link_telegram(text, bigint, text);
drop function if exists public.telegram_chats(text[]);
drop function if exists public.telegram_linked(text[]);
drop table if exists public.sos_telegram_links;
