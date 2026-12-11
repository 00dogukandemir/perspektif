-- PERSPEKTİF — olay kimliği (haberleri gerçek olaylara göre gruplamak için)
-- Supabase → SQL Editor içinde bir kez çalıştırın.

alter table public.haberler
  add column if not exists olay_id text;

create index if not exists haberler_olay_id_idx
  on public.haberler (olay_id);

grant select on public.haberler to anon, authenticated;