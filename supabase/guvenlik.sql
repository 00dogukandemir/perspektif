-- PERSPEKTİF — veri güvenliği yaması (RLS, tekil kısıt, tablo izinleri)
-- Supabase → SQL Editor içinde bir kez çalıştırın.
-- Yeniden çalıştırmak güvenlidir: tüm adımlar "if not exists / or replace"
-- ve "drop policy if exists" ile korunur. Mevcut veriyi silmez.
--
-- Amaç:
--   1) Tarayıcıdan gelen istekler haberleri ve haftalık analizi sadece okur.
--   2) Beğeni, oy ve bildirim aboneliği yalnızca kendi satırına yazılır.
--   3) `onConflict` ile yapılan yazmaların dayandığı tekil kısıtlar garanti altına alınır.
--   4) Sunucu rotalarının kullandığı service_role izinleri korunur.

-- ---------------------------------------------------------------
-- 1) haberler — herkes okur, tarayıcı yazamaz
-- ---------------------------------------------------------------
alter table public.haberler enable row level security;

drop policy if exists "Haberler herkese acik" on public.haberler;
create policy "Haberler herkese acik"
  on public.haberler for select
  using (true);

grant select on public.haberler to anon, authenticated;
grant select, insert, update, delete on public.haberler to service_role;
revoke insert, update, delete on public.haberler from anon, authenticated;

-- ---------------------------------------------------------------
-- 2) haftalik_analiz — herkes okur, tarayıcı yazamaz
-- ---------------------------------------------------------------
alter table public.haftalik_analiz enable row level security;

drop policy if exists "Haftalik analiz herkese acik" on public.haftalik_analiz;
create policy "Haftalik analiz herkese acik"
  on public.haftalik_analiz for select
  using (true);

grant select on public.haftalik_analiz to anon, authenticated;
grant select, insert, update, delete on public.haftalik_analiz to service_role;
revoke insert, update, delete on public.haftalik_analiz from anon, authenticated;

-- ---------------------------------------------------------------
-- 3) haber_begenileri — herkes sayıyı görür, beğeni kendi hesabına
-- ---------------------------------------------------------------
alter table public.haber_begenileri enable row level security;

drop policy if exists "Begeniler herkese acik" on public.haber_begenileri;
create policy "Begeniler herkese acik"
  on public.haber_begenileri for select
  using (true);

drop policy if exists "Kullanici kendi begenisini yazar" on public.haber_begenileri;
create policy "Kullanici kendi begenisini yazar"
  on public.haber_begenileri for insert
  with check (auth.uid() = user_id);

drop policy if exists "Kullanici kendi begenisini siler" on public.haber_begenileri;
create policy "Kullanici kendi begenisini siler"
  on public.haber_begenileri for delete
  using (auth.uid() = user_id);

grant select on public.haber_begenileri to anon, authenticated;
grant insert, delete on public.haber_begenileri to authenticated;
grant select, insert, delete on public.haber_begenileri to service_role;
revoke insert, delete, update on public.haber_begenileri from anon;

-- ---------------------------------------------------------------
-- 4) ongoru_oylari — herkes oyları görür, oy kendi hesabına
-- ---------------------------------------------------------------
alter table public.ongoru_oylari enable row level security;

drop policy if exists "Oylar herkese acik" on public.ongoru_oylari;
create policy "Oylar herkese acik"
  on public.ongoru_oylari for select
  using (true);

drop policy if exists "Kullanici kendi oyunu yazar" on public.ongoru_oylari;
create policy "Kullanici kendi oyunu yazar"
  on public.ongoru_oylari for insert
  with check (auth.uid() = user_id);

drop policy if exists "Kullanici kendi oyunu gunceller" on public.ongoru_oylari;
create policy "Kullanici kendi oyunu gunceller"
  on public.ongoru_oylari for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Kullanici kendi oyunu siler" on public.ongoru_oylari;
create policy "Kullanici kendi oyunu siler"
  on public.ongoru_oylari for delete
  using (auth.uid() = user_id);

grant select on public.ongoru_oylari to anon, authenticated;
grant insert, update, delete on public.ongoru_oylari to authenticated;
grant select, insert, update, delete on public.ongoru_oylari to service_role;
revoke insert, update, delete on public.ongoru_oylari from anon;

-- ---------------------------------------------------------------
-- 5) bildirim_abonelikleri — yalnızca kendi aboneliği
--    Abonelikler sunucu rotasından service_role ile yazılır; bu yüzden
--    tarayıcı tarafında yalnızca kendi satırını okuma/silme yeterlidir.
-- ---------------------------------------------------------------
alter table public.bildirim_abonelikleri enable row level security;

drop policy if exists "Kullanici kendi aboneligini gorur" on public.bildirim_abonelikleri;
create policy "Kullanici kendi aboneligini gorur"
  on public.bildirim_abonelikleri for select
  using (auth.uid() = user_id);

drop policy if exists "Kullanici kendi aboneligini siler" on public.bildirim_abonelikleri;
create policy "Kullanici kendi aboneligini siler"
  on public.bildirim_abonelikleri for delete
  using (auth.uid() = user_id);

grant select, delete on public.bildirim_abonelikleri to authenticated;
grant select, insert, update, delete on public.bildirim_abonelikleri to service_role;
revoke select, insert, update, delete on public.bildirim_abonelikleri from anon;

-- ---------------------------------------------------------------
-- 6) Tekil kısıtlar — `upsert(onConflict: ...)` bunlara dayanır.
--    Mevcut mükerrer satır varsa kısıt eklenmez, yalnızca uyarı verilir.
-- ---------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'kullanici_kayitlari_user_haber_tekil'
  ) then
    begin
      alter table public.kullanici_kayitlari
        add constraint kullanici_kayitlari_user_haber_tekil unique (user_id, haber_id);
    exception when others then
      raise notice 'kullanici_kayitlari tekil kısıtı eklenemedi: %', sqlerrm;
    end;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'haber_begenileri_user_haber_tekil'
  ) then
    begin
      alter table public.haber_begenileri
        add constraint haber_begenileri_user_haber_tekil unique (user_id, haber_id);
    exception when others then
      raise notice 'haber_begenileri tekil kısıtı eklenemedi: %', sqlerrm;
    end;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'ongoru_oylari_haber_user_tekil'
  ) then
    begin
      alter table public.ongoru_oylari
        add constraint ongoru_oylari_haber_user_tekil unique (haber_id, user_id);
    exception when others then
      raise notice 'ongoru_oylari tekil kısıtı eklenemedi: %', sqlerrm;
    end;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'haberler_kaynak_url_tekil'
  ) then
    begin
      alter table public.haberler
        add constraint haberler_kaynak_url_tekil unique (kaynak_url);
    exception when others then
      raise notice 'haberler kaynak_url tekil kısıtı eklenemedi: %', sqlerrm;
    end;
  end if;
end $$;

-- ---------------------------------------------------------------
-- 7) Kontrol: politikalar yerinde mi?
-- ---------------------------------------------------------------
select tablename, policyname, cmd
  from pg_policies
 where schemaname = 'public'
   and tablename in (
     'haberler',
     'haftalik_analiz',
     'haber_begenileri',
     'ongoru_oylari',
     'bildirim_abonelikleri'
   )
 order by tablename, policyname;
