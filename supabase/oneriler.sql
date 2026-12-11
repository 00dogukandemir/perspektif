-- Kullanici katkili kaynak onerileri ve haber duzeltme bildirimleri

create table if not exists public.kaynak_onerileri (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  ad text,
  kategori text,
  aciklama text,
  kullanici_id uuid references auth.users(id) on delete set null,
  durum text not null default 'beklemede',
  created_at timestamptz not null default now()
);

create table if not exists public.haber_duzeltme_onerileri (
  id uuid primary key default gen_random_uuid(),
  haber_id uuid references public.haberler(id) on delete cascade,
  alan text,
  onerilen_metin text not null,
  aciklama text,
  kullanici_id uuid references auth.users(id) on delete set null,
  durum text not null default 'beklemede',
  created_at timestamptz not null default now()
);

alter table public.kaynak_onerileri enable row level security;
alter table public.haber_duzeltme_onerileri enable row level security;

drop policy if exists "oneri_insert_herkese" on public.kaynak_onerileri;
create policy "oneri_insert_herkese" on public.kaynak_onerileri
  for insert with check (true);

drop policy if exists "duzeltme_insert_herkese" on public.haber_duzeltme_onerileri;
create policy "duzeltme_insert_herkese" on public.haber_duzeltme_onerileri
  for insert with check (true);

drop policy if exists "yonetici_oneri_okur" on public.kaynak_onerileri;
create policy "yonetici_oneri_okur" on public.kaynak_onerileri
  for select using (
    exists (select 1 from public.profiller p where p.id = auth.uid() and p.rol = 'admin')
  );

drop policy if exists "yonetici_duzeltme_okur" on public.haber_duzeltme_onerileri;
create policy "yonetici_duzeltme_okur" on public.haber_duzeltme_onerileri
  for select using (
    exists (select 1 from public.profiller p where p.id = auth.uid() and p.rol = 'admin')
  );