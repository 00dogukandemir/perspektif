-- PERSPEKTIF — haber klasörleri, klasör takibi ve bildirim
-- Supabase → SQL Editor içinde bir kez çalıştırın.

-- ---------------------------------------------------------------
-- 1) Haber klasörleri (boş klasör de saklanabilsin)
-- ---------------------------------------------------------------
create table if not exists public.haber_klasorleri (
  id bigserial primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  ad text not null,
  created_at timestamptz not null default now()
);

create unique index if not exists haber_klasorleri_ad_tekil
  on public.haber_klasorleri (user_id, lower(ad));

alter table public.haber_klasorleri enable row level security;

drop policy if exists "Kendi haber klasorleri" on public.haber_klasorleri;
create policy "Kendi haber klasorleri"
  on public.haber_klasorleri for select
  using (auth.uid() = user_id);

drop policy if exists "Kullanici haber klasoru ekler" on public.haber_klasorleri;
create policy "Kullanici haber klasoru ekler"
  on public.haber_klasorleri for insert
  with check (auth.uid() = user_id);

drop policy if exists "Kullanici haber klasoru siler" on public.haber_klasorleri;
create policy "Kullanici haber klasoru siler"
  on public.haber_klasorleri for delete
  using (auth.uid() = user_id);

-- Kişisel klasörler yalnızca sahibine görünür. Başka kullanıcıların
-- klasör adları istemciye dönmez. Klasör takibi bu yüzden kapatıldı:
-- app/api/klasor-takip ve app/api/klasor-bildirim 410 döner.
drop policy if exists "Haber klasorleri herkese acik" on public.haber_klasorleri;

grant select, insert, delete on public.haber_klasorleri to authenticated, service_role;
grant usage, select on sequence public.haber_klasorleri_id_seq to authenticated, service_role;

-- ---------------------------------------------------------------
-- 2) Klasör takibi
-- ---------------------------------------------------------------
create table if not exists public.klasor_takipleri (
  id bigserial primary key,
  takip_eden_id uuid not null references auth.users (id) on delete cascade,
  sahip_id uuid not null references auth.users (id) on delete cascade,
  klasor_ad text not null,
  created_at timestamptz not null default now()
);

create unique index if not exists klasor_takipleri_tekil
  on public.klasor_takipleri (takip_eden_id, sahip_id, lower(klasor_ad));

alter table public.klasor_takipleri enable row level security;

-- İstemci erişimi tamamen kapalıdır. Yalnızca service_role okur/yazar;
-- uç noktalar kapalı olduğu için bu tabloya sunucudan da yazılmaz.
drop policy if exists "Klasor takipleri herkese acik" on public.klasor_takipleri;
drop policy if exists "Kullanici kendi klasor takibini ekler" on public.klasor_takipleri;
drop policy if exists "Kullanici kendi klasor takibini siler" on public.klasor_takipleri;

revoke all on public.klasor_takipleri from anon, authenticated;
grant all on public.klasor_takipleri to service_role;
grant usage, select on sequence public.klasor_takipleri_id_seq to service_role;
