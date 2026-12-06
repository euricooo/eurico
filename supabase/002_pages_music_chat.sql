-- EURICO PORTFOLIO: migrasi 002 (halaman terpisah, ikon, music, live chat)
-- Aman dijalankan berulang (idempotent). TIDAK menghapus data lama.
-- Jalankan SETELAH setup.sql, di Supabase Dashboard > SQL Editor > New query.

-- 1) Kategori baru: tools, visual_projects, music (+ kolom icon) ---------------
do $mig$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.portfolio_items'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%category%'
  loop
    execute format('alter table public.portfolio_items drop constraint %I', c.conname);
  end loop;
end
$mig$;

alter table public.portfolio_items
  add constraint portfolio_items_category_check check (category in (
    'profile','experience','education','skills','tools','projects',
    'visual_projects','certifications','cv','gallery','hobbies','social','music'
  ));

alter table public.portfolio_items add column if not exists icon text;

-- 2) Storage: izinkan file audio (musik), batas 20 MB ---------------------------
update storage.buckets
set file_size_limit = 20971520,
    allowed_mime_types = array[
      'image/jpeg','image/png','image/webp','image/gif','image/svg+xml',
      'application/pdf','video/mp4','video/webm',
      'audio/mpeg','audio/mp3','audio/ogg','audio/wav','audio/x-wav',
      'audio/webm','audio/aac','audio/mp4','audio/x-m4a'
    ]
where id = 'portfolio-files';

-- 3) Live chat -------------------------------------------------------------------
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  client_id text not null check (char_length(client_id) between 8 and 64),
  nickname text not null check (char_length(nickname) between 1 and 40),
  body text not null check (char_length(body) between 1 and 500),
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists chat_messages_created_at_idx on public.chat_messages(created_at desc);
create index if not exists chat_messages_client_idx on public.chat_messages(client_id, created_at desc);

alter table public.chat_messages enable row level security;

grant select, insert on public.chat_messages to anon, authenticated;
grant delete on public.chat_messages to authenticated;

drop policy if exists "Anyone can read chat" on public.chat_messages;
create policy "Anyone can read chat" on public.chat_messages
  for select to anon, authenticated using (true);

-- Pengunjung hanya boleh mengirim pesan biasa; label admin hanya untuk admin asli.
drop policy if exists "Anyone can post chat" on public.chat_messages;
create policy "Anyone can post chat" on public.chat_messages
  for insert to anon, authenticated
  with check (is_admin = false or public.is_portfolio_admin());

drop policy if exists "Admins can delete chat" on public.chat_messages;
create policy "Admins can delete chat" on public.chat_messages
  for delete to authenticated using (public.is_portfolio_admin());

-- Pembatas dasar anti-spam: maks. 12 pesan / menit per perangkat, jeda 1 detik.
create or replace function public.chat_rate_limit() returns trigger
language plpgsql security definer set search_path = '' as $fn$
begin
  if new.is_admin then
    return new;
  end if;
  if exists (
    select 1 from public.chat_messages
    where client_id = new.client_id and created_at > now() - interval '1 second'
  ) then
    raise exception 'Terlalu cepat. Tunggu sebentar.';
  end if;
  if (
    select count(*) from public.chat_messages
    where client_id = new.client_id and created_at > now() - interval '1 minute'
  ) >= 12 then
    raise exception 'Terlalu banyak pesan. Coba lagi sebentar lagi.';
  end if;
  return new;
end
$fn$;

drop trigger if exists chat_rate_limit_trg on public.chat_messages;
create trigger chat_rate_limit_trg before insert on public.chat_messages
  for each row execute function public.chat_rate_limit();

-- Realtime: kirim perubahan tabel chat ke browser.
do $rt$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'chat_messages'
  ) then
    alter publication supabase_realtime add table public.chat_messages;
  end if;
end
$rt$;
