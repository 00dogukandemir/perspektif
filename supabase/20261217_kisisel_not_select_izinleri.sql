-- PERSPEKTİF365 — kişisel not kolonunu Data API üzerinden koru.
-- Güvenli ve tekrar çalıştırılabilir. Veri silmez; yalnızca SELECT izinlerini daraltır.
-- Kendi notları /api/kayitlarim üzerinden service_role + doğrulanmış kullanıcıyla okunur.
-- Herkese açık şerhler /api/serhler üzerinden sunulur; doğrudan tablo erişimi gerekmez.

begin;

revoke select on table public.kullanici_kayitlari from anon, authenticated;

grant select (
  id,
  user_id,
  haber_id,
  kayitli,
  okundu,
  updated_at,
  klasor,
  herkese_acik,
  alinti_metni,
  yazar_adi,
  yazar_unvan,
  yazar_uzmanlik,
  anonim
) on table public.kullanici_kayitlari to authenticated;

-- Yazma işlemleri korunur. service_role mevcut sunucu rotaları için tam erişime sahiptir.
grant insert, update, delete on table public.kullanici_kayitlari to authenticated;
grant select, insert, update, delete on table public.kullanici_kayitlari to service_role;

commit;

-- Beklenen sonuç: tüm aşağıdaki değerler false/true sırasındadır.
select
  has_table_privilege('anon', 'public.kullanici_kayitlari', 'SELECT') as anon_table_select,
  has_table_privilege('authenticated', 'public.kullanici_kayitlari', 'SELECT') as authenticated_table_select,
  has_column_privilege('authenticated', 'public.kullanici_kayitlari', 'kisisel_not', 'SELECT') as authenticated_private_note_select,
  has_column_privilege('authenticated', 'public.kullanici_kayitlari', 'user_id', 'SELECT') as authenticated_user_id_select,
  has_table_privilege('service_role', 'public.kullanici_kayitlari', 'SELECT') as service_role_table_select;
