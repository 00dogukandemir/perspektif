-- PERSPEKTİF — aktör ilişki türleri
-- Supabase → SQL Editor içinde bir kez çalıştırın.

alter table public.haberler
  add column if not exists aktor_iliskileri jsonb default '[]'::jsonb;

create index if not exists haberler_aktor_iliskileri_idx
  on public.haberler using gin (aktor_iliskileri);