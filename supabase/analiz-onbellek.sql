-- Yapay zeka analizleri icin onbellek.
-- Ayni girdi tekrar geldiginde Gemini cagrisi yapilmaz; sonuc buradan okunur.

create table if not exists public.analiz_onbellek (
  anahtar text primary key,
  tur text not null,
  deger jsonb not null,
  kullanici_id uuid references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.analiz_onbellek
  add column if not exists kullanici_id uuid references auth.users (id) on delete cascade;

create index if not exists analiz_onbellek_tur_idx
  on public.analiz_onbellek (tur, created_at desc);

create index if not exists analiz_onbellek_kullanici_idx
  on public.analiz_onbellek (kullanici_id)
  where kullanici_id is not null;

-- Eski kullanıcıya özel önbellek kayıtlarında kullanici_id yoktu.
-- Bu kayıtlar kullanıcıya aittir ve geriye dönük olarak temizlenemez;
-- yeniden üretilebilir oldukları için topluca kaldırılır.
-- Ortak (kullanici_id = null) analiz önbellekleri korunur.
delete from public.analiz_onbellek
  where tur = 'dosya-sentez'
    and kullanici_id is null;

alter table public.analiz_onbellek enable row level security;

-- Tabloya yalnizca sunucu (service role) erisir. Istemci politikalari kapali.

-- Eski kayitlari temizle: 30 gunden eski onbellek silinir.
create or replace function public.analiz_onbellek_temizle()
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.analiz_onbellek where created_at < now() - interval '30 days';
$$;
