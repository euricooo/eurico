-- EURICO PORTFOLIO: initial Supabase schema
-- Jalankan seluruh file ini di Supabase Dashboard > SQL Editor > New query.
create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table
  public.admin_users enable row level security;

revoke all on public.admin_users
from
  anon;

grant
select
  on public.admin_users to authenticated;

drop policy if exists "Admin can read own admin record" on public.admin_users;

create policy "Admin can read own admin record" on public.admin_users for
select
  to authenticated using (
    user_id = (
      select
        auth.uid()
    )
  );

-- SECURITY DEFINER agar pemeriksaan role bisa membaca daftar admin tanpa policy recursion.
create
or replace function public.is_portfolio_admin() returns boolean language sql stable security definer
set
  search_path = '' as $ $
select
  exists (
    select
      1
    from
      public.admin_users a
    where
      a.user_id = (
        select
          auth.uid()
      )
  );

$ $;

revoke all on function public.is_portfolio_admin()
from
  public;

grant execute on function public.is_portfolio_admin() to anon,
authenticated;

create table if not exists public.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  category text not null check (
    category in (
      'profile',
      'experience',
      'education',
      'skills',
      'projects',
      'certifications',
      'cv',
      'gallery',
      'hobbies',
      'social'
    )
  ),
  title text not null,
  subtitle text,
  description text,
  date_label text,
  url text,
  image_url text,
  file_url text,
  location text,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists portfolio_items_category_order_idx on public.portfolio_items(category, sort_order, created_at desc);

alter table
  public.portfolio_items enable row level security;

grant
select
  on public.portfolio_items to anon,
  authenticated;

grant
insert
,
update
,
  delete on public.portfolio_items to authenticated;

drop policy if exists "Public can read published portfolio items" on public.portfolio_items;

create policy "Public can read published portfolio items" on public.portfolio_items for
select
  to anon,
  authenticated using (
    is_published = true
    or public.is_portfolio_admin()
  );

drop policy if exists "Admins can insert portfolio items" on public.portfolio_items;

create policy "Admins can insert portfolio items" on public.portfolio_items for
insert
  to authenticated with check (public.is_portfolio_admin());

drop policy if exists "Admins can update portfolio items" on public.portfolio_items;

create policy "Admins can update portfolio items" on public.portfolio_items for
update
  to authenticated using (public.is_portfolio_admin()) with check (public.is_portfolio_admin());

drop policy if exists "Admins can delete portfolio items" on public.portfolio_items;

create policy "Admins can delete portfolio items" on public.portfolio_items for delete to authenticated using (public.is_portfolio_admin());

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (
    char_length(name) between 1
    and 100
  ),
  email text not null check (
    char_length(email) between 3
    and 150
  ),
  message text not null check (
    char_length(message) between 1
    and 2000
  ),
  created_at timestamptz not null default now()
);

create index if not exists messages_created_at_idx on public.messages(created_at desc);

alter table
  public.messages enable row level security;

grant
insert
  on public.messages to anon,
  authenticated;

grant
select
,
  delete on public.messages to authenticated;

drop policy if exists "Anyone can send a contact message" on public.messages;

create policy "Anyone can send a contact message" on public.messages for
insert
  to anon,
  authenticated with check (true);

drop policy if exists "Admins can read messages" on public.messages;

create policy "Admins can read messages" on public.messages for
select
  to authenticated using (public.is_portfolio_admin());

drop policy if exists "Admins can delete messages" on public.messages;

create policy "Admins can delete messages" on public.messages for delete to authenticated using (public.is_portfolio_admin());

-- Public bucket untuk aset portofolio (foto, PDF CV/sertifikat, video pendek).
insert into
  storage.buckets (
    id,
    name,
    public,
    file_size_limit,
    allowed_mime_types
  )
values
  (
    'portfolio-files',
    'portfolio-files',
    true,
    10485760,
    array ['image/jpeg','image/png','image/webp','image/gif','application/pdf','video/mp4','video/webm']
  ) on conflict (id) do
update
set
  public = true,
  file_size_limit = 10485760,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view portfolio files" on storage.objects;

create policy "Public can view portfolio files" on storage.objects for
select
  to anon,
  authenticated using (bucket_id = 'portfolio-files');

drop policy if exists "Admins can upload portfolio files" on storage.objects;

create policy "Admins can upload portfolio files" on storage.objects for
insert
  to authenticated with check (
    bucket_id = 'portfolio-files'
    and public.is_portfolio_admin()
  );

drop policy if exists "Admins can update portfolio files" on storage.objects;

create policy "Admins can update portfolio files" on storage.objects for
update
  to authenticated using (
    bucket_id = 'portfolio-files'
    and public.is_portfolio_admin()
  ) with check (
    bucket_id = 'portfolio-files'
    and public.is_portfolio_admin()
  );

drop policy if exists "Admins can delete portfolio files" on storage.objects;

create policy "Admins can delete portfolio files" on storage.objects for delete to authenticated using (
  bucket_id = 'portfolio-files'
  and public.is_portfolio_admin()
);

-- Setelah membuat user admin di Authentication > Users, masukkan UUID user tersebut:
-- insert into public.admin_users (user_id) values ('PASTE-AUTH-USER-UUID-HERE');