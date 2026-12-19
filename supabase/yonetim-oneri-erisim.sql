-- PERSPEKTİF365: Yönetim panelinin kullanıcı önerilerini sunucu üzerinden okuyabilmesi.
-- RLS açık kalır; tarayıcı rollerine erişim verilmez. Yalnızca service_role SELECT yapabilir.
grant select on table public.kaynak_onerileri, public.haber_duzeltme_onerileri to service_role;
