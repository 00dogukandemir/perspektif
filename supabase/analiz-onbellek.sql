-- Yapay zeka analizleri icin onbellek.
-- Ayni girdi tekrar geldiginde Gemini cagrisi yapilmaz; sonuc buradan okunur.

create table if not exists public.analiz_onbellek (
  anahtar text primary key,
  tur text not null,
  deger jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists analiz_onbellek_tur_idx
  on public.analiz_onbellek (tur, created_at desc);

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
