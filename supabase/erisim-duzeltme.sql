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
