-- Her haberin oluşturulma anında bir kez üretilen sabit süreç sentezi.
alter table public.haberler
  add column if not exists surec_analizi text;
