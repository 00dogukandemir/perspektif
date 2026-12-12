-- Uzman şerhleri anonim paylaşabilsin (isim gizli).
alter table public.kullanici_kayitlari
  add column if not exists anonim boolean not null default false;

-- Şerh ve yorumlar için beğeni / beğenmeme reaksiyonları.
create table if not exists public.icerik_reaksiyonlari (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  icerik_tipi text not null check (icerik_tipi in ('serh', 'yorum')),
  icerik_id uuid not null,
  oy text not null check (oy in ('begeni', 'begenmeme')),
  created_at timestamptz not null default now(),
  unique (user_id, icerik_tipi, icerik_id)
);

alter table public.icerik_reaksiyonlari enable row level security;

drop policy if exists "Reaksiyonlar herkese acik" on public.icerik_reaksiyonlari;
create policy "Reaksiyonlar herkese acik"
  on public.icerik_reaksiyonlari for select
  using (true);

drop policy if exists "Kullanici kendi reaksiyonunu yazar" on public.icerik_reaksiyonlari;
create policy "Kullanici kendi reaksiyonunu yazar"
  on public.icerik_reaksiyonlari for insert
  with check (auth.uid() = user_id);

drop policy if exists "Kullanici kendi reaksiyonunu gunceller" on public.icerik_reaksiyonlari;
create policy "Kullanici kendi reaksiyonunu gunceller"
  on public.icerik_reaksiyonlari for update
  using (auth.uid() = user_id);

drop policy if exists "Kullanici kendi reaksiyonunu siler" on public.icerik_reaksiyonlari;
create policy "Kullanici kendi reaksiyonunu siler"
  on public.icerik_reaksiyonlari for delete
  using (auth.uid() = user_id);

grant select on public.icerik_reaksiyonlari to anon, authenticated;
grant insert, update, delete on public.icerik_reaksiyonlari to authenticated;
grant all on public.icerik_reaksiyonlari to service_role;