-- PERSPEKTİF365: uygulama içi bildirimler ve kullanıcı bazlı öngörü takibi
-- Supabase SQL Editor içinde bir kez çalıştırın.
create table if not exists public.uygulama_bildirimleri (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  body text not null default '',
  url text not null default '/',
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index if not exists uygulama_bildirimleri_user_created_idx on public.uygulama_bildirimleri (user_id, created_at desc);
alter table public.uygulama_bildirimleri enable row level security;
revoke all on table public.uygulama_bildirimleri from anon, authenticated;
drop policy if exists "Kullanici kendi uygulama bildirimlerini gunceller" on public.uygulama_bildirimleri;
drop policy if exists "Kullanici kendi uygulama bildirimlerini okur" on public.uygulama_bildirimleri;
create policy "Kullanici kendi uygulama bildirimlerini okur" on public.uygulama_bildirimleri for select to authenticated using ((select auth.uid()) = user_id);
grant select on public.uygulama_bildirimleri to authenticated;
grant all on public.uygulama_bildirimleri to service_role;

create table if not exists public.ongoru_takipleri (
  user_id uuid not null references auth.users(id) on delete cascade,
  haber_id uuid not null references public.haberler(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, haber_id)
);
create index if not exists ongoru_takipleri_haber_idx on public.ongoru_takipleri (haber_id);
alter table public.ongoru_takipleri enable row level security;
revoke all on table public.ongoru_takipleri from anon, authenticated;
drop policy if exists "Kullanici kendi ongoru takiplerini okur" on public.ongoru_takipleri;
create policy "Kullanici kendi ongoru takiplerini okur" on public.ongoru_takipleri for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Kullanici kendi ongoru takibini ekler" on public.ongoru_takipleri;
create policy "Kullanici kendi ongoru takibini ekler" on public.ongoru_takipleri for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Kullanici kendi ongoru takibini siler" on public.ongoru_takipleri;
create policy "Kullanici kendi ongoru takibini siler" on public.ongoru_takipleri for delete to authenticated using ((select auth.uid()) = user_id);
grant select, insert, delete on public.ongoru_takipleri to authenticated;
grant all on public.ongoru_takipleri to service_role;
