-- PERSPEKTİF — profil gizliliği (veritabanı seviyesinde)
-- Supabase → SQL Editor içinde bir kez çalıştırın.
-- Mevcut verileri silmez. Kolonları ekler, okuma kurallarını sıkılaştırır
-- ve maskelenmiş bir okuma görünümü oluşturur.

-- ---------------------------------------------------------------
-- 1) Kolonlar
-- ---------------------------------------------------------------
alter table public.profiller
  add column if not exists updated_at timestamptz not null default now(),
  add column if not exists gizli_profil boolean not null default false,
  add column if not exists gizlilik jsonb not null default '{}'::jsonb,
  add column if not exists onayli boolean not null default false;

-- ---------------------------------------------------------------
-- 2) Gizlilik kontrolü
--    security definer: profiller tablosunun RLS'sini atlar, böylece
--    başka tabloların politikaları da bu kontrolü kullanabilir.
-- ---------------------------------------------------------------
create or replace function public.profil_bolumu_gizli(p_kullanici uuid, p_alan text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (
      select p.gizli_profil is true
             or coalesce((p.gizlilik ->> p_alan)::boolean, false)
        from public.profiller p
       where p.id = p_kullanici
    ),
    false
  );
$$;

revoke all on function public.profil_bolumu_gizli(uuid, text) from public;
grant execute on function public.profil_bolumu_gizli(uuid, text)
  to anon, authenticated, service_role;

-- ---------------------------------------------------------------
-- 3) profiller: tablo satırını yalnızca sahibi doğrudan okuyabilir.
--    Başka kullanıcılar profiller tablosunu sorgularsa satır dönmez.
-- ---------------------------------------------------------------
alter table public.profiller enable row level security;

drop policy if exists "Profiller herkese acik" on public.profiller;
drop policy if exists "Kullanici kendi profilini okur" on public.profiller;
create policy "Kullanici kendi profilini okur"
  on public.profiller for select
  using (auth.uid() = id);

drop policy if exists "Kullanici kendi profilini yazar" on public.profiller;
create policy "Kullanici kendi profilini yazar"
  on public.profiller for insert
  with check (auth.uid() = id);

drop policy if exists "Kullanici kendi profilini gunceller" on public.profiller;
create policy "Kullanici kendi profilini gunceller"
  on public.profiller for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ---------------------------------------------------------------
-- 4) Herkese açık okuma görünümü
--    Görünüm sahibi (postgres) RLS'yi atlar. Gizli profilde kimlik bilgileri (ad ve kullanıcı adı) görünür, içerik alanları gizlenir; sahibi kendi satırının tamamını görür.
-- ---------------------------------------------------------------
drop view if exists public.profiller_herkese_acik;
create view public.profiller_herkese_acik as
select
  p.id,
  p.ad_soyad,
  p.handle,
  p.onayli,
  p.gizli_profil,
  p.created_at,
  p.updated_at,
  case when p.id = auth.uid() then p.gizlilik else '{}'::jsonb end as gizlilik,
  case when p.id = auth.uid() or (p.gizli_profil is not true and not coalesce((p.gizlilik ->> 'avatar')::boolean, false))
       then p.avatar_url end as avatar_url,
  case when p.id = auth.uid() or (p.gizli_profil is not true and not coalesce((p.gizlilik ->> 'bio')::boolean, false))
       then p.bio end as bio,
  case when p.id = auth.uid() or (p.gizli_profil is not true and not coalesce((p.gizlilik ->> 'meslek')::boolean, false))
       then p.meslek end as meslek,
  case when p.id = auth.uid() or (p.gizli_profil is not true and not coalesce((p.gizlilik ->> 'meslek')::boolean, false))
       then p.unvan end as unvan,
  case when p.id = auth.uid() or (p.gizli_profil is not true and not coalesce((p.gizlilik ->> 'kurum')::boolean, false))
       then p.kurum end as kurum,
  case when p.id = auth.uid() or (p.gizli_profil is not true and not coalesce((p.gizlilik ->> 'uzmanliklar')::boolean, false))
       then p.uzmanlik_alanlari end as uzmanlik_alanlari
from public.profiller p;

grant select on public.profiller_herkese_acik to anon, authenticated, service_role;

-- ---------------------------------------------------------------
-- 5) Beğeniler / yorumlar / şerhler / takip listesi
--    Gizlenen bölümün satırları başka kullanıcılara hiç dönmez.
--    Sahibi kendi satırlarını her zaman görür.
-- ---------------------------------------------------------------
alter table public.haber_begenileri enable row level security;
alter table public.haber_yorumlari enable row level security;
alter table public.kullanici_kayitlari enable row level security;
alter table public.takip_iliskileri enable row level security;

do $$
declare r record;
begin
  for r in
    select policyname from pg_policies
     where schemaname = 'public'
       and tablename = 'haber_begenileri'
       and cmd = 'SELECT'
  loop
    execute format('drop policy %I on public.haber_begenileri', r.policyname);
  end loop;
end $$;

drop policy if exists "Begeniler gizlilik kurali" on public.haber_begenileri;
create policy "Begeniler gizlilik kurali"
  on public.haber_begenileri for select
  using (
    auth.uid() = user_id
    or not public.profil_bolumu_gizli(user_id, 'begeniler')
  );

do $$
declare r record;
begin
  for r in
    select policyname from pg_policies
     where schemaname = 'public'
       and tablename = 'haber_yorumlari'
       and cmd = 'SELECT'
  loop
    execute format('drop policy %I on public.haber_yorumlari', r.policyname);
  end loop;
end $$;

drop policy if exists "Yorumlar gizlilik kurali" on public.haber_yorumlari;
create policy "Yorumlar gizlilik kurali"
  on public.haber_yorumlari for select
  using (
    auth.uid() = user_id
    or not public.profil_bolumu_gizli(user_id, 'yorumlar')
  );

do $$
declare r record;
begin
  for r in
    select policyname from pg_policies
     where schemaname = 'public'
       and tablename = 'kullanici_kayitlari'
       and cmd = 'SELECT'
  loop
    execute format('drop policy %I on public.kullanici_kayitlari', r.policyname);
  end loop;
end $$;

drop policy if exists "Serhler gizlilik kurali" on public.kullanici_kayitlari;
create policy "Serhler gizlilik kurali"
  on public.kullanici_kayitlari for select
  using (
    auth.uid() = user_id
    or (
      herkese_acik = true
      and not public.profil_bolumu_gizli(user_id, 'serhler')
    )
  );

do $$
declare r record;
begin
  for r in
    select policyname from pg_policies
     where schemaname = 'public'
       and tablename = 'takip_iliskileri'
       and cmd = 'SELECT'
  loop
    execute format('drop policy %I on public.takip_iliskileri', r.policyname);
  end loop;
end $$;

drop policy if exists "Takip gizlilik kurali" on public.takip_iliskileri;
create policy "Takip gizlilik kurali"
  on public.takip_iliskileri for select
  using (
    auth.uid() = takip_eden_id
    or auth.uid() = takip_edilen_id
    or (
      not public.profil_bolumu_gizli(takip_eden_id, 'takip')
      and not public.profil_bolumu_gizli(takip_edilen_id, 'takipciler')
    )
  );

-- ---------------------------------------------------------------
-- 6) Yetkiler
--    Kişisel not kolonu hariç gerekli alanlar okunabilir; özel notlar
--    doğrulanmış /api/kayitlarim rotasından sunulur.
-- ---------------------------------------------------------------
grant select on public.profiller to anon;
grant select, insert, update on public.profiller to authenticated, service_role;
grant select, insert, delete on public.haber_begenileri to authenticated, service_role;
grant select, insert, delete on public.haber_yorumlari to authenticated, service_role;
revoke select on public.kullanici_kayitlari from anon, authenticated;
grant select (
  id, user_id, haber_id, kayitli, okundu, updated_at, klasor,
  herkese_acik, alinti_metni, yazar_adi, yazar_unvan,
  yazar_uzmanlik, anonim
) on public.kullanici_kayitlari to authenticated;
grant insert, update, delete on public.kullanici_kayitlari to authenticated;
grant select, insert, update, delete on public.kullanici_kayitlari to service_role;
grant select, insert, delete on public.takip_iliskileri to authenticated, service_role;
