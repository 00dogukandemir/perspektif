-- PERSPEKTİF — yönetim ve uzman onayı
-- Bu dosyayı Supabase → SQL Editor içinde bir kez çalıştırın.
-- Dosyayı yeniden çalıştırmak güvenlidir: tüm adımlar "if not exists" ile korunur.

-- 0) Haber okunma sayacı ve haftalık analiz ek alanları
alter table public.haberler
  add column if not exists okunma_sayisi integer not null default 0;

alter table public.haftalik_analiz
  add column if not exists nabiz jsonb,
  add column if not exists aktorler jsonb default '[]'::jsonb,
  add column if not exists senaryolar jsonb default '[]'::jsonb,
  add column if not exists takvim jsonb default '[]'::jsonb;

-- Okuma sayacını tek adımda artırır. Anonim okuyucu da çağırabilir;
-- doğrudan güncelleme yetkisi verilmez.
create or replace function public.haber_okunma_arttir(p_haber_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  yeni integer;
begin
  update public.haberler
    set okunma_sayisi = coalesce(okunma_sayisi, 0) + 1
    where id = p_haber_id
    returning okunma_sayisi into yeni;
  return coalesce(yeni, 0);
end;
$$;

grant execute on function public.haber_okunma_arttir(uuid) to anon, authenticated, service_role;

-- 1) Profillere onay ve rol kolonları
alter table public.profiller
  add column if not exists onayli boolean not null default false;

alter table public.profiller
  add column if not exists rol text not null default 'okuyucu';

alter table public.profiller
  drop constraint if exists profiller_rol_bicim;
alter table public.profiller
  add constraint profiller_rol_bicim check (rol in ('okuyucu', 'uzman', 'admin'));

create index if not exists profiller_onayli_idx on public.profiller (onayli);

-- 2) Site ayarları (duyuru şeridi vb.)
create table if not exists public.site_ayarlari (
  anahtar text primary key,
  deger text not null default '',
  guncellendi timestamptz not null default now()
);

alter table public.site_ayarlari enable row level security;

drop policy if exists "Site ayarlari herkese acik" on public.site_ayarlari;
create policy "Site ayarlari herkese acik"
  on public.site_ayarlari for select
  using (true);

grant select on public.site_ayarlari to anon, authenticated, service_role;
grant insert, update, delete on public.site_ayarlari to service_role;

-- 3) İlk yöneticiyi atayın (kendinizi admin yapın).
-- Önce siteye 00dogukandemir@gmail.com ile giriş yapın: profiller satırı
-- girişten sonra oluşur. Bu adres yoksa 4. bölümdeki notu okuyun.
update public.profiller
  set rol = 'admin', onayli = true
  where id = (select id from auth.users where email = '00dogukandemir@gmail.com');

-- Kontrol: bu sorgu bir satır ve rol = admin dönmelidir.
select p.id, p.ad_soyad, p.rol, p.onayli, u.email
  from public.profiller p
  join auth.users u on u.id = p.id
  where u.email = '00dogukandemir@gmail.com';

-- Bir satır dönmezse profil henüz oluşmamıştır: önce siteye giriş yapın,
-- sonra bu dosyayı yeniden çalıştırın. Başka bir hesapla giriş yaptıysanız
-- yukarıdaki e-posta adresini değiştirin.

-- Notlar:
-- * Uzman şerhi yayınlama yetkisi uygulama tarafında iki koşula bağlıdır:
--   akademik kimlik (meslek = 'Akademisyen' veya akademik unvan) ve onayli = true.
-- * Onay ve rol değişiklikleri yalnızca /api/yonetim rotasındaki service role
--   istemcisiyle yapılır; tarayıcıdan doğrudan yazılamaz.
-- * Yayınlanmış şerhlerin okunması mevcut kurulum.sql politikalarıyla çalışır.

-- ---------------------------------------------------------------
-- 4) Veritabanı düzeyinde yetki kilitleri
--    Arayüz engeli tek başına yetmez: kullanıcı Supabase'e doğrudan istek
--    atarak kendini onaylı yapabilir ya da şerhini yayınlayabilir.
--    Aşağıdaki fonksiyon ve tetikleyiciler bunu engeller.
-- ---------------------------------------------------------------

-- Onaylı akademisyen mi? (auth.uid() üzerinden okur)
create or replace function public.uzman_serhi_yetkisi_var()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((
    select
      p.onayli is true
      and (
        p.meslek = 'Akademisyen'
        or p.unvan in ('Prof. Dr.', 'Doç. Dr.', 'Dr. Öğr. Üyesi', 'Öğr. Gör.', 'Arş. Gör.')
      )
    from public.profiller p
    where p.id = auth.uid()
  ), false);
$$;

revoke all on function public.uzman_serhi_yetkisi_var() from public;
grant execute on function public.uzman_serhi_yetkisi_var() to authenticated, service_role;

-- Profil tetikleyicisi: onay ve rol alanlarını yalnızca sunucu (service role)
-- değiştirebilir. İstemci yeni değer gönderirse eski değer korunur.
create or replace function public.profil_yetki_kilidi()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- SQL Editor bir kullanıcı oturumu taşımaz: auth.role() burada null döner.
  -- Sunucu (service role) ve SQL Editor yazabilir; tarayıcı istemcisi yazamaz.
  if auth.role() is null or auth.role() = 'service_role' then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.onayli := false;
    new.rol := 'okuyucu';
    return new;
  end if;

  new.onayli := old.onayli;
  new.rol := old.rol;
  return new;
end;
$$;

drop trigger if exists profil_yetki_kilidi_tetik on public.profiller;
create trigger profil_yetki_kilidi_tetik
  before insert or update on public.profiller
  for each row execute function public.profil_yetki_kilidi();

-- Şerh tetikleyicisi: yayınlamak (herkese_acik = true) için onaylı akademik
-- kimlik şarttır. Yazar adı ve unvanı da profilden yazılır; taklit engellenir.
create or replace function public.serh_yayin_kapisi()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ad text;
  v_unvan text;
begin
  if auth.role() = 'service_role' then
    return new;
  end if;

  if new.herkese_acik is true then
    if not public.uzman_serhi_yetkisi_var() then
      raise exception 'Uzman şerhi yalnızca onaylı akademisyen hesapları tarafından yayınlanabilir.'
        using errcode = '42501';
    end if;

    select p.ad_soyad, p.unvan
      into v_ad, v_unvan
      from public.profiller p
     where p.id = new.user_id;

    new.yazar_adi := coalesce(v_ad, new.yazar_adi);
    new.yazar_unvan := coalesce(v_unvan, new.yazar_unvan);
  end if;

  return new;
end;
$$;

drop trigger if exists serh_yayin_kapisi_tetik on public.kullanici_kayitlari;
create trigger serh_yayin_kapisi_tetik
  before insert or update of herkese_acik on public.kullanici_kayitlari
  for each row execute function public.serh_yayin_kapisi();

-- Onay kaldırılınca yayındaki şerhler de kapanır.
create or replace function public.onay_kaldirilinca_serhleri_gizle()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.onayli is false and old.onayli is true then
    update public.kullanici_kayitlari
       set herkese_acik = false
     where user_id = new.id
       and herkese_acik = true;
  end if;
  return new;
end;
$$;

drop trigger if exists onay_kaldirilinca_serhleri_gizle_tetik on public.profiller;
create trigger onay_kaldirilinca_serhleri_gizle_tetik
  after update of onayli on public.profiller
  for each row execute function public.onay_kaldirilinca_serhleri_gizle();

-- Site ayarları yalnızca sunucudan yazılır.
revoke insert, update, delete on public.site_ayarlari from anon, authenticated;

-- Not: Bu dosyayı mevcut bir kurulumda çalıştırmak güvenlidir; politika ve
-- tetikleyiciler "if not exists / or replace" mantığıyla yeniden tanımlanır.


-- 5) Auth kayıtları ve kullanıcı moderasyonu
alter table public.profiller
  add column if not exists yorum_engelli boolean not null default false,
  add column if not exists banli boolean not null default false,
  add column if not exists ban_bitis timestamptz,
  add column if not exists ban_sebebi text;

create index if not exists profiller_banli_idx on public.profiller (banli);

create or replace function public.perspektif_yeni_auth_profili()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_ad text;
  v_alanlar text[];
begin
  v_ad := coalesce(
    nullif(trim(new.raw_user_meta_data->>'ad_soyad'), ''),
    nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
    nullif(trim(new.raw_user_meta_data->>'name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Okuyucu'
  );

  if jsonb_typeof(new.raw_user_meta_data->'uzmanlik_alanlari') = 'array' then
    select coalesce(array_agg(value), '{}'::text[])
      into v_alanlar
      from jsonb_array_elements_text(new.raw_user_meta_data->'uzmanlik_alanlari');
  else
    v_alanlar := '{}'::text[];
  end if;

  insert into public.profiller (id, ad_soyad, meslek, unvan, kurum, uzmanlik_alanlari)
  values (
    new.id, v_ad,
    nullif(new.raw_user_meta_data->>'meslek', ''),
    nullif(new.raw_user_meta_data->>'unvan', ''),
    nullif(new.raw_user_meta_data->>'kurum', ''),
    v_alanlar
  )
  on conflict (id) do update
    set ad_soyad = case
      when nullif(trim(public.profiller.ad_soyad), '') is null then excluded.ad_soyad
      else public.profiller.ad_soyad
    end;

  return new;
end;
$$;

revoke all on function public.perspektif_yeni_auth_profili() from public;
drop trigger if exists perspektif_auth_profili_olustur on auth.users;
create trigger perspektif_auth_profili_olustur
  after insert on auth.users
  for each row execute function public.perspektif_yeni_auth_profili();

create or replace function public.perspektif_yorum_yazma_kontrolu()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if exists (
    select 1 from public.profiller p
    where p.id = new.user_id
      and (
        p.yorum_engelli is true
        or (p.banli is true and (p.ban_bitis is null or p.ban_bitis > now()))
      )
  ) then
    raise exception 'Bu hesap için yorum yazma izni yönetim tarafından kısıtlanmıştır.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke all on function public.perspektif_yorum_yazma_kontrolu() from public;
drop trigger if exists perspektif_yorum_yazma_kontrolu_tetik on public.haber_yorumlari;
create trigger perspektif_yorum_yazma_kontrolu_tetik
  before insert on public.haber_yorumlari
  for each row execute function public.perspektif_yorum_yazma_kontrolu();

-- 6) Auth hesabı silinirken kullanıcıya ait verileri de temizle.
create or replace function public.perspektif_auth_kullanicisi_silme_temizligi()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_table text;
begin
  foreach v_table in array array[
    'bildirim_abonelikleri','bildirim_tercihleri','haber_begenileri','haber_klasorleri',
    'haber_yorumlari','icerik_reaksiyonlari','kullanici_alintilari',
    'kullanici_haftalik_analizleri','kullanici_kayitlari','makale_kayitlari',
    'makale_klasorleri','ongoru_oylari','ongoru_takipleri','uygulama_bildirimleri'
  ] loop
    if exists (
      select 1 from information_schema.columns
      where table_schema='public' and table_name=v_table and column_name='user_id'
    ) then
      execute format('delete from public.%I where user_id = $1', v_table) using old.id;
    end if;
  end loop;

  delete from public.profiller where id=old.id;
  if to_regclass('public.takip_iliskileri') is not null then
    delete from public.takip_iliskileri where takip_eden_id=old.id or takip_edilen_id=old.id;
  end if;
  if to_regclass('public.takip_istekleri') is not null then
    delete from public.takip_istekleri where isteyen_id=old.id or hedef_id=old.id;
  end if;
  if to_regclass('public.klasor_takipleri') is not null then
    delete from public.klasor_takipleri where takip_eden_id=old.id or sahip_id=old.id;
  end if;
  return old;
end;
$$;revoke all on function public.perspektif_auth_kullanicisi_silme_temizligi() from public;
drop trigger if exists perspektif_auth_kullanici_silme_temizligi on auth.users;
create trigger perspektif_auth_kullanici_silme_temizligi
  before delete on auth.users
  for each row execute function public.perspektif_auth_kullanicisi_silme_temizligi();


-- Yönetici engelleme/silme işleminde mevcut oturumları da geçersiz kılar.
create or replace function public.perspektif_kullanici_oturumlarini_sonlandir(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
begin
  if coalesce(auth.jwt()->>'role', '') <> 'service_role' then
    raise exception 'Bu işlem yalnızca sunucu yetkisiyle çalıştırılabilir.'
      using errcode = '42501';
  end if;
  delete from auth.sessions where user_id = p_user_id;
end;
$$;

revoke all on function public.perspektif_kullanici_oturumlarini_sonlandir(uuid) from public, anon, authenticated;
grant execute on function public.perspektif_kullanici_oturumlarini_sonlandir(uuid) to service_role;


-- 7) Hesap engeli tüm kullanıcı kaynaklı yazma işlemlerinde geçerlidir.
create or replace function public.perspektif_hesap_engeli_kontrolu()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    return new;
  end if;
  if exists (
    select 1 from public.profiller p
    where p.id = v_user_id
      and p.banli is true
      and (p.ban_bitis is null or p.ban_bitis > now())
  ) then
    raise exception 'Bu hesap yönetim tarafından geçici veya kalıcı olarak engellenmiştir.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke all on function public.perspektif_hesap_engeli_kontrolu() from public;

do $$
declare
  v_table text;
begin
  foreach v_table in array array[
    'bildirim_abonelikleri','bildirim_tercihleri','haber_begenileri','haber_klasorleri',
    'haber_yorumlari','icerik_reaksiyonlari','kullanici_alintilari',
    'kullanici_haftalik_analizleri','kullanici_kayitlari','makale_kayitlari',
    'makale_klasorleri','ongoru_oylari','ongoru_takipleri','uygulama_bildirimleri',
    'takip_iliskileri','takip_istekleri','klasor_takipleri','profiller'
  ] loop
    if to_regclass(format('public.%I', v_table)) is not null then
      execute format('drop trigger if exists perspektif_hesap_engeli_%I on public.%I', v_table, v_table);
      execute format(
        'create trigger perspektif_hesap_engeli_%I before insert or update on public.%I for each row execute function public.perspektif_hesap_engeli_kontrolu()',
        v_table, v_table
      );
    end if;
  end loop;
end;
$$;
