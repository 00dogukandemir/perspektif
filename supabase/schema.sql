-- ===== kurulum.sql =====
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
grant select on public.kullanici_kayitlari to anon;

grant select, insert, delete on public.takip_iliskileri to authenticated, service_role;
grant select, insert, update on public.profiller to authenticated, service_role;
grant select, insert, update, delete on public.kullanici_kayitlari to authenticated, service_role;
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

-- ===== kimlik.sql =====
-- PERSPEKTİF — Profil kimlik katmanı (avatar, bio, benzersiz @kullanıcıadı)
-- Supabase → SQL Editor içinde bir kez çalıştırın.
-- Mevcut verileri silmez; kolonları, kısıtları, indeksi ve avatar deposunu ekler.

-- ---------------------------------------------------------------
-- 1) Profil kolonları
-- ---------------------------------------------------------------
alter table public.profiller
  add column if not exists handle text,
  add column if not exists bio text,
  add column if not exists avatar_url text;

-- handle: 3-20 karakter, yalnızca küçük harf / rakam / alt çizgi
alter table public.profiller drop constraint if exists profiller_handle_bicim;
alter table public.profiller add constraint profiller_handle_bicim
  check (handle is null or handle ~ '^[a-z0-9_]{3,20}$');

-- bio: en fazla 160 karakter (arayüzde de sınırlı)
alter table public.profiller drop constraint if exists profiller_bio_uzunluk;
alter table public.profiller add constraint profiller_bio_uzunluk
  check (bio is null or char_length(bio) <= 160);

alter table public.profiller drop constraint if exists profiller_avatar_url_bicim;
alter table public.profiller add constraint profiller_avatar_url_bicim
  check (avatar_url is null or avatar_url ~* '^https?://');

-- Büyük/küçük harf duyarsız benzersizlik: "Ali" ile "ali" aynı kullanıcı adıdır.
create unique index if not exists profiller_handle_tekil
  on public.profiller (lower(handle))
  where handle is not null;

-- ---------------------------------------------------------------
-- 2) Mevcut profiller için kullanıcı adı türetme (isteğe bağlı ama önerilir)
--    Ad soyaddan okunabilir bir handle üretir; çakışmada sonuna sayı ekler.
--    Yalnızca handle boş olan satırlara dokunur.
-- ---------------------------------------------------------------
do $$
declare
  kayit record;
  temel text;
  aday text;
  ek int;
begin
  for kayit in
    select id, ad_soyad from public.profiller where handle is null or btrim(handle) = ''
  loop
    temel := lower(translate(coalesce(kayit.ad_soyad, ''),
                            'çğıöşüÇĞİÖŞÜ', 'cgiosuCGIOSU'));
    -- 'İ' küçültmesinin bıraktığı birleşik noktayı (U+0307) temizle
    temel := replace(temel, chr(775), '');
    temel := regexp_replace(temel, '[^a-z0-9]+', '_', 'g');
    temel := btrim(temel, '_');
    temel := left(temel, 16);

    if char_length(temel) < 3 then
      temel := 'okuyucu_' || left(replace(kayit.id::text, '-', ''), 4);
    end if;

    aday := temel;
    ek := 1;
    while exists (
      select 1 from public.profiller p
      where lower(p.handle) = aday and p.id <> kayit.id
    ) loop
      aday := left(temel, 15) || ek::text;
      ek := ek + 1;
    end loop;

    update public.profiller set handle = aday where id = kayit.id;
  end loop;
end $$;

-- ---------------------------------------------------------------
-- 3) Avatar deposu (Supabase Storage)
--    Dosya yolu: avatarlar/<kullanici_uuid>/avatar-<zaman>.<uzanti>
-- ---------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('avatarlar', 'avatarlar', true)
on conflict (id) do update set public = true;

drop policy if exists "Avatarlar herkese acik" on storage.objects;
create policy "Avatarlar herkese acik"
  on storage.objects for select
  using (bucket_id = 'avatarlar');

drop policy if exists "Kullanici kendi avatarini yukler" on storage.objects;
create policy "Kullanici kendi avatarini yukler"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatarlar'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Kullanici kendi avatarini gunceller" on storage.objects;
create policy "Kullanici kendi avatarini gunceller"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'avatarlar'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Kullanici kendi avatarini siler" on storage.objects;
create policy "Kullanici kendi avatarini siler"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'avatarlar'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ---------------------------------------------------------------
-- 4) İzinler
--    profiller için select/insert/update izinleri kurulum.sql içinde
--    verilmişti; yeni kolonlar aynı izinlerle yazılır.
-- ---------------------------------------------------------------
grant select, insert, update on public.profiller to authenticated, service_role;

-- ===== gizlilik.sql =====
-- PERSPEKTİF — profil gizliliği (veritabanı seviyesinde)
-- Supabase → SQL Editor içinde bir kez çalıştırın.
-- Mevcut verileri silmez. Kolonları ekler, okuma kurallarını sıkılaştırır
-- ve maskelenmiş bir okuma görünümü oluşturur.

-- ---------------------------------------------------------------
-- 1) Kolonlar
-- ---------------------------------------------------------------
alter table public.profiller
  add column if not exists updated_at timestamptz not null default now(),
  add column if not exists gizli_profil boolean not null default false,
  add column if not exists gizlilik jsonb not null default '{}'::jsonb,
  add column if not exists onayli boolean not null default false;

-- ---------------------------------------------------------------
-- 2) Gizlilik kontrolü
--    security definer: profiller tablosunun RLS'sini atlar, böylece
--    başka tabloların politikaları da bu kontrolü kullanabilir.
-- ---------------------------------------------------------------
create or replace function public.profil_bolumu_gizli(p_kullanici uuid, p_alan text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select p.gizli_profil is true
             or coalesce((p.gizlilik ->> p_alan)::boolean, false)
        from public.profiller p
       where p.id = p_kullanici
    ),
    false
  );
$$;

revoke all on function public.profil_bolumu_gizli(uuid, text) from public;
grant execute on function public.profil_bolumu_gizli(uuid, text)
  to anon, authenticated, service_role;

-- ---------------------------------------------------------------
-- 3) profiller: tablo satırını yalnızca sahibi doğrudan okuyabilir.
--    Başka kullanıcılar profiller tablosunu sorgularsa satır dönmez.
-- ---------------------------------------------------------------
alter table public.profiller enable row level security;

drop policy if exists "Profiller herkese acik" on public.profiller;
drop policy if exists "Kullanici kendi profilini okur" on public.profiller;
create policy "Kullanici kendi profilini okur"
  on public.profiller for select
  using (auth.uid() = id);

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
-- 4) Herkese açık okuma görünümü
--    Görünüm sahibi (postgres) RLS'yi atlar. Gizli profilin bütün
--    alanları null döner; sahibi kendi satırının tamamını görür.
-- ---------------------------------------------------------------
drop view if exists public.profiller_herkese_acik;
create view public.profiller_herkese_acik as
select
  p.id,
  case when p.id = auth.uid() or p.gizli_profil is not true
       then p.ad_soyad end as ad_soyad,
  case when p.id = auth.uid() or p.gizli_profil is not true
       then p.handle end as handle,
  p.onayli,
  p.gizli_profil,
  p.created_at,
  p.updated_at,
  case when p.id = auth.uid() then p.gizlilik else '{}'::jsonb end as gizlilik,
  case when p.id = auth.uid() or not coalesce((p.gizlilik ->> 'avatar')::boolean, false)
       then p.avatar_url end as avatar_url,
  case when p.id = auth.uid() or not coalesce((p.gizlilik ->> 'bio')::boolean, false)
       then p.bio end as bio,
  case when p.id = auth.uid() or not coalesce((p.gizlilik ->> 'meslek')::boolean, false)
       then p.meslek end as meslek,
  case when p.id = auth.uid() or not coalesce((p.gizlilik ->> 'meslek')::boolean, false)
       then p.unvan end as unvan,
  case when p.id = auth.uid() or not coalesce((p.gizlilik ->> 'kurum')::boolean, false)
       then p.kurum end as kurum,
  case when p.id = auth.uid() or not coalesce((p.gizlilik ->> 'uzmanliklar')::boolean, false)
       then p.uzmanlik_alanlari end as uzmanlik_alanlari
from public.profiller p;

grant select on public.profiller_herkese_acik to anon, authenticated, service_role;

-- ---------------------------------------------------------------
-- 5) Beğeniler / yorumlar / şerhler / takip listesi
--    Gizlenen bölümün satırları başka kullanıcılara hiç dönmez.
--    Sahibi kendi satırlarını her zaman görür.
-- ---------------------------------------------------------------
alter table public.haber_begenileri enable row level security;
alter table public.haber_yorumlari enable row level security;
alter table public.kullanici_kayitlari enable row level security;
alter table public.takip_iliskileri enable row level security;

do $$
declare r record;
begin
  for r in
    select policyname from pg_policies
     where schemaname = 'public'
       and tablename = 'haber_begenileri'
       and cmd = 'SELECT'
  loop
    execute format('drop policy %I on public.haber_begenileri', r.policyname);
  end loop;
end $$;

drop policy if exists "Begeniler gizlilik kurali" on public.haber_begenileri;
create policy "Begeniler gizlilik kurali"
  on public.haber_begenileri for select
  using (
    auth.uid() = user_id
    or not public.profil_bolumu_gizli(user_id, 'begeniler')
  );

do $$
declare r record;
begin
  for r in
    select policyname from pg_policies
     where schemaname = 'public'
       and tablename = 'haber_yorumlari'
       and cmd = 'SELECT'
  loop
    execute format('drop policy %I on public.haber_yorumlari', r.policyname);
  end loop;
end $$;

drop policy if exists "Yorumlar gizlilik kurali" on public.haber_yorumlari;
create policy "Yorumlar gizlilik kurali"
  on public.haber_yorumlari for select
  using (
    auth.uid() = user_id
    or not public.profil_bolumu_gizli(user_id, 'yorumlar')
  );

do $$
declare r record;
begin
  for r in
    select policyname from pg_policies
     where schemaname = 'public'
       and tablename = 'kullanici_kayitlari'
       and cmd = 'SELECT'
  loop
    execute format('drop policy %I on public.kullanici_kayitlari', r.policyname);
  end loop;
end $$;

drop policy if exists "Serhler gizlilik kurali" on public.kullanici_kayitlari;
create policy "Serhler gizlilik kurali"
  on public.kullanici_kayitlari for select
  using (
    auth.uid() = user_id
    or (
      herkese_acik = true
      and not public.profil_bolumu_gizli(user_id, 'serhler')
    )
  );

do $$
declare r record;
begin
  for r in
    select policyname from pg_policies
     where schemaname = 'public'
       and tablename = 'takip_iliskileri'
       and cmd = 'SELECT'
  loop
    execute format('drop policy %I on public.takip_iliskileri', r.policyname);
  end loop;
end $$;

drop policy if exists "Takip gizlilik kurali" on public.takip_iliskileri;
create policy "Takip gizlilik kurali"
  on public.takip_iliskileri for select
  using (
    auth.uid() = takip_eden_id
    or auth.uid() = takip_edilen_id
    or (
      not public.profil_bolumu_gizli(takip_eden_id, 'takip')
      and not public.profil_bolumu_gizli(takip_edilen_id, 'takipciler')
    )
  );

-- ---------------------------------------------------------------
-- 6) Yetkiler
--    Tablo okuma izni kalır; satırları RLS sınırlar. Yazma izinleri
--    kendi profiliyle sınırlıdır.
-- ---------------------------------------------------------------
grant select on public.profiller to anon;
grant select, insert, update on public.profiller to authenticated, service_role;
grant select, insert, delete on public.haber_begenileri to authenticated, service_role;
grant select, insert, delete on public.haber_yorumlari to authenticated, service_role;
grant select, insert, update, delete on public.kullanici_kayitlari to authenticated, service_role;
grant select, insert, delete on public.takip_iliskileri to authenticated, service_role;

-- ===== guvenlik.sql =====
-- PERSPEKTİF — veri güvenliği yaması (RLS, tekil kısıt, tablo izinleri)
-- Supabase → SQL Editor içinde bir kez çalıştırın.
-- Yeniden çalıştırmak güvenlidir: tüm adımlar "if not exists / or replace"
-- ve "drop policy if exists" ile korunur. Mevcut veriyi silmez.
--
-- Amaç:
--   1) Tarayıcıdan gelen istekler haberleri ve haftalık analizi sadece okur.
--   2) Beğeni, oy ve bildirim aboneliği yalnızca kendi satırına yazılır.
--   3) `onConflict` ile yapılan yazmaların dayandığı tekil kısıtlar garanti altına alınır.
--   4) Sunucu rotalarının kullandığı service_role izinleri korunur.

-- ---------------------------------------------------------------
-- 1) haberler — herkes okur, tarayıcı yazamaz
-- ---------------------------------------------------------------
alter table public.haberler enable row level security;

drop policy if exists "Haberler herkese acik" on public.haberler;
create policy "Haberler herkese acik"
  on public.haberler for select
  using (true);

grant select on public.haberler to anon, authenticated;
grant select, insert, update, delete on public.haberler to service_role;
revoke insert, update, delete on public.haberler from anon, authenticated;

-- ---------------------------------------------------------------
-- 2) haftalik_analiz — herkes okur, tarayıcı yazamaz
-- ---------------------------------------------------------------
alter table public.haftalik_analiz enable row level security;

drop policy if exists "Haftalik analiz herkese acik" on public.haftalik_analiz;
create policy "Haftalik analiz herkese acik"
  on public.haftalik_analiz for select
  using (true);

grant select on public.haftalik_analiz to anon, authenticated;
grant select, insert, update, delete on public.haftalik_analiz to service_role;
revoke insert, update, delete on public.haftalik_analiz from anon, authenticated;

-- ---------------------------------------------------------------
-- 3) haber_begenileri — herkes sayıyı görür, beğeni kendi hesabına
-- ---------------------------------------------------------------
alter table public.haber_begenileri enable row level security;

drop policy if exists "Begeniler herkese acik" on public.haber_begenileri;
create policy "Begeniler herkese acik"
  on public.haber_begenileri for select
  using (true);

drop policy if exists "Kullanici kendi begenisini yazar" on public.haber_begenileri;
create policy "Kullanici kendi begenisini yazar"
  on public.haber_begenileri for insert
  with check (auth.uid() = user_id);

drop policy if exists "Kullanici kendi begenisini siler" on public.haber_begenileri;
create policy "Kullanici kendi begenisini siler"
  on public.haber_begenileri for delete
  using (auth.uid() = user_id);

grant select on public.haber_begenileri to anon, authenticated;
grant insert, delete on public.haber_begenileri to authenticated;
grant select, insert, delete on public.haber_begenileri to service_role;
revoke insert, delete, update on public.haber_begenileri from anon;

-- ---------------------------------------------------------------
-- 4) ongoru_oylari — herkes oyları görür, oy kendi hesabına
-- ---------------------------------------------------------------
alter table public.ongoru_oylari enable row level security;

drop policy if exists "Oylar herkese acik" on public.ongoru_oylari;
create policy "Oylar herkese acik"
  on public.ongoru_oylari for select
  using (true);

drop policy if exists "Kullanici kendi oyunu yazar" on public.ongoru_oylari;
create policy "Kullanici kendi oyunu yazar"
  on public.ongoru_oylari for insert
  with check (auth.uid() = user_id);

drop policy if exists "Kullanici kendi oyunu gunceller" on public.ongoru_oylari;
create policy "Kullanici kendi oyunu gunceller"
  on public.ongoru_oylari for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Kullanici kendi oyunu siler" on public.ongoru_oylari;
create policy "Kullanici kendi oyunu siler"
  on public.ongoru_oylari for delete
  using (auth.uid() = user_id);

grant select on public.ongoru_oylari to anon, authenticated;
grant insert, update, delete on public.ongoru_oylari to authenticated;
grant select, insert, update, delete on public.ongoru_oylari to service_role;
revoke insert, update, delete on public.ongoru_oylari from anon;

-- ---------------------------------------------------------------
-- 5) bildirim_abonelikleri — yalnızca kendi aboneliği
--    Abonelikler sunucu rotasından service_role ile yazılır; bu yüzden
--    tarayıcı tarafında yalnızca kendi satırını okuma/silme yeterlidir.
-- ---------------------------------------------------------------
alter table public.bildirim_abonelikleri enable row level security;

drop policy if exists "Kullanici kendi aboneligini gorur" on public.bildirim_abonelikleri;
create policy "Kullanici kendi aboneligini gorur"
  on public.bildirim_abonelikleri for select
  using (auth.uid() = user_id);

drop policy if exists "Kullanici kendi aboneligini siler" on public.bildirim_abonelikleri;
create policy "Kullanici kendi aboneligini siler"
  on public.bildirim_abonelikleri for delete
  using (auth.uid() = user_id);

grant select, delete on public.bildirim_abonelikleri to authenticated;
grant select, insert, update, delete on public.bildirim_abonelikleri to service_role;
revoke select, insert, update, delete on public.bildirim_abonelikleri from anon;

-- ---------------------------------------------------------------
-- 6) Tekil kısıtlar — `upsert(onConflict: ...)` bunlara dayanır.
--    Mevcut mükerrer satır varsa kısıt eklenmez, yalnızca uyarı verilir.
-- ---------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'kullanici_kayitlari_user_haber_tekil'
  ) then
    begin
      alter table public.kullanici_kayitlari
        add constraint kullanici_kayitlari_user_haber_tekil unique (user_id, haber_id);
    exception when others then
      raise notice 'kullanici_kayitlari tekil kısıtı eklenemedi: %', sqlerrm;
    end;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'haber_begenileri_user_haber_tekil'
  ) then
    begin
      alter table public.haber_begenileri
        add constraint haber_begenileri_user_haber_tekil unique (user_id, haber_id);
    exception when others then
      raise notice 'haber_begenileri tekil kısıtı eklenemedi: %', sqlerrm;
    end;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'ongoru_oylari_haber_user_tekil'
  ) then
    begin
      alter table public.ongoru_oylari
        add constraint ongoru_oylari_haber_user_tekil unique (haber_id, user_id);
    exception when others then
      raise notice 'ongoru_oylari tekil kısıtı eklenemedi: %', sqlerrm;
    end;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'haberler_kaynak_url_tekil'
  ) then
    begin
      alter table public.haberler
        add constraint haberler_kaynak_url_tekil unique (kaynak_url);
    exception when others then
      raise notice 'haberler kaynak_url tekil kısıtı eklenemedi: %', sqlerrm;
    end;
  end if;
end $$;

-- ---------------------------------------------------------------
-- 7) Kontrol: politikalar yerinde mi?
-- ---------------------------------------------------------------
select tablename, policyname, cmd
  from pg_policies
 where schemaname = 'public'
   and tablename in (
     'haberler',
     'haftalik_analiz',
     'haber_begenileri',
     'ongoru_oylari',
     'bildirim_abonelikleri'
   )
 order by tablename, policyname;

-- ===== erisim-duzeltme.sql =====
-- Misafir (giriş yapmamış) okuma izinleri
-- Supabase → SQL Editor içinde bir kez çalıştırın.
--
-- Neden: Kişiler & Uzmanlar paneli, profil penceresi ve haber altındaki
-- herkese açık uzman şerhleri giriş yapmadan da okunmalı. Tablo izni
-- verilmediği için bu istekler "permission denied for table profiller"
-- hatası alıyor ve liste boş görünüyordu.
--
-- RLS politikaları değişmez; satır görünürlüğü aynı kalır:
--   profiller          → herkese açık profiller
--   kullanici_kayitlari → yalnızca herkese_acik = true kayıtlar

grant usage on schema public to anon;
grant select on public.profiller to anon;
grant select on public.kullanici_kayitlari to anon;

-- Kontrol: iki satır listelenmeli.
select table_name, privilege_type
  from information_schema.role_table_grants
 where table_schema = 'public'
   and grantee = 'anon'
   and table_name in ('profiller', 'kullanici_kayitlari')
 order by table_name;

-- ===== yonetim.sql =====
-- PERSPEKTİF — yönetim ve uzman onayı
-- Bu dosyayı Supabase → SQL Editor içinde bir kez çalıştırın.
-- Dosyayı yeniden çalıştırmak güvenlidir: tüm adımlar "if not exists" ile korunur.

-- 0) Haber okunma sayacı ve haftalık analiz ek alanları
alter table public.haberler
  add column if not exists okunma_sayisi integer not null default 0;

alter table public.haftalik_analiz
  add column if not exists nabiz jsonb,
  add column if not exists aktorler jsonb default '[]'::jsonb,
  add column if not exists senaryolar jsonb default '[]'::jsonb,
  add column if not exists takvim jsonb default '[]'::jsonb;

-- Okuma sayacını tek adımda artırır. Anonim okuyucu da çağırabilir;
-- doğrudan güncelleme yetkisi verilmez.
create or replace function public.haber_okunma_arttir(p_haber_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  yeni integer;
begin
  update public.haberler
    set okunma_sayisi = coalesce(okunma_sayisi, 0) + 1
    where id = p_haber_id
    returning okunma_sayisi into yeni;
  return coalesce(yeni, 0);
end;
$$;

grant execute on function public.haber_okunma_arttir(uuid) to anon, authenticated, service_role;

-- 1) Profillere onay ve rol kolonları
alter table public.profiller
  add column if not exists onayli boolean not null default false;

alter table public.profiller
  add column if not exists rol text not null default 'okuyucu';

alter table public.profiller
  drop constraint if exists profiller_rol_bicim;
alter table public.profiller
  add constraint profiller_rol_bicim check (rol in ('okuyucu', 'uzman', 'admin'));

create index if not exists profiller_onayli_idx on public.profiller (onayli);

-- 2) Site ayarları (duyuru şeridi vb.)
create table if not exists public.site_ayarlari (
  anahtar text primary key,
  deger text not null default '',
  guncellendi timestamptz not null default now()
);

alter table public.site_ayarlari enable row level security;

drop policy if exists "Site ayarlari herkese acik" on public.site_ayarlari;
create policy "Site ayarlari herkese acik"
  on public.site_ayarlari for select
  using (true);

grant select on public.site_ayarlari to anon, authenticated, service_role;
grant insert, update, delete on public.site_ayarlari to service_role;

-- 3) İlk yöneticiyi atayın (kendinizi admin yapın).
-- Önce siteye 00dogukandemir@gmail.com ile giriş yapın: profiller satırı
-- girişten sonra oluşur. Bu adres yoksa 4. bölümdeki notu okuyun.
update public.profiller
  set rol = 'admin', onayli = true
  where id = (select id from auth.users where email = '00dogukandemir@gmail.com');

-- Kontrol: bu sorgu bir satır ve rol = admin dönmelidir.
select p.id, p.ad_soyad, p.rol, p.onayli, u.email
  from public.profiller p
  join auth.users u on u.id = p.id
  where u.email = '00dogukandemir@gmail.com';

-- Bir satır dönmezse profil henüz oluşmamıştır: önce siteye giriş yapın,
-- sonra bu dosyayı yeniden çalıştırın. Başka bir hesapla giriş yaptıysanız
-- yukarıdaki e-posta adresini değiştirin.

-- Notlar:
-- * Uzman şerhi yayınlama yetkisi uygulama tarafında iki koşula bağlıdır:
--   akademik kimlik (meslek = 'Akademisyen' veya akademik unvan) ve onayli = true.
-- * Onay ve rol değişiklikleri yalnızca /api/yonetim rotasındaki service role
--   istemcisiyle yapılır; tarayıcıdan doğrudan yazılamaz.
-- * Yayınlanmış şerhlerin okunması mevcut kurulum.sql politikalarıyla çalışır.

-- ---------------------------------------------------------------
-- 4) Veritabanı düzeyinde yetki kilitleri
--    Arayüz engeli tek başına yetmez: kullanıcı Supabase'e doğrudan istek
--    atarak kendini onaylı yapabilir ya da şerhini yayınlayabilir.
--    Aşağıdaki fonksiyon ve tetikleyiciler bunu engeller.
-- ---------------------------------------------------------------

-- Onaylı akademisyen mi? (auth.uid() üzerinden okur)
create or replace function public.uzman_serhi_yetkisi_var()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((
    select
      p.onayli is true
      and (
        p.meslek = 'Akademisyen'
        or p.unvan in ('Prof. Dr.', 'Doç. Dr.', 'Dr. Öğr. Üyesi', 'Öğr. Gör.', 'Arş. Gör.')
      )
    from public.profiller p
    where p.id = auth.uid()
  ), false);
$$;

revoke all on function public.uzman_serhi_yetkisi_var() from public;
grant execute on function public.uzman_serhi_yetkisi_var() to authenticated, service_role;

-- Profil tetikleyicisi: onay ve rol alanlarını yalnızca sunucu (service role)
-- değiştirebilir. İstemci yeni değer gönderirse eski değer korunur.
create or replace function public.profil_yetki_kilidi()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- SQL Editor bir kullanıcı oturumu taşımaz: auth.role() burada null döner.
  -- Sunucu (service role) ve SQL Editor yazabilir; tarayıcı istemcisi yazamaz.
  if auth.role() is null or auth.role() = 'service_role' then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.onayli := false;
    new.rol := 'okuyucu';
    return new;
  end if;

  new.onayli := old.onayli;
  new.rol := old.rol;
  return new;
end;
$$;

drop trigger if exists profil_yetki_kilidi_tetik on public.profiller;
create trigger profil_yetki_kilidi_tetik
  before insert or update on public.profiller
  for each row execute function public.profil_yetki_kilidi();

-- Şerh tetikleyicisi: yayınlamak (herkese_acik = true) için onaylı akademik
-- kimlik şarttır. Yazar adı ve unvanı da profilden yazılır; taklit engellenir.
create or replace function public.serh_yayin_kapisi()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ad text;
  v_unvan text;
begin
  if auth.role() = 'service_role' then
    return new;
  end if;

  if new.herkese_acik is true then
    if not public.uzman_serhi_yetkisi_var() then
      raise exception 'Uzman şerhi yalnızca onaylı akademisyen hesapları tarafından yayınlanabilir.'
        using errcode = '42501';
    end if;

    select p.ad_soyad, p.unvan
      into v_ad, v_unvan
      from public.profiller p
     where p.id = new.user_id;

    new.yazar_adi := coalesce(v_ad, new.yazar_adi);
    new.yazar_unvan := coalesce(v_unvan, new.yazar_unvan);
  end if;

  return new;
end;
$$;

drop trigger if exists serh_yayin_kapisi_tetik on public.kullanici_kayitlari;
create trigger serh_yayin_kapisi_tetik
  before insert or update of herkese_acik on public.kullanici_kayitlari
  for each row execute function public.serh_yayin_kapisi();

-- Onay kaldırılınca yayındaki şerhler de kapanır.
create or replace function public.onay_kaldirilinca_serhleri_gizle()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.onayli is false and old.onayli is true then
    update public.kullanici_kayitlari
       set herkese_acik = false
     where user_id = new.id
       and herkese_acik = true;
  end if;
  return new;
end;
$$;

drop trigger if exists onay_kaldirilinca_serhleri_gizle_tetik on public.profiller;
create trigger onay_kaldirilinca_serhleri_gizle_tetik
  after update of onayli on public.profiller
  for each row execute function public.onay_kaldirilinca_serhleri_gizle();

-- Site ayarları yalnızca sunucudan yazılır.
revoke insert, update, delete on public.site_ayarlari from anon, authenticated;

-- Not: Bu dosyayı mevcut bir kurulumda çalıştırmak güvenlidir; politika ve
-- tetikleyiciler "if not exists / or replace" mantığıyla yeniden tanımlanır.

-- ===== analiz-ve-bildirim.sql =====
-- PERSPEKTİF — makale analizi önbelleği ve bildirim tercihleri
-- Supabase → SQL Editor içinde bir kez çalıştırın.

-- ---------------------------------------------------------------
-- 1) Makale analizleri: bir kez üretilir, herkes okur.
-- ---------------------------------------------------------------
create table if not exists public.makale_analizleri (
  haber_id uuid not null,
  paper_id text not null,
  analiz text not null,
  model text,
  created_at timestamptz not null default now(),
  primary key (haber_id, paper_id)
);

alter table public.makale_analizleri enable row level security;

drop policy if exists "Makale analizleri herkese acik" on public.makale_analizleri;
create policy "Makale analizleri herkese acik"
  on public.makale_analizleri for select
  using (true);

grant select on public.makale_analizleri to anon, authenticated, service_role;
grant insert, update on public.makale_analizleri to service_role;

-- ---------------------------------------------------------------
-- 2) Kullanıcı bildirim tercihleri
--    konular boş = bütün konular. Doluysa yalnızca seçilen konular.
-- ---------------------------------------------------------------
create table if not exists public.bildirim_tercihleri (
  user_id uuid primary key,
  konular text[] not null default '{}',
  aktorler text[] not null default '{}',
  kritik boolean not null default true,
  sabah boolean not null default true,
  guncellendi timestamptz not null default now()
);

alter table public.bildirim_tercihleri add column if not exists aktorler text[] not null default '{}';

alter table public.bildirim_tercihleri enable row level security;

drop policy if exists "Kullanici kendi bildirim tercihini okur" on public.bildirim_tercihleri;
create policy "Kullanici kendi bildirim tercihini okur"
  on public.bildirim_tercihleri for select
  using (auth.uid() = user_id);

drop policy if exists "Kullanici kendi bildirim tercihini yazar" on public.bildirim_tercihleri;
create policy "Kullanici kendi bildirim tercihini yazar"
  on public.bildirim_tercihleri for insert
  with check (auth.uid() = user_id);

drop policy if exists "Kullanici kendi bildirim tercihini gunceller" on public.bildirim_tercihleri;
create policy "Kullanici kendi bildirim tercihini gunceller"
  on public.bildirim_tercihleri for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update on public.bildirim_tercihleri to authenticated, service_role;

-- ===== makale-tarama-ve-klasor.sql =====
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

