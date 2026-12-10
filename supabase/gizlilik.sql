-- PERSPEKTİF — profil gizliliği
-- Supabase → SQL Editor içinde bir kez çalıştırın.
-- Mevcut verileri silmez; iki kolon ekler.

-- Tamamen gizli profil anahtarı.
alter table public.profiller
  add column if not exists gizli_profil boolean not null default false;

-- Bölüm bazlı gizlilik. Örnek: {"begeniler": true, "kurum": true}
-- Anahtar varsa ve true ise o bölüm başka kullanıcılara gösterilmez.
alter table public.profiller
  add column if not exists gizlilik jsonb not null default '{}'::jsonb;

-- Not: Uygulama gizli bölümleri başka kullanıcılara göstermez.
-- Alan bazlı gizliliği veritabanı seviyesinde de zorunlu kılmak isterseniz,
-- profiller tablosunu doğrudan okumak yerine maskelenmiş bir view kullanın.
-- Aşağıdaki görünüm yalnızca okuma için örnektir ve uygulama şu an bu
-- görünümü kullanmıyor.
create or replace view public.profiller_herkese_acik as
select
  id,
  ad_soyad,
  handle,
  gizli_profil,
  case when (gizlilik ->> 'avatar')::boolean then null else avatar_url end as avatar_url,
  case when (gizlilik ->> 'bio')::boolean then null else bio end as bio,
  case when (gizlilik ->> 'meslek')::boolean then null else meslek end as meslek,
  case when (gizlilik ->> 'meslek')::boolean then null else unvan end as unvan,
  case when (gizlilik ->> 'kurum')::boolean then null else kurum end as kurum,
  case when (gizlilik ->> 'uzmanliklar')::boolean then null else uzmanlik_alanlari end as uzmanlik_alanlari,
  created_at,
  updated_at
from public.profiller
where gizli_profil is not true or auth.uid() = id;

grant select on public.profiller_herkese_acik to anon, authenticated;
