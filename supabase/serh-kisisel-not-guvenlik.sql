-- PERSPEKTİF — yayınlanan şerhlerde kişisel not sızıntısı (hazırlık dosyası)
--
-- DURUM: Bu dosya bilerek "çalıştırılmaya hazır ama otomatik uygulanmaz"
-- biçimde yazıldı. Önce 1. adım güvenle çalıştırılabilir. 2. adım, istemci
-- kodu görünüme geçtikten SONRA çalıştırılmalıdır; yoksa giriş yapmamış
-- ziyaretçiler profil sayfasındaki şerhleri okuyamaz.
--
-- SORUN
-- public.kullanici_kayitlari tek satırda hem herkese açık şerhi hem de
-- sahibinin kişisel notunu (kisisel_not) tutar. RLS satır düzeyinde çalışır:
-- "herkese_acik = true" olan satırı anon ve diğer kullanıcılar okuyabilir ve
-- bu okuma kisisel_not kolonunu da kapsar. Kolon düzeyinde bir sınır yoktur.
-- Yani yayınlanmış bir şerhin altındaki özel not, API üzerinden okunabilir.
--
-- ÇÖZÜM
-- 1) Yayınlanan şerhler için, kişisel notu içermeyen bir okuma görünümü.
-- 2) İstemci yabancı profillerde bu görünümü kullandıktan sonra anon ve
--    authenticated rollerinin tablo üzerindeki doğrudan SELECT yetkisini
--    kaldırmak (kendi notları için tablo erişimi service_role rotasından ya
--    da sahiplik kontrolünden geçer).

-- ---------------------------------------------------------------
-- 1) ADIM — görünüm (güvenle çalıştırılabilir, hiçbir şeyi bozmaz)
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
  k.created_at,
  k.updated_at
from public.kullanici_kayitlari k
where k.herkese_acik = true
  and not public.profil_bolumu_gizli(k.user_id, 'serhler');

comment on view public.serhler_herkese_acik is
  'Yayınlanmış şerhler; kişisel not (kisisel_not) bu görünümde yoktur.';

grant select on public.serhler_herkese_acik to anon, authenticated, service_role;

-- ---------------------------------------------------------------
-- 2) ADIM — tablo okumasını kapat (İSTEMCİ KODU HAZIR OLUNCA)
--    Aşağıdaki iki satırı yorumdan çıkarıp çalıştırın. Sonrasında:
--    - Yabancı profillerdeki şerh listeleri serhler_herkese_acik
--      görünümünden okunmalı.
--    - Kullanıcının kendi notları service_role rotasından okunmalı.
-- ---------------------------------------------------------------
-- revoke select on public.kullanici_kayitlari from anon;
-- revoke select on public.kullanici_kayitlari from authenticated;

-- ---------------------------------------------------------------
-- Kontrol: hangi politikalar açık?
-- ---------------------------------------------------------------
select tablename, policyname, cmd, qual
  from pg_policies
 where schemaname = 'public'
   and tablename = 'kullanici_kayitlari'
 order by cmd, policyname;
