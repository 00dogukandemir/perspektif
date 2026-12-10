-- PERSPEKTİF — haber makale taraması önbelleği, makale klasörleri
-- Supabase → SQL Editor içinde bir kez çalıştırın.

-- ---------------------------------------------------------------
-- 1) Haber bazlı makale taraması
--    Bir haber için bir kez taranır; haber kapatılıp açılınca
--    sonuç veritabanından gelir.
-- ---------------------------------------------------------------
create table if not exists public.haber_makaleleri (
  haber_id uuid primary key,
  makaleler jsonb not null default '[]'::jsonb,
  yorum text,
  model text,
  created_at timestamptz not null default now()
);

alter table public.haber_makaleleri enable row level security;

drop policy if exists "Haber makaleleri herkese acik" on public.haber_makaleleri;
create policy "Haber makaleleri herkese acik"
  on public.haber_makaleleri for select
  using (true);

grant select on public.haber_makaleleri to anon, authenticated, service_role;
grant insert, update on public.haber_makaleleri to service_role;

-- ---------------------------------------------------------------
-- 2) Kullanıcının kendi makale klasörleri
-- ---------------------------------------------------------------
create table if not exists public.makale_klasorleri (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  ad text not null,
  created_at timestamptz not null default now()
);

create unique index if not exists makale_klasorleri_ad_tekil
  on public.makale_klasorleri (user_id, lower(ad));

alter table public.makale_klasorleri enable row level security;

drop policy if exists "Kendi makale klasorleri" on public.makale_klasorleri;
create policy "Kendi makale klasorleri"
  on public.makale_klasorleri for select
  using (auth.uid() = user_id);

drop policy if exists "Kullanici klasor ekler" on public.makale_klasorleri;
create policy "Kullanici klasor ekler"
  on public.makale_klasorleri for insert
  with check (auth.uid() = user_id);

drop policy if exists "Kullanici klasor siler" on public.makale_klasorleri;
create policy "Kullanici klasor siler"
  on public.makale_klasorleri for delete
  using (auth.uid() = user_id);

grant select, insert, delete on public.makale_klasorleri to authenticated, service_role;
grant usage, select on sequence public.makale_klasorleri_id_seq to authenticated, service_role;

-- ---------------------------------------------------------------
-- 3) Makale kaydına klasör bağı
--    Klasör silinince makale kalır, klasörsüz olur.
-- ---------------------------------------------------------------
alter table public.makale_kayitlari
  add column if not exists klasor_id bigint references public.makale_klasorleri (id) on delete set null;
