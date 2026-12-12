-- PERSPEKTİF — yayınlanan şerhlerde kişisel not sızıntısı
--
-- SORUN
-- public.kullanici_kayitlari tek satırda hem herkese açık şerhi hem de
-- sahibinin kişisel notunu (kisisel_not) tutar. RLS satır düzeyinde çalışır:
-- "herkese_acik = true" olan satırı anon ve diğer kullanıcılar okuyabilir ve
-- bu okuma kisisel_not kolonunu da kapsar. Kolon düzeyinde sınır yoktu.
--
-- ÇÖZÜM
-- 1) Yayınlanan şerhler için kişisel not içermeyen okuma görünümü.
-- 2) Tablo okumasını kolon düzeyinde kapatmak. kisisel_not artık istemciye
--    hiç dönmez. Kendi notlarınız /api/kayitlarim rotasından okunur.
--
-- İstemci kodu bu dosyadaki iki adıma göre güncellendi. 2. adımdan sonra
-- kişisel not okuma yalnızca sunucu rotasından yapılır.
--
-- Not: görünümde yabancı anahtar tanımı yoktur. PostgREST bu yüzden
-- görünümden haber başlığına gömülü (embed) erişim kurmaz; istemci ve API
-- haber başlıklarını haber_id üzerinden ayrıca okur.

-- ---------------------------------------------------------------
-- 1) ADIM — görünüm
-- ---------------------------------------------------------------
create or replace view public.serhler_herkese_acik as
select
  k.id,
  k.user_id,
  k.haber_id,
  k.alinti_metni,
  k.yazar_adi,
  k.yazar_unvan,
  k.yazar_uzmanlik,
  k.klasor,
  k.anonim,
  k.herkese_acik,
  k.updated_at
from public.kullanici_kayitlari k
where k.herkese_acik = true
  and not public.profil_bolumu_gizli(k.user_id, 'serhler');

comment on view public.serhler_herkese_acik is
  'Yayınlanmış şerhler; kişisel not (kisisel_not) bu görünümde yoktur.';

grant select on public.serhler_herkese_acik to anon, authenticated, service_role;

-- ---------------------------------------------------------------
-- 2) ADIM — tablo okuması: kişisel not hariç
--    Misafir (anon) tabloyu hiç okuyamaz; görünümü kullanır.
--    Giriş yapmış kullanıcı kendi satırlarını okuyabilir ama kisisel_not
--    sütununu okuyamaz. RLS politikaları user_id ve herkese_acik sütunlarını
--    kullandığı için bu iki sütun izin listesinde kalır.
--    Yazma izinleri (insert/update/delete) değişmez.
-- ---------------------------------------------------------------
revoke select on public.kullanici_kayitlari from anon;
revoke select on public.kullanici_kayitlari from authenticated;

grant select (
  id,
  user_id,
  haber_id,
  kayitli,
  okundu,
  alinti_metni,
  yazar_adi,
  yazar_unvan,
  yazar_uzmanlik,
  klasor,
  anonim,
  herkese_acik,
  updated_at
) on public.kullanici_kayitlari to authenticated;

grant select, insert, update, delete on public.kullanici_kayitlari to service_role;

-- ---------------------------------------------------------------
-- Kontrol: politikalar ve kolon yetkileri
-- ---------------------------------------------------------------
select tablename, policyname, cmd
  from pg_policies
 where schemaname = 'public'
   and tablename = 'kullanici_kayitlari'
 order by cmd, policyname;

select grantee, privilege_type, column_name
  from information_schema.column_privileges
 where table_schema = 'public'
   and table_name = 'kullanici_kayitlari'
   and privilege_type = 'SELECT'
   and grantee in ('anon', 'authenticated')
 order by grantee, column_name;
