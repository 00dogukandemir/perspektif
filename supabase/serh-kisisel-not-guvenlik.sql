-- PERSPEKTİF — kişisel not sızıntısını kapat
--
-- Supabase → SQL Editor içinde çalıştırın. Tek adım. Mevcut veriyi silmez.
--
-- SORUN
-- public.kullanici_kayitlari tek satırda hem herkese açık şerhi hem de
-- sahibinin kişisel notunu (kisisel_not) tutar. RLS satır düzeyinde çalışır:
-- "herkese_acik = true" olan satırı okuyan istemci kisisel_not kolonunu da
-- okuyabiliyordu.
--
-- ÇÖZÜM
-- Tarayıcı rolleri (anon, authenticated) kisisel_not sütununu artık okuyamaz.
-- Uygulama yayınlanmış şerhleri /api/serhler, kendi notları ise
-- /api/kayitlarim rotasından okur. İki rota da service_role kullanır.
-- Yazma izinleri (insert/update/delete) değişmez.
-- RLS ve güncelleme filtreleri için gerekli alanlar izin listesinde kalır.
-- Kişisel notlar yalnızca /api/kayitlarim üzerinden, oturum sahibi için okunur.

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

-- Kontrol: kisisel_not hiçbir tarayıcı rolünde görünmemeli.
select grantee, column_name
  from information_schema.column_privileges
 where table_schema = 'public'
   and table_name = 'kullanici_kayitlari'
   and privilege_type = 'SELECT'
   and grantee in ('anon', 'authenticated')
 order by grantee, column_name;
