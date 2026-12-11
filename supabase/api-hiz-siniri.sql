-- PERSPEKTİF — merkezi API hız sınırı (veritabanı seviyesinde)
-- Supabase → SQL Editor içinde bir kez çalıştırın.
-- Mevcut verileri silmez.

create table if not exists public.api_istek_sayaclari (
  anahtar text not null,
  pencere_baslangic timestamptz not null,
  sayi integer not null default 0,
  primary key (anahtar, pencere_baslangic)
);

alter table public.api_istek_sayaclari enable row level security;

-- Tabloya yalnızca service role erişebilir; istemci doğrudan okuyamaz/yazamaz.
revoke all on public.api_istek_sayaclari from anon, authenticated;
grant all on public.api_istek_sayaclari to service_role;