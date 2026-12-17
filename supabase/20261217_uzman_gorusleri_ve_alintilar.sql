-- Haber detaylarında kaynakla doğrulanmış uzman görüşleri ve bağımsız yayın perspektifleri.
alter table public.haberler
  add column if not exists uzman_gorusleri jsonb not null default '[]'::jsonb,
  add column if not exists coklu_perspektif jsonb not null default '[]'::jsonb;

-- Bir kullanıcı bir haberden birden fazla alıntı saklayabilir.
create table if not exists public.kullanici_alintilari (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  haber_id uuid not null references public.haberler(id) on delete cascade,
  alinti_metni text not null check (char_length(alinti_metni) between 12 and 1200),
  haber_basligi text not null,
  kaynak_url text not null check (kaynak_url ~ '^https?://'),
  yayin_tarihi timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists kullanici_alintilari_user_created_idx
  on public.kullanici_alintilari (user_id, created_at desc);
create index if not exists kullanici_alintilari_haber_idx
  on public.kullanici_alintilari (haber_id);

alter table public.kullanici_alintilari enable row level security;
revoke all on public.kullanici_alintilari from anon, authenticated;
grant all on public.kullanici_alintilari to service_role;

comment on column public.haberler.uzman_gorusleri is
  'Yalnızca kaynak açıklamasında uzman kimliği ve değerlendirmesi doğrulanabilen görüşler.';
comment on column public.haberler.coklu_perspektif is
  'Aynı olayı ele alan bağımsız yayınların kaynaklı ve açıklama metnine dayalı perspektifleri.';
comment on table public.kullanici_alintilari is
  'Kullanıcıların haber metinlerinden seçerek profillerinde kaynak bilgisiyle sakladığı alıntılar.';
