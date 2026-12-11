-- PERSPEKTİF — makale analizi önbelleği ve bildirim tercihleri
-- Supabase → SQL Editor içinde bir kez çalıştırın.

-- ---------------------------------------------------------------
-- 1) Makale analizleri: bir kez üretilir, herkes okur.
-- ---------------------------------------------------------------
create table if not exists public.makale_analizleri (
  haber_id uuid not null,
  paper_id text not null,
  analiz text not null,
  model text,
  created_at timestamptz not null default now(),
  primary key (haber_id, paper_id)
);

alter table public.makale_analizleri enable row level security;

drop policy if exists "Makale analizleri herkese acik" on public.makale_analizleri;
create policy "Makale analizleri herkese acik"
  on public.makale_analizleri for select
  using (true);

grant select on public.makale_analizleri to anon, authenticated, service_role;
grant insert, update on public.makale_analizleri to service_role;

-- ---------------------------------------------------------------
-- 2) Kullanıcı bildirim tercihleri
--    konular boş = bütün konular. Doluysa yalnızca seçilen konular.
-- ---------------------------------------------------------------
create table if not exists public.bildirim_tercihleri (
  user_id uuid primary key,
  konular text[] not null default '{}',
  aktorler text[] not null default '{}',
  kritik boolean not null default true,
  sabah boolean not null default true,
  guncellendi timestamptz not null default now()
);

alter table public.bildirim_tercihleri add column if not exists aktorler text[] not null default '{}';

alter table public.bildirim_tercihleri enable row level security;

drop policy if exists "Kullanici kendi bildirim tercihini okur" on public.bildirim_tercihleri;
create policy "Kullanici kendi bildirim tercihini okur"
  on public.bildirim_tercihleri for select
  using (auth.uid() = user_id);

drop policy if exists "Kullanici kendi bildirim tercihini yazar" on public.bildirim_tercihleri;
create policy "Kullanici kendi bildirim tercihini yazar"
  on public.bildirim_tercihleri for insert
  with check (auth.uid() = user_id);

drop policy if exists "Kullanici kendi bildirim tercihini gunceller" on public.bildirim_tercihleri;
create policy "Kullanici kendi bildirim tercihini gunceller"
  on public.bildirim_tercihleri for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update on public.bildirim_tercihleri to authenticated, service_role;
