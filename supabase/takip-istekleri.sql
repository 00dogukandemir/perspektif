-- Gizli profiller için takip isteği tablosu.
create table if not exists public.takip_istekleri (
  id uuid primary key default gen_random_uuid(),
  isteyen_id uuid not null references auth.users(id) on delete cascade,
  hedef_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint takip_istekleri_kisi_farkli check (isteyen_id <> hedef_id),
  constraint takip_istekleri_benzersiz unique (isteyen_id, hedef_id)
);
create index if not exists takip_istekleri_hedef_idx
  on public.takip_istekleri (hedef_id, created_at desc);
alter table public.takip_istekleri enable row level security;

-- Sunucu tarafındaki service_role erişimi; RLS açık kalır.
grant select, insert, update, delete on table public.takip_istekleri to service_role;
