-- PERSPEKTİF — kullanıcı hesabını ve kişisel verilerini sil
--
-- Supabase → SQL Editor içinde çalıştırın. Tek dosya. Mevcut veriyi silmez;
-- yalnızca hesap silme sırasında çağrılacak bir fonksiyon tanımlar.
--
-- ÇALIŞTIRMA SIRASI
-- 1. Bu dosyayı çalıştırın.
-- 2. Ardından uygulamadaki "Hesabımı Sil" özelliği kullanılabilir.
--
-- GÜVENLİK
-- `hesap_sil(uuid)` fonksiyonu SECURITY DEFINER olarak çalışır ve yalnızca
-- service_role rolüne execute izni verilir. anon ve authenticated rolleri
-- fonksiyonu doğrudan çağıramaz. Kullanıcı kimliği istemciden alınmaz;
-- API rotası oturumdaki doğrulanmış kullanıcı kimliğini kullanır.

create or replace function public.hesap_sil(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_user_id is null then
    raise exception 'Kullanıcı kimliği gerekli.';
  end if;

  -- Takip ilişkileri: kullanıcı takip eden veya takip edilen olabilir.
  delete from public.takip_iliskileri
    where takip_eden_id = p_user_id or takip_edilen_id = p_user_id;

  -- Klasör takip ilişkileri: kullanıcı takip eden veya klasör sahibi olabilir.
  delete from public.klasor_takipleri
    where takip_eden_id = p_user_id or sahip_id = p_user_id;

  -- Kişisel araştırma kayıtları, notlar ve yayınlanmış şerhler.
  delete from public.kullanici_kayitlari
    where user_id = p_user_id;

  -- Kullanıcıya özel yapay zekâ sentezi önbelleği (dosya sentezi).
  -- Ortak analiz önbelleklerine dokunulmaz.
  delete from public.analiz_onbellek
    where kullanici_id = p_user_id;

  -- Yorumlar, beğeniler, öngörü oyları, şerh/yorum reaksiyonları.
  delete from public.haber_yorumlari
    where user_id = p_user_id;
  delete from public.haber_begenileri
    where user_id = p_user_id;
  delete from public.ongoru_oylari
    where user_id = p_user_id;
  delete from public.icerik_reaksiyonlari
    where user_id = p_user_id;

  -- Bildirim abonelikleri ve tercihleri.
  delete from public.bildirim_abonelikleri
    where user_id = p_user_id;
  delete from public.bildirim_tercihleri
    where user_id = p_user_id;

  -- Makale kayıtları ve makale klasörleri.
  delete from public.makale_kayitlari
    where user_id = p_user_id;
  delete from public.makale_klasorleri
    where user_id = p_user_id;

  -- Haber klasörleri.
  delete from public.haber_klasorleri
    where user_id = p_user_id;

  -- Kullanıcının gönderdiği öneriler.
  delete from public.kaynak_onerileri
    where kullanici_id = p_user_id;
  delete from public.haber_duzeltme_onerileri
    where kullanici_id = p_user_id;

  -- Profil kaydı. profiller_herkese_acik bir görünüm ise profiller'den silinir.
  delete from public.profiller
    where id = p_user_id;
end;
$$;

-- Yalnızca service_role çağırabilsin.
revoke all on function public.hesap_sil(uuid) from public;
revoke all on function public.hesap_sil(uuid) from anon;
revoke all on function public.hesap_sil(uuid) from authenticated;
grant execute on function public.hesap_sil(uuid) to service_role;
