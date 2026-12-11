-- PERSPEKTİF — haber kaynak listesi (gerçek doğrulama için temel)
-- Supabase → SQL Editor içinde bir kez çalıştırın.

alter table public.haberler
  add column if not exists kaynaklar jsonb default '[]'::jsonb,
  add column if not exists kaynak_sayisi integer not null default 1;