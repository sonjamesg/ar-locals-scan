-- Quick internal desk chat (staff devices). Additive only.
-- Same pattern as staff_feedback: table has forced RLS and no anon/authenticated grants,
-- access only via SECURITY DEFINER RPCs. Realtime via public broadcast channel 'desk-chat'
-- (sent from the RPC), so no table read policy is needed.

create table if not exists public.desk_chat_messages (
  id uuid primary key default gen_random_uuid(),
  device_id text not null,
  device_name text not null,
  body text not null,
  created_at timestamptz not null default now(),
  constraint desk_chat_body_len check (char_length(body) between 1 and 1000),
  constraint desk_chat_name_len check (char_length(device_name) between 1 and 40),
  constraint desk_chat_device_len check (char_length(device_id) between 8 and 64)
);

create index if not exists desk_chat_messages_created_at_idx on public.desk_chat_messages (created_at desc);

alter table public.desk_chat_messages enable row level security;
alter table public.desk_chat_messages force row level security;
revoke all on table public.desk_chat_messages from anon, authenticated, public;
grant all on table public.desk_chat_messages to postgres, service_role;

create or replace function public.list_desk_chat(p_limit int default 100)
returns table (id uuid, device_id text, device_name text, body text, created_at timestamptz)
language sql
stable
security definer
set search_path to 'public'
as $fn$
  select * from (
    select m.id, m.device_id, m.device_name, m.body, m.created_at
    from public.desk_chat_messages m
    where m.created_at > now() - interval '30 days'
    order by m.created_at desc
    limit greatest(1, least(coalesce(p_limit, 100), 200))
  ) t order by t.created_at asc;
$fn$;

create or replace function public.send_desk_chat(p_device_id text, p_device_name text, p_body text)
returns table (id uuid, device_id text, device_name text, body text, created_at timestamptz)
language plpgsql
security definer
set search_path to 'public'
as $fn$
declare r public.desk_chat_messages; b text; n text; d text;
begin
  b := trim(both from coalesce(p_body, ''));
  n := trim(both from coalesce(p_device_name, ''));
  d := trim(both from coalesce(p_device_id, ''));
  if b = '' then raise exception 'Message cannot be blank'; end if;
  if char_length(b) > 1000 then raise exception 'Message is too long (max 1000 characters)'; end if;
  if n = '' or char_length(n) > 40 then raise exception 'Device name must be 1 to 40 characters'; end if;
  if char_length(d) < 8 or char_length(d) > 64 then raise exception 'Bad device id'; end if;
  -- tidy only this table: drop anything older than 30 days
  delete from public.desk_chat_messages x where x.created_at < now() - interval '30 days';
  insert into public.desk_chat_messages(device_id, device_name, body) values (d, n, b) returning * into r;
  perform realtime.send(
    jsonb_build_object('id', r.id, 'device_id', r.device_id, 'device_name', r.device_name, 'body', r.body, 'created_at', r.created_at),
    'msg', 'desk-chat', false);
  return query select r.id, r.device_id, r.device_name, r.body, r.created_at;
end
$fn$;

revoke all on function public.list_desk_chat(int) from public;
revoke all on function public.send_desk_chat(text, text, text) from public;
grant execute on function public.list_desk_chat(int) to anon, authenticated;
grant execute on function public.send_desk_chat(text, text, text) to anon, authenticated;
