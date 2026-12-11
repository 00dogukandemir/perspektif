-- PERSPEKTİF — bildirim tercihlerine aktör takibi kolonu
-- Supabase → SQL Editor içinde bir kez çalıştırın.

alter table public.bildirim_tercihleri
  add column if not exists aktorler text[] not null default '{}';
