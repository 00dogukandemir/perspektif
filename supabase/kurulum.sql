-- PERSPEKTİF — takip / profil / uzman şerhi politikaları
-- Supabase → SQL Editor içinde bir kez çalıştırın.
-- Mevcut verileri silmez; yalnızca eksik tablo ve politikaları ekler.

-- ---------------------------------------------------------------
-- 1) Takip ilişkileri
-- ---------------------------------------------------------------
create table if not exists public.takip_iliskileri (
  id bigserial primary key,
  takip_eden_id uuid not null references auth.users (id) on delete cascade,
  takip_edilen_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (takip_eden_id, takip_edilen_id)
);

alter table public.takip_iliskileri enable row level security;

drop policy if exists "Takip listesi herkese acik" on public.takip_iliskileri;
create policy "Takip listesi herkese acik"
  on public.takip_iliskileri for select
  using (true);

drop policy if exists "Kullanici kendi takibini ekler" on public.takip_iliskileri;
create policy "Kullanici kendi takibini ekler"
  on public.takip_iliskileri for insert
  with check (auth.uid() = takip_eden_id);

drop policy if exists "Kullanici kendi takibini siler" on public.takip_iliskileri;
create policy "Kullanici kendi takibini siler"
  on public.takip_iliskileri for delete
  using (auth.uid() = takip_eden_id);

-- ---------------------------------------------------------------
-- 2) Profiller (Kişiler & Uzmanlar paneli için okunabilir olmalı)
-- ---------------------------------------------------------------
alter table public.profiller enable row level security;

drop policy if exists "Profiller herkese acik" on public.profiller;
create policy "Profiller herkese acik"
  on public.profiller for select
  using (true);

drop policy if exists "Kullanici kendi profilini yazar" on public.profiller;
create policy "Kullanici kendi profilini yazar"
  on public.profiller for insert
  with check (auth.uid() = id);

drop policy if exists "Kullanici kendi profilini gunceller" on public.profiller;
create policy "Kullanici kendi profilini gunceller"
  on public.profiller for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ---------------------------------------------------------------
-- 3) Araştırma kayıtları / uzman şerhleri
--    Herkes yalnızca yayınlanmış (herkese_acik = true) şerhleri görür,
--    kullanıcı kendi kayıtlarının tamamını görür.
-- ---------------------------------------------------------------
alter table public.kullanici_kayitlari enable row level security;

drop policy if exists "Yayinlanan serhler veya kendi kayitlari" on public.kullanici_kayitlari;
create policy "Yayinlanan serhler veya kendi kayitlari"
  on public.kullanici_kayitlari for select
  using (herkese_acik = true or auth.uid() = user_id);

drop policy if exists "Kullanici kendi kaydini ekler" on public.kullanici_kayitlari;
create policy "Kullanici kendi kaydini ekler"
  on public.kullanici_kayitlari for insert
  with check (auth.uid() = user_id);

drop policy if exists "Kullanici kendi kaydini gunceller" on public.kullanici_kayitlari;
create policy "Kullanici kendi kaydini gunceller"
  on public.kullanici_kayitlari for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Kullanici kendi kaydini siler" on public.kullanici_kayitlari;
create policy "Kullanici kendi kaydini siler"
  on public.kullanici_kayitlari for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------
-- 4) Yorumlar (silmeyi yalnızca yorum sahibi yapabilir)
-- ---------------------------------------------------------------
alter table public.haber_yorumlari enable row level security;

drop policy if exists "Yorumlar herkese acik" on public.haber_yorumlari;
create policy "Yorumlar herkese acik"
  on public.haber_yorumlari for select
  using (true);

drop policy if exists "Kullanici kendi yorumunu yazar" on public.haber_yorumlari;
create policy "Kullanici kendi yorumunu yazar"
  on public.haber_yorumlari for insert
  with check (auth.uid() = user_id);

drop policy if exists "Kullanici kendi yorumunu siler" on public.haber_yorumlari;
create policy "Kullanici kendi yorumunu siler"
  on public.haber_yorumlari for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------
-- 5) Tablo izinleri
--    RLS politikaları tek başına yetmez; giriş yapmış kullanıcı rolünün
--    tablo izni de olmalıdır. Bu izinler eksikse takip kaydı sessizce
--    kaybolur, profil ve arşiv okumaları boş döner.
-- ---------------------------------------------------------------
grant usage on schema public to anon, authenticated, service_role;

-- Misafir okuma: Kişiler paneli, profil penceresi ve haber altındaki herkese
-- açık uzman şerhleri giriş yapmadan da görünmeli. RLS satırları zaten
-- sınırlıyor (profiller herkese açık, kayıtlar yalnızca herkese_acik = true).
grant select on public.profiller to anon;
-- Herkese açık şerhler /api/serhler üzerinden güvenli görünümden sunulur.
-- Tarayıcı rolleri kişisel_not kolonunu hiçbir zaman doğrudan okuyamaz.

grant select, insert, delete on public.takip_iliskileri to authenticated, service_role;
grant select, insert, update on public.profiller to authenticated, service_role;
revoke select on public.kullanici_kayitlari from anon, authenticated;
grant select (
  id, user_id, haber_id, kayitli, okundu, updated_at, klasor,
  herkese_acik, alinti_metni, yazar_adi, yazar_unvan,
  yazar_uzmanlik, anonim
) on public.kullanici_kayitlari to authenticated;
grant insert, update, delete on public.kullanici_kayitlari to authenticated;
grant select, insert, update, delete on public.kullanici_kayitlari to service_role;
grant select, insert, delete on public.haber_yorumlari to authenticated, service_role;

-- bigserial kimlik kolonları için dizi izni (takip kaydı eklerken gerekir).
grant usage, select on all sequences in schema public to authenticated, service_role;

-- ---------------------------------------------------------------
-- 6) Günlük okuma makale kayıtları
-- ---------------------------------------------------------------
create table if not exists public.makale_kayitlari (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  paper_id text,
  title text not null,
  url text,
  pdf_url text,
  authors jsonb default '[]'::jsonb,
  year integer,
  citation_count integer default 0,
  journal text,
  kategori text,
  not_metni text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.makale_kayitlari enable row level security;

drop policy if exists "Kendi makale kayitlari" on public.makale_kayitlari;
create policy "Kendi makale kayitlari"
  on public.makale_kayitlari for select
  using (auth.uid() = user_id);

drop policy if exists "Kullanici makale kaydi ekler" on public.makale_kayitlari;
create policy "Kullanici makale kaydi ekler"
  on public.makale_kayitlari for insert
  with check (auth.uid() = user_id);

drop policy if exists "Kullanici makale kaydini gunceller" on public.makale_kayitlari;
create policy "Kullanici makale kaydini gunceller"
  on public.makale_kayitlari for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Kullanici makale kaydini siler" on public.makale_kayitlari;
create policy "Kullanici makale kaydini siler"
  on public.makale_kayitlari for delete
  using (auth.uid() = user_id);

grant select, insert, update, delete on public.makale_kayitlari to authenticated, service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;

-- Not: Uzman şerhi yayınlama yetkisi uygulama tarafında akademisyen
-- kimliğiyle sınırlandırıldı. Veritabanı seviyesinde de zorunlu kılmak
-- isterseniz, yayınlama işlemini bir Edge Function üzerinden yapmanız gerekir.
