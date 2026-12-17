-- Kullanıcıya özel haftalık analizlerin güvenli önbelleği.
-- Kayıtlar yalnızca sunucu tarafındaki service_role üzerinden okunur/yazılır.
begin;
create table if not exists public.kullanici_haftalik_analizleri (
  user_id uuid not null references auth.users(id) on delete cascade,
  hafta_anahtari date not null,
  tercih_ozeti text not null,
  rapor jsonb not null,
  created_at timestamptz not null default now(),
  primary key (user_id, hafta_anahtari, tercih_ozeti)
);

alter table public.kullanici_haftalik_analizleri enable row level security;
revoke all on public.kullanici_haftalik_analizleri from public, anon, authenticated;
grant all on public.kullanici_haftalik_analizleri to service_role;
commit;
